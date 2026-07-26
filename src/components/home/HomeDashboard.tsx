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
 * The main view: a full-bleed live map under the operations header.
 *
 * Responsibilities:
 * - Render the map with live vessel positions and their trails, over a WebSocket.
 * - Hold the connection settings (ip / port / instance) that the header's dialog edits,
 *   and reconnect the feed when they change.
 * - Launch and clear scenarios on the active instance.
 * - Spawn and remove vessels by right-clicking the map.
 *
 * The fleet list is overlaid on the map rather than docked in a left column: the map is
 * the view, and 240px of permanent chrome beside it was the thing this layout removed.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Box } from '@mui/material';
import Header, { HEADER_HEIGHT } from '../common/Header';
import SettingsDialog from '../common/SettingsDialog';
import { Map as MapComponent } from '../map/Map';
import { FleetPanel } from '../map/FleetPanel';
import { Tracks, updateTracks } from '../map/tracks';
import {
  getInstance,
  listScenarios,
  saveInstance,
  sendMASCommand,
  startScenario,
  stopScenario,
} from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { WebSocketClient, FeedStatus } from '../../services/websocketClient';
import { Agent, MASCmd, VesselPosition } from '../../types';

/** Singapore port. Overridden by a stored map centre, and eventually by the scenario. */
const DEFAULT_CENTER: [number, number] = [1.2421, 103.7198];
const DEFAULT_ZOOM = 14;
const DEFAULT_INSTANCE = 'lotusim';

/** A stored centre is user data from an older session: validate before trusting it. */
function storedCenter(): [number, number] {
  try {
    const parsed = JSON.parse(localStorage.getItem('mapCenter') ?? 'null');
    if (
      Array.isArray(parsed) &&
      parsed.length === 2 &&
      parsed.every((v) => typeof v === 'number')
    ) {
      return parsed as [number, number];
    }
  } catch {
    // Malformed JSON in localStorage is not worth a crash; fall through to the default.
  }
  return DEFAULT_CENTER;
}

export const HomeDashboard: React.FC = () => {
  const [center] = useState(storedCenter);
  const [scenarios, setScenarios] = useState<string[]>([]);
  const [vesselPositions, setVesselPositions] = useState<Map<string, VesselPosition>>(new Map());
  const [tracks, setTracks] = useState<Tracks>({});
  const [feedStatus, setFeedStatus] = useState<FeedStatus>('connecting');
  const [instance, setInstance] = useState(() => getInstance() || DEFAULT_INSTANCE);
  const [flyTo, setFlyTo] = useState<[number, number] | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Bumped when the settings dialog saves, which is what reconnects the feed against a
  // new address without reloading the page.
  const [connectionEpoch, setConnectionEpoch] = useState(0);
  const { showError } = useToast();

  // The websocket client reads the instance out of localStorage when it connects, so a
  // first run with nothing stored has to write the default before connecting.
  useEffect(() => {
    if (!getInstance()) saveInstance(DEFAULT_INSTANCE);
  }, []);

  useEffect(() => {
    listScenarios()
      .then(setScenarios)
      .catch(() => setScenarios([]));
  }, [connectionEpoch]);

  // Stable identity, so the effect below reconnects only when the address changes and
  // not on every render.
  const handleFrame = useCallback((data: VesselPosition[]) => {
    setVesselPositions(new Map(data.map((v) => [v.vesselName, v])));
    // Trails come from the very frame the markers are drawn from, so the two can never
    // disagree about where a vessel has been.
    setTracks((prev) => updateTracks(prev, data, Date.now()));
  }, []);

  useEffect(() => {
    const client = new WebSocketClient(handleFrame, setFeedStatus);
    client.connect();
    return () => client.disconnect();
  }, [handleFrame, connectionEpoch]);

  const spawnVessel = async (agent: Agent): Promise<void> => {
    const cmd: MASCmd = {
      cmdType: 0,
      sdfString: agent.generateLotusParamXML(),
      modelName: agent.model,
      vesselName: agent.name,
      entity: 0, // Placeholder. Not used
      vesselPosition: {
        // Placeholder. Not used
        position: { x: 0, y: 0, z: 0 },
        orientation: { x: 0, y: 0, z: 0, w: 1 },
      },
      geoPoint: {
        latitude: agent.position.latitude ?? 0,
        longitude: agent.position.longitude ?? 0,
        altitude: agent.position.altitude ?? 0,
      },
      heading: agent.heading ?? 0,
    };

    try {
      const ok = await sendMASCommand(instance, cmd);
      if (!ok) showError(`Failed to spawn vessel: ${agent.name}`);
    } catch (err) {
      showError(err instanceof Error ? err.message : `Failed to spawn vessel: ${agent.name}`);
    }
  };

  const deleteVessel = async (vesselName: string): Promise<void> => {
    const cmd: MASCmd = { cmdType: 1, vesselName };
    try {
      const ok = await sendMASCommand(instance, cmd);
      if (!ok) showError(`Failed to delete vessel: ${vesselName}`);
    } catch (err) {
      showError(err instanceof Error ? err.message : `Failed to delete vessel: ${vesselName}`);
    }
  };

  const launchScenario = async (name: string): Promise<void> => {
    try {
      const ok = await startScenario(instance, name);
      if (!ok) showError(`Failed to launch scenario: ${name}`);
    } catch (err) {
      showError(err instanceof Error ? err.message : `Failed to launch scenario: ${name}`);
    }
  };

  const clearSimulation = async (): Promise<void> => {
    try {
      const ok = await stopScenario(instance);
      if (!ok) showError('Failed to clear the simulation');
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Failed to clear the simulation');
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%' }}>
      <Header
        instance={instance}
        feedStatus={feedStatus}
        onOpenSettings={() => setSettingsOpen(true)}
        scenarios={scenarios}
        onLaunchScenario={launchScenario}
        onClearSimulation={clearSimulation}
      />

      <Box
        sx={{
          position: 'relative',
          height: `calc(100vh - ${HEADER_HEIGHT}px)`,
          width: '100%',
        }}
      >
        <FleetPanel
          vessels={Array.from(vesselPositions.values())}
          tracks={tracks}
          onFocus={(_name, lat, lon) => setFlyTo([lat, lon])}
        />
        <MapComponent
          center={center}
          zoom={DEFAULT_ZOOM}
          VesselPosition={vesselPositions}
          tracks={tracks}
          addVesselFn={spawnVessel}
          removeVesselFn={deleteVessel}
          flyTo={flyTo}
        />
      </Box>

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={({ instance: saved }) => {
          setInstance(saved);
          setConnectionEpoch((n) => n + 1);
        }}
      />
    </Box>
  );
};
