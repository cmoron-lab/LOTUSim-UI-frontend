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
 * *******************************   MARKER COMPONENT   *******************************
 * ************************************************************************************
 *
 * A reusable React Leaflet marker for visualizing a vessel in the Lotusim
 * simulation map. The marker dynamically scales with zoom level and rotates
 * based on the vessel's heading.
 *
 * Features:
 * - Renders a custom divIcon styled as a blue arrow.
 * - Scales icon size relative to current map zoom level.
 * - Rotates icon according to vessel heading (pose).
 * - Displays a popup with vessel name, coordinates, and optional info.
 *
 */

import React, { useMemo } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { VesselPosition } from '../../types';
import { Marker, Popup } from 'react-leaflet';
import { divIcon } from 'leaflet';

// 6 decimals of latitude is about 0.11 m. Past that the digits are noise for a boat a
// metre long, and the raw floats the feed carries ran to 16 of them.
const LATLON_DECIMALS = 6;
const ALTITUDE_DECIMALS = 2;
const HEADING_DECIMALS = 1;

/**
 * VesselMarkerComponent
 *
 * A memoized React component that renders a vessel marker on the map.
 *
 * @param vessel - Vessel data with position and heading.
 * @param zoomLevel - Current zoom level to dynamically size the marker.
 */
export const VesselMarkerComponent: React.FC<{
  vessel: VesselPosition;
  zoomLevel: number;
  onRemove?: (vesselName: string) => void;
}> = React.memo(({ vessel, zoomLevel, onRemove }) => {
  const getIconSize = (zoomLevel: number) => {
    const baseSize = 0.5;
    const scaledSize = baseSize + zoomLevel;
    return [scaledSize, scaledSize * 1.625];
  };

  const customIcon = useMemo(() => {
    const [w, h] = getIconSize(zoomLevel);
    // Scale sprite background proportionally with icon size so the same arrow cell
    // stays visible at every zoom level. SPRITE_CELL_W is the arrow's pixel width
    // in the sprite at the zoom level the original offsets were calibrated for (zoom 15).
    const SPRITE_CELL_W = 15.5;
    const scale = w / SPRITE_CELL_W;
    const bgW = 251 * scale;
    const bgH = 175 * scale;
    const bgX = -6 * scale;
    return divIcon({
      iconSize: [w, h],
      iconAnchor: [w / 2, h / 2],
      popupAnchor: [0, -h / 2],
      className: '',
      html: `<div
              class="blue-arrow-icon"
              style="
                width:${w}px;
                height:${h}px;
                background-image:url('/sprite_medium.png');
                background-position:${bgX}px 0px;
                background-size:${bgW}px ${bgH}px;
                transform: rotate(${vessel.heading ?? 0}deg);
                transform-origin: center center;
              ">
            </div>`,
    });
  }, [zoomLevel, vessel.heading]);

  if (vessel.geoPoint?.latitude == null || vessel.geoPoint?.longitude == null) return null;

  return (
    <Marker position={[vessel.geoPoint.latitude, vessel.geoPoint.longitude]} icon={customIcon}>
      <Popup>
        <Box sx={{ minWidth: 180 }}>
          <Typography sx={{ fontWeight: 700, mb: 0.5 }}>{vessel.vesselName}</Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'auto 1fr',
              columnGap: 1.5,
              fontFamily: 'monospace',
              fontSize: '0.75rem',
              // Digits keep their width, so the readout stops twitching as it updates.
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <Box component="span" sx={{ color: 'text.secondary' }}>
              Lat
            </Box>
            <span>{vessel.geoPoint.latitude.toFixed(LATLON_DECIMALS)}</span>
            <Box component="span" sx={{ color: 'text.secondary' }}>
              Lon
            </Box>
            <span>{vessel.geoPoint.longitude.toFixed(LATLON_DECIMALS)}</span>
            <Box component="span" sx={{ color: 'text.secondary' }}>
              Alt
            </Box>
            <span>{(vessel.geoPoint.altitude ?? 0).toFixed(ALTITUDE_DECIMALS)} m</span>
            <Box component="span" sx={{ color: 'text.secondary' }}>
              Hdg
            </Box>
            <span>{(vessel.heading ?? 0).toFixed(HEADING_DECIMALS)}°</span>
          </Box>
          {onRemove && (
            <Button
              size="small"
              onClick={() => onRemove(vessel.vesselName)}
              // Quiet until you reach for it: a destructive action does not need to shout
              // from a readout you open just to check a position. Same treatment as the
              // header's Clear control.
              sx={{
                mt: 1,
                px: 0,
                minWidth: 0,
                fontSize: '0.75rem',
                color: 'text.secondary',
                '&:hover': { color: 'error.main', backgroundColor: 'transparent' },
              }}
            >
              Remove
            </Button>
          )}
        </Box>
      </Popup>
    </Marker>
  );
});
