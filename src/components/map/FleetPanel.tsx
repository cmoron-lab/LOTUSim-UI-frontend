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
 * *******************************   FLEET PANEL   ***********************************
 * ************************************************************************************
 *
 * Floating "Fleet" panel overlaid on the map: one live row per vessel with its
 * colour, heading arrow, speed, position and data age. Reads the same feed the
 * map draws, so it can never disagree with the markers. Clicking a row flies
 * the map to that vessel (the dashboard owns the map ref).
 */

import React, { useState } from 'react';
import { Box, Chip, Collapse, IconButton, Paper, Typography } from '@mui/material';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import North from '@mui/icons-material/North';
import { VesselData } from '../common/interfaces';
import { Tracks } from './tracks';
import { vesselColor } from '../../theme';

interface FleetPanelProps {
  vessels: VesselData[];
  tracks: Tracks;
  onFocus: (name: string, lat: number, lon: number) => void;
}

const STALE_MS = 10_000;

/** "3s ago" / "1m 5s ago" from an epoch-ms timestamp. */
function ageLabel(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s ago`;
  return `${Math.floor(s / 60)}m ${s % 60}s ago`;
}

const FleetRow: React.FC<{
  vessel: VesselData;
  tracks: Tracks;
  now: number;
  onFocus: FleetPanelProps['onFocus'];
}> = ({ vessel, tracks, now, onFocus }) => {
  const name = vessel.vessel_name;
  const { latitude: lat, longitude: lon, heading } = vessel.pose;
  const track = tracks[name];
  const headingDeg = track?.headingDeg ?? heading;
  const speedKn = track?.speedKn ?? 0;
  const age = now - (track?.lastSeen ?? now);
  const stale = age > STALE_MS;

  return (
    <Box
      onClick={() => onFocus(name, lat, lon)}
      sx={{
        px: 1.5,
        py: 1,
        cursor: 'pointer',
        borderTop: '1px solid #334155',
        '&:hover': { backgroundColor: 'rgba(56,189,248,0.08)' },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box
          sx={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            flexShrink: 0,
            backgroundColor: vesselColor(name),
          }}
        />
        <Typography sx={{ fontWeight: 600, flex: 1, minWidth: 0 }} noWrap>
          {name}
        </Typography>
        <North
          sx={{
            fontSize: 16,
            color: vesselColor(name),
            transform: `rotate(${headingDeg}deg)`,
            transition: 'transform 0.3s ease',
          }}
        />
        <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {speedKn.toFixed(1)} kn
        </Typography>
      </Box>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          mt: 0.25,
          pl: '18px',
          fontFamily: 'monospace',
          fontSize: '0.7rem',
        }}
      >
        <Typography component="span" variant="inherit" color="text.secondary">
          {lat.toFixed(5)}, {lon.toFixed(5)}
        </Typography>
        <Typography component="span" variant="inherit" sx={{ color: stale ? '#F59E0B' : 'text.secondary' }}>
          {ageLabel(age)}
        </Typography>
      </Box>
    </Box>
  );
};

export const FleetPanel: React.FC<FleetPanelProps> = ({ vessels, tracks, onFocus }) => {
  const [collapsed, setCollapsed] = useState(false);
  const now = Date.now();

  return (
    <Paper
      elevation={8}
      sx={{
        position: 'absolute',
        top: 16,
        left: 16,
        width: 300,
        zIndex: 1000,
        borderRadius: 3,
        border: '1px solid #334155',
        backgroundColor: 'rgba(30,41,59,0.85)',
        backdropFilter: 'blur(8px)',
        boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
        overflow: 'hidden',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.5, py: 1 }}>
        <Typography sx={{ fontWeight: 600, letterSpacing: 0.5 }}>Fleet</Typography>
        <Chip label={vessels.length} size="small" color="primary" variant="outlined" />
        <Box sx={{ flex: 1 }} />
        <IconButton size="small" onClick={() => setCollapsed((c) => !c)} aria-label="toggle fleet panel">
          {collapsed ? <ExpandMore fontSize="small" /> : <ExpandLess fontSize="small" />}
        </IconButton>
      </Box>

      <Collapse in={!collapsed}>
        <Box sx={{ maxHeight: '50vh', overflowY: 'auto' }}>
          {vessels.length === 0 ? (
            <Typography color="text.secondary" sx={{ px: 1.5, py: 1.5, fontSize: '0.85rem' }}>
              No vessels — right-click the map to add one.
            </Typography>
          ) : (
            vessels.map((v) => (
              <FleetRow key={v.vessel_name} vessel={v} tracks={tracks} now={now} onFocus={onFocus} />
            ))
          )}
        </Box>
      </Collapse>
    </Paper>
  );
};
