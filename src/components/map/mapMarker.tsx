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
 * simulation map. The marker dynamically scales with zoom level, rotates with
 * the vessel's heading, and wears a per-vessel coloured halo so it reads at a
 * glance against the dark basemap. Its popup is the vessel's live readout.
 */

import React, { useMemo } from "react";
import { VesselData } from "../common/interfaces"
import { Marker, Popup } from "react-leaflet";
import { divIcon } from "leaflet";
import { vesselColor } from "../../theme";

/** "3s ago" from an epoch-ms timestamp. */
function ageLabel(lastSeen: number): string {
    const s = Math.max(0, Math.round((Date.now() - lastSeen) / 1000));
    if (s < 60) return `${s}s ago`;
    return `${Math.floor(s / 60)}m ${s % 60}s ago`;
}

/**
 * MarkerComponent
 *
 * A memoized React component that renders a vessel marker on the map.
 *
 * @param vessel - Vessel data with position and heading.
 * @param zoomLevel - Current zoom level to dynamically size the marker.
 * @param speedKn - Optional live speed (knots) for the popup readout.
 * @param lastSeen - Optional epoch ms of the last feed update, for data age.
 */
export const MarkerComponent: React.FC<{
    vessel: VesselData;
    zoomLevel: number;
    speedKn?: number;
    lastSeen?: number;
}> = React.memo(({ vessel, zoomLevel, speedKn, lastSeen }) => {
    const color = vesselColor(vessel.vessel_name);

    const getIconSize = (zoomLevel: number): [number, number] => {
        const baseSize = 0.5;
        const scaledSize = baseSize + zoomLevel;
        return [scaledSize, scaledSize * 1.625];
    };

    const customIcon = useMemo(
        () =>
            divIcon({
                iconSize: getIconSize(zoomLevel),
                iconAnchor: [16, 16],
                popupAnchor: [0, -32],
                className: "",
                html: `<div
              class="blue-arrow-icon"
              style="
                width:${getIconSize(zoomLevel)[0]}px;
                height:${getIconSize(zoomLevel)[1]}px;
                background-image:url('sprite_medium.png');
                background-position:-6px 0px;
                background-size:251px 175px;
                transform: rotate(${vessel.pose.heading}deg);
                transform-origin: center center;
                filter: drop-shadow(0 0 3px ${color}) drop-shadow(0 0 3px ${color});
              ">
            </div>`
            }),
        [zoomLevel, vessel.pose.heading, color]
    );

    return (
        <Marker position={[vessel.pose.latitude, vessel.pose.longitude]} icon={customIcon}>
            <Popup>
                <strong style={{ color, fontSize: "0.95rem" }}>{vessel.vessel_name}</strong>
                <div style={{ fontFamily: "monospace", fontSize: "0.78rem", marginTop: 4, lineHeight: 1.5 }}>
                    <div>lat {vessel.pose.latitude.toFixed(5)}</div>
                    <div>lon {vessel.pose.longitude.toFixed(5)}</div>
                    <div>hdg {Math.round(vessel.pose.heading)}&deg;</div>
                    {speedKn !== undefined && <div>spd {speedKn.toFixed(1)} kn</div>}
                    {lastSeen !== undefined && (
                        <div style={{ opacity: 0.7 }}>{ageLabel(lastSeen)}</div>
                    )}
                </div>
            </Popup>
        </Marker>
    );
});
