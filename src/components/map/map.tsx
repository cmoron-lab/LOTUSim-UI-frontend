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
 * ***********************************   MAP   ****************************************
 * ************************************************************************************
 *
 * A React Leaflet-based map component for the Lotusim simulation dashboard.
 * The operational view: a dark basemap by default, per-vessel trajectory
 * trails, stable markers (keyed by vessel name so popups survive feed ticks),
 * and the right-click Add Vessel workflow.
 *
 * Features:
 * - Dark / OpenStreetMap / Satellite base layers.
 * - Vessel markers (`MarkerComponent`) with coloured trails (`<Polyline>`).
 * - Right-click context menu to add new vessels.
 * - Exposes the Leaflet map instance via `onMapReady` (used for flyTo).
 */

import React, { useState, useRef, useEffect } from "react";
import { MapContainer, TileLayer, LayersControl, Polyline, ZoomControl, useMapEvent, useMap } from "react-leaflet";
import type { Map as LeafletMap } from "leaflet";
import { VesselData, LatLongPosition } from "../common/interfaces";
import { MarkerComponent } from "./mapMarker";
import { AddVesselMenu } from "./addVesselMenu";
import { MapContextMenu } from "./MapContextMenu";
import { Tracks } from "./tracks";
import { vesselColor } from "../../theme";
import "leaflet/dist/leaflet.css";
import "../../App.css";

const { BaseLayer } = LayersControl;

interface MapProps {
  center?: [number, number];
  zoom?: number;
  vesselData: VesselData[];
  tracks: Tracks;
  addVesselFn: (vesselSDF: string, vesselName: string, position: LatLongPosition, lotusim_param: string) => Promise<void>;
  onMapReady?: (map: LeafletMap) => void;
}

/** Hands the Leaflet map instance up to the parent once it exists. */
const MapReadyHandler: React.FC<{ onReady?: (map: LeafletMap) => void }> = ({ onReady }) => {
  const map = useMap();
  useEffect(() => {
    onReady?.(map);
  }, [map, onReady]);
  return null;
};

export const Map: React.FC<MapProps> = ({ center = [1.2421, 103.7198], zoom = 15, vesselData, tracks, addVesselFn, onMapReady }) => {
  const [currentZoom, setCurrentZoom] = useState(zoom);
  // Calque de fond : choix persisté, OSM standard par défaut.
  const [baseLayer] = useState(() => {
    const saved = localStorage.getItem('baseLayer');
    return saved && ["OpenStreetMap", "Dark", "Satellite"].includes(saved) ? saved : "OpenStreetMap";
  });
  const [contextMenuPosition, setContextMenuPosition] = useState<{ x: number; y: number } | null>(null);
  const [clickedLatLng, setClickedLatLng] = useState<{ lat: number; lng: number } | null>(null);
  const [isAddVesselMenuOpen, setIsAddVesselMenuOpen] = useState(false);
  const mapRef = useRef<HTMLDivElement | null>(null);

  const handleCloseContextMenu = () => setContextMenuPosition(null);

  const openAddVesselMenu = () => {
    setIsAddVesselMenuOpen(true);
    setContextMenuPosition(null);
  }

  const closeAddVesselMenu = () => {
    setIsAddVesselMenuOpen(false);
    setContextMenuPosition(null);
  };

  const ZoomTracker = () => {
    useMapEvent('zoom', (e) => setCurrentZoom(e.target.getZoom()));
    return null;
  };

  const BaseLayerTracker = () => {
    useMapEvent('baselayerchange', (e) => localStorage.setItem('baseLayer', e.name));
    return null;
  };

  const MapRightClickHandler = () => {
    useMapEvent('contextmenu', (e) => {
      const mapBounds = mapRef.current?.getBoundingClientRect();
      if (mapBounds) {
        setClickedLatLng(e.latlng);
        setContextMenuPosition({
          x: e.originalEvent.clientX - mapBounds.left,
          y: e.originalEvent.clientY - mapBounds.top
        });
      }
    });
    return null;
  };

  return (
    <div ref={mapRef} style={{ position: "relative", height: "100%" }}>
      <MapContainer
        center={center}
        zoom={zoom}
        maxZoom={22}
        zoomControl={false}
        style={{ height: "100%", width: "100%" }}
      >
        {/* le coin haut-gauche appartient au panneau Flotte */}
        <ZoomControl position="bottomleft" />
        <LayersControl position="bottomright">
          <BaseLayer checked={baseLayer === "OpenStreetMap"} name="OpenStreetMap">
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors'
              // Fix local : OSM ne sert pas de tuiles au-delà de z19 alors que la
              // carte autorise z22 — sur-échantillonner plutôt que 403. Candidat PR upstream.
              maxZoom={22}
              maxNativeZoom={19}
            />
          </BaseLayer>
          <BaseLayer checked={baseLayer === "Dark"} name="Dark">
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; OpenStreetMap contributors &copy; CARTO'
              maxZoom={22}
              maxNativeZoom={19}
            />
          </BaseLayer>
          <BaseLayer checked={baseLayer === "Satellite"} name="Satellite">
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              attribution='&copy; <a href="https://www.esri.com/en-us/arcgis/about-arcgis/overview">Esri</a>'
            />
          </BaseLayer>
        </LayersControl>
        <BaseLayerTracker />

        <MapReadyHandler onReady={onMapReady} />
        <MapRightClickHandler />
        <ZoomTracker />

        {Object.entries(tracks).map(([name, track]) => (
          <Polyline
            key={name}
            positions={track.positions}
            pathOptions={{ color: vesselColor(name), weight: 2, opacity: 0.7 }}
          />
        ))}

        {vesselData.map((vessel) => {
          const track = tracks[vessel.vessel_name];
          return (
            <MarkerComponent
              key={vessel.vessel_name}
              vessel={vessel}
              zoomLevel={currentZoom}
              speedKn={track?.speedKn}
              lastSeen={track?.lastSeen}
            />
          );
        })}


        {contextMenuPosition && (
          <MapContextMenu
            position={contextMenuPosition}
            onAdd={openAddVesselMenu}
            onClose={handleCloseContextMenu}
          />
        )}

        {isAddVesselMenuOpen && (
          <AddVesselMenu
            open={isAddVesselMenuOpen}
            onClose={closeAddVesselMenu}
            onAddVessel={addVesselFn}
            clickedLatLng={clickedLatLng}
          />
        )}
      </MapContainer>
    </div>
  );
};
