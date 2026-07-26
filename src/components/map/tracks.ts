/*
 * Copyright (c) 2025 Naval Group
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License 2.0 which is available at
 * https://www.eclipse.org/legal/epl-2.0.
 *
 * SPDX-License-Identifier: EPL-2.0
 */

/**
 * ************************************************************************************
 * *********************************   TRACKS   **************************************
 * ************************************************************************************
 *
 * Pure trajectory bookkeeping for the operational map — no React, no Leaflet.
 * Turns the snapshot feed into per-vessel trails (a bounded ring of recent
 * positions), a derived speed, and staleness. `updateTracks` is pure: it returns
 * a fresh `Tracks` and never mutates `prev`, so it slots straight into
 * `setTracks((t) => updateTracks(t, vessels, Date.now()))`.
 *
 * Speed is derived here rather than read from the feed because the backend sends
 * position and heading only.
 */

import { VesselPosition } from '../../types';

/** Public per-vessel track. `positions` is what the polyline consumes. */
export interface VesselTrack {
  positions: [number, number][]; // last N [lat, lon], most recent last
  speedKn: number; // over the last ~5 points, 0 if undeterminable
  headingDeg: number; // last known heading from the feed
  lastSeen: number; // epoch ms of the last appearance in the feed
}

export type Tracks = Record<string, VesselTrack>;

/**
 * Internal shape: the same track plus per-point timestamps kept parallel to
 * `positions` so speed can use real elapsed time. `times` rides along on the
 * returned objects (structurally assignable to VesselTrack) and is read back
 * via a cast — it never leaks into the public contract.
 */
type InternalTrack = VesselTrack & { times: number[] };

const MAX_POINTS = 60;
const MIN_MOVE_M = 0.5; // don't grow the ring while parked
const SPEED_WINDOW = 5; // points averaged for speed
const STALE_MS = 10_000; // no emission for this long → speed 0
const PURGE_MS = 30_000; // absent from the feed for this long → dropped
const MS_PER_KN = 0.514444; // one knot, in m/s

const EARTH_R = 6_371_000; // m

/** Great-circle distance between two [lat, lon] points, in metres. */
function haversineM(a: [number, number], b: [number, number]): number {
  const toRad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * toRad;
  const dLon = (b[1] - a[1]) * toRad;
  const lat1 = a[0] * toRad;
  const lat2 = b[0] * toRad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Speed in knots from the last up-to-5 points and their timestamps.
 * 0 if fewer than 2 points, the feed is stale (> 10 s), or the window has
 * zero real duration.
 */
function speedKn(
  positions: [number, number][],
  times: number[],
  now: number,
  lastSeen: number
): number {
  if (positions.length < 2 || now - lastSeen > STALE_MS) return 0;
  const k = Math.min(SPEED_WINDOW, positions.length);
  const start = positions.length - k;
  const durationS = (times[times.length - 1] - times[start]) / 1000;
  if (durationS <= 0) return 0;
  let dist = 0;
  for (let i = start + 1; i < positions.length; i++) {
    dist += haversineM(positions[i - 1], positions[i]);
  }
  return dist / durationS / MS_PER_KN;
}

/**
 * Advance every track by one feed snapshot.
 *
 * - A vessel's position is appended only if it moved more than ~0.5 m since its
 *   last point (keeps a parked vessel from filling the ring); the ring is
 *   capped at 60 points, oldest dropped first.
 * - Vessels present in `vessels` refresh `lastSeen`, `headingDeg` and `speedKn`.
 * - Vessels absent from `vessels` are kept (with speed decayed to 0 once stale)
 *   until they have been unseen for more than 30 s, then purged.
 * - A vessel the feed reports without a geoPoint counts as absent: there is
 *   nothing to plot, so its existing trail decays rather than growing.
 */
export function updateTracks(prev: Tracks, vessels: VesselPosition[], now: number): Tracks {
  const next: Tracks = {};
  const seen = new Set<string>();

  for (const v of vessels) {
    const lat = v.geoPoint?.latitude;
    const lon = v.geoPoint?.longitude;
    if (lat === undefined || lon === undefined) continue;

    const name = v.vesselName;
    seen.add(name);
    const point: [number, number] = [lat, lon];
    const old = prev[name] as InternalTrack | undefined;

    let positions: [number, number][];
    let times: number[];
    if (old && old.positions.length > 0) {
      const last = old.positions[old.positions.length - 1];
      if (haversineM(last, point) > MIN_MOVE_M) {
        positions = [...old.positions, point].slice(-MAX_POINTS);
        times = [...old.times, now].slice(-MAX_POINTS);
      } else {
        // Parked: keep the ring untouched (fresh arrays so prev stays frozen).
        positions = old.positions.slice();
        times = old.times.slice();
      }
    } else {
      positions = [point];
      times = [now];
    }

    next[name] = {
      positions,
      times,
      headingDeg: v.heading ?? old?.headingDeg ?? 0,
      lastSeen: now,
      speedKn: speedKn(positions, times, now, now),
    } as InternalTrack;
  }

  for (const name in prev) {
    if (seen.has(name)) continue;
    const old = prev[name] as InternalTrack;
    if (now - old.lastSeen > PURGE_MS) continue; // purge
    next[name] = {
      ...old,
      speedKn: speedKn(old.positions, old.times, now, old.lastSeen),
    } as InternalTrack;
  }

  return next;
}
