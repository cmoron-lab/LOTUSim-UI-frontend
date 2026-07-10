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
 * *****************************   VESSEL FEED HOOK   *********************************
 * ************************************************************************************
 *
 * Connects to the backend WebSocket, keeps it alive with exponential-backoff
 * reconnection, and reports a status the UI can render as a connection pill.
 *
 * The socket being open is what "online" means — the backend may legitimately
 * push nothing for a while (empty scene), that's not a connection problem.
 */

import { useEffect, useState } from 'react';
import { nextDelay } from './backoff';
import { VesselData } from './interfaces';

/** Live state of the vessel feed. */
export type FeedStatus = 'connecting' | 'online' | 'reconnecting' | 'offline';

export function useVesselFeed(
  ip: string,
  port: number,
  instance: string,
): { vessels: VesselData[]; status: FeedStatus; lastUpdate: number | null } {
  const [vessels, setVessels] = useState<VesselData[]>([]);
  const [status, setStatus] = useState<FeedStatus>('connecting');
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);

  useEffect(() => {
    let disposed = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;

    setVessels([]);
    setLastUpdate(null);
    setStatus('connecting');

    const scheduleReconnect = () => {
      if (disposed) return;
      attempt += 1;
      setStatus(attempt <= 3 ? 'reconnecting' : 'offline');
      reconnectTimer = setTimeout(connect, nextDelay(attempt - 1));
    };

    const connect = () => {
      if (disposed) return;

      try {
        // Fix local : respecter le port configuré (l'original forçait :5000,
        // divergent du REST qui suit address.port) — candidat PR upstream.
        ws = new WebSocket(`ws://${ip}:${port}`);
      } catch (error) {
        // Invalid address (ip is free text in the settings) — retry, don't crash.
        console.error('WebSocket connect failed:', error);
        scheduleReconnect();
        return;
      }

      ws.onopen = () => {
        if (disposed) return;
        attempt = 0;
        setStatus('online');
        ws?.send(JSON.stringify({ instance }));
      };

      ws.onmessage = (event) => {
        if (disposed) return;
        try {
          const data = JSON.parse(event.data);
          if (Array.isArray(data) && data.every((item) => item.vessel_name && item.pose)) {
            setVessels(data);
            setLastUpdate(Date.now());
          } else {
            console.warn('Received unexpected vessel data format:', data);
          }
        } catch (error) {
          console.warn('Error parsing incoming vessel data:', error);
        }
      };

      // A failed connection always fires onerror then onclose — reconnection
      // is scheduled once, from onclose, to avoid a double timer/socket.
      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      ws.onclose = scheduleReconnect;
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [ip, port, instance]);

  return { vessels, status, lastUpdate };
}
