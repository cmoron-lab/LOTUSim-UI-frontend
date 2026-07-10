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
import type { Map as LeafletMap } from 'leaflet';
import Header from '../common/header';
import { Map } from '../map/map';
import { FleetPanel } from '../map/FleetPanel';
import { updateTracks, Tracks } from '../map/tracks';
import SettingsDialog from '../common/SettingsDialog';
import { getAddress, getInstance, spawnVesselOnInstance } from '../common/apis';
import { useVesselFeed } from '../common/useVesselFeed';
import { LatLongPosition } from '../common/interfaces';

const HEADER_HEIGHT = 56;

export const HomeDashboard: React.FC = () => {
  // Default map center in Singapore port. To change based on scenario.
  const mapSettings = {
    center: [1.2421, 103.7198] as [number, number],
    zoom: 14,
  };

  const [ip, setIp] = useState<string>(getAddress().ip);
  const [port, setPort] = useState<number>(getAddress().port);
  const [instance, setInstance] = useState<string>(getInstance());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tracks, setTracks] = useState<Tracks>({});
  const mapRef = useRef<LeafletMap | null>(null);

  const { vessels, status } = useVesselFeed(ip, port, instance);

  // Fold each feed snapshot into the trails/speed state.
  useEffect(() => {
    setTracks((t) => updateTracks(t, vessels, Date.now()));
  }, [vessels]);

  const handleSaved = (s: { ip: string; port: number; instance: string }) => {
    setIp(s.ip);
    setPort(s.port);
    setInstance(s.instance);
  };

  const handleFocus = (_name: string, lat: number, lon: number) => {
    mapRef.current?.flyTo([lat, lon], 17);
  };

  /**
   * Sends a command to spawn a new vessel on the current instance. Errors
   * propagate to the caller (AddVesselMenu), which surfaces them as a toast.
   */
  const spawnVessel = (
    model_name: string,
    vessel_name: string,
    position: LatLongPosition,
    lotus_param: string,
  ): Promise<void> => {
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
    return spawnVesselOnInstance(instance, JSON.stringify(mascmd));
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%' }}>
      <Header
        instance={instance}
        feedStatus={status}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <Box sx={{ position: 'relative', height: `calc(100vh - ${HEADER_HEIGHT}px)`, width: '100%' }}>
        <FleetPanel vessels={vessels} tracks={tracks} onFocus={handleFocus} />
        <Map
          {...mapSettings}
          vesselData={vessels}
          tracks={tracks}
          addVesselFn={spawnVessel}
          onMapReady={(m) => (mapRef.current = m)}
        />
      </Box>

      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} onSaved={handleSaved} />
    </Box>
  );
};
