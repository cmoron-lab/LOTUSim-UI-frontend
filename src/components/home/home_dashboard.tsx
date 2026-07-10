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
 * ******************************   HOME DASHBOARD   **********************************
 * ************************************************************************************
 *
 * The main dashboard: a full-bleed live map under the operations header.
 *
 * Responsibilities:
 * - Render the world map with live vessel positions (over WebSocket).
 * - Hold the connection settings (ip / port / instance) and let the header's
 *   settings dialog edit them; changes reconnect the feed.
 * - Spawn vessels via right-click on the map.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import Header, { FeedStatus } from '../common/header';
import { Map } from '../map/map';
import SettingsDialog from '../common/SettingsDialog';
import { getAddress, getInstance, spawnVesselOnInstance } from '../common/apis';
import { WebSocketClient } from '../common/websocket';
import { VesselData, LatLongPosition } from '../common/interfaces';

const HEADER_HEIGHT = 56;

export const HomeDashboard: React.FC = () => {
  // Default map center in Singapore port. To change based on scenario.
  const mapSettings = {
    center: [1.2421, 103.7198] as [number, number],
    zoom: 14,
  };

  const [vesselData, setVesselData] = useState<VesselData[]>([]);
  const [ip, setIp] = useState<string>(getAddress().ip);
  const [port, setPort] = useState<number>(getAddress().port);
  const [instance, setInstance] = useState<string>(getInstance());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [feedStatus, setFeedStatus] = useState<FeedStatus>('connecting');

  // Persistent WebSocket; reconnects when the connection settings change.
  // ponytail: feedStatus is a placeholder — 'online' once the socket object
  // exists, 'connecting' otherwise. A3 replaces WebSocketClient with a
  // useVesselFeed hook that reports the real connection state.
  const wsClient = useRef<WebSocketClient | null>(null);
  useEffect(() => {
    if (!wsClient.current) {
      wsClient.current = new WebSocketClient(setVesselData);
      wsClient.current.connect();
      setFeedStatus('online');
    }
    return () => {
      wsClient.current?.disconnect();
      wsClient.current = null;
      setFeedStatus('connecting');
    };
  }, [instance, ip, port]);

  const handleSaved = (s: { ip: string; port: number; instance: string }) => {
    setIp(s.ip);
    setPort(s.port);
    setInstance(s.instance);
  };

  /**
   * Sends a command to spawn a new vessel on the current instance.
   */
  const spawnVessel = async (
    model_name: string,
    vessel_name: string,
    position: LatLongPosition,
    lotus_param: string,
  ) => {
    try {
      const mascmd = {
        cmd_type: 0,
        sdf_string: lotus_param,
        model_name,
        vessel_name,
        geo_point: {
          latitude: position.latitude,
          longitude: position.longitude,
          altitude: position.elevation,
        },
        heading: position.heading,
      };
      spawnVesselOnInstance(instance, JSON.stringify(mascmd));
    } catch {
      console.error('Error sending vessel create cmd');
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%' }}>
      <Header
        instance={instance}
        feedStatus={feedStatus}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <Box sx={{ height: `calc(100vh - ${HEADER_HEIGHT}px)`, width: '100%' }}>
        <Map {...mapSettings} vesselData={vesselData} addVesselFn={spawnVessel} />
      </Box>

      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} onSaved={handleSaved} />
    </Box>
  );
};
