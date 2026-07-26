/*
 * Copyright (c) 2025 Naval Group
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License 2.0 which is available at
 * https://www.eclipse.org/legal/epl-2.0.
 *
 * SPDX-License-Identifier: EPL-2.0
 */

import { test, expect } from 'vitest';
import { updateTracks, type Tracks } from './tracks';
import { VesselPosition } from '../../types';

const LAT0 = 1.2421;
const LON0 = 103.7198;
// ~10 m north of LAT0 (1° lat ≈ 111 195 m → 0.00009° ≈ 10.0 m).
const DLAT_10M = 0.00009;

function vessel(name: string, lat: number, lon: number, heading = 0): VesselPosition {
  return { vesselName: name, geoPoint: { latitude: lat, longitude: lon, altitude: 0 }, heading };
}

test('two updates 1 s apart over ~10 m give speedKn ≈ 19.4', () => {
  const t0 = 1_000_000;
  const s1 = updateTracks({}, [vessel('Alpha', LAT0, LON0)], t0);
  const s2 = updateTracks(s1, [vessel('Alpha', LAT0 + DLAT_10M, LON0)], t0 + 1000);
  // 10 m/s = 19.44 kn; 5 % tolerance → [18.47, 20.41].
  expect(s2['Alpha'].speedKn).toBeGreaterThan(18.47);
  expect(s2['Alpha'].speedKn).toBeLessThan(20.41);
});

test('an immobile vessel does not add a new point', () => {
  const t0 = 1_000_000;
  const s1 = updateTracks({}, [vessel('Alpha', LAT0, LON0)], t0);
  const s2 = updateTracks(s1, [vessel('Alpha', LAT0, LON0)], t0 + 1000);
  expect(s1['Alpha'].positions.length).toBe(1);
  expect(s2['Alpha'].positions.length).toBe(1);
  expect(s2['Alpha'].speedKn).toBe(0);
});

test('a vessel absent from the feed for > 30 s is purged', () => {
  const t0 = 1_000_000;
  const s1 = updateTracks({}, [vessel('Alpha', LAT0, LON0)], t0);
  const stillThere = updateTracks(s1, [], t0 + 29_000);
  expect(stillThere['Alpha']).toBeDefined();
  const purged = updateTracks(s1, [], t0 + 31_000);
  expect(purged['Alpha']).toBeUndefined();
});

test('a vessel reported without a geoPoint is treated as absent', () => {
  const t0 = 1_000_000;
  const s1 = updateTracks({}, [vessel('Alpha', LAT0, LON0)], t0);
  // Same name, no position: the trail must survive but not grow.
  const s2 = updateTracks(s1, [{ vesselName: 'Alpha', heading: 90 }], t0 + 1000);
  expect(s2['Alpha']).toBeDefined();
  expect(s2['Alpha'].positions.length).toBe(1);
  expect(s2['Alpha'].lastSeen).toBe(t0);
  // And it is purged on the normal absence schedule.
  const purged = updateTracks(s1, [{ vesselName: 'Alpha' }], t0 + 31_000);
  expect(purged['Alpha']).toBeUndefined();
});

test('the position ring is capped at 60', () => {
  let state: Tracks = {};
  let t = 1_000_000;
  for (let i = 0; i < 70; i++) {
    state = updateTracks(state, [vessel('Alpha', LAT0 + i * DLAT_10M, LON0)], t);
    t += 1000;
  }
  expect(state['Alpha'].positions.length).toBe(60);
  // Most recent point is last.
  const last = state['Alpha'].positions[59];
  expect(last[0]).toBeCloseTo(LAT0 + 69 * DLAT_10M, 6);
});

test('updateTracks does not mutate prev', () => {
  const t0 = 1_000_000;
  const prev = updateTracks({}, [vessel('Alpha', LAT0, LON0)], t0);
  const prevPositions = prev['Alpha'].positions;
  const prevLen = prevPositions.length;
  const prevRef = prev['Alpha'];
  updateTracks(prev, [vessel('Alpha', LAT0 + DLAT_10M, LON0)], t0 + 1000);
  expect(prev['Alpha']).toBe(prevRef);
  expect(prev['Alpha'].positions).toBe(prevPositions);
  expect(prev['Alpha'].positions.length).toBe(prevLen);
});

test('headingDeg and lastSeen track the latest sample', () => {
  const t0 = 1_000_000;
  const s1 = updateTracks({}, [vessel('Alpha', LAT0, LON0, 42)], t0);
  expect(s1['Alpha'].headingDeg).toBe(42);
  expect(s1['Alpha'].lastSeen).toBe(t0);
  const s2 = updateTracks(s1, [vessel('Alpha', LAT0 + DLAT_10M, LON0, 137)], t0 + 1000);
  expect(s2['Alpha'].headingDeg).toBe(137);
  expect(s2['Alpha'].lastSeen).toBe(t0 + 1000);
});
