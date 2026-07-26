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
 * *********************************   THEME   ***************************************
 * ************************************************************************************
 *
 * Dark maritime operations-console theme (ECDIS / Grafana ops vibe): sober,
 * dense but readable, cold accents. Single source of truth for the visual
 * language — colours, radii, component overlays, and the semantic colour maps
 * (vessel hues, run-status colours) consumed across the app.
 */

import { createTheme } from '@mui/material/styles';

const BORDER = '#334155';
const PAPER = '#1E293B';
const BG = '#0F172A';

const theme = createTheme({
  palette: {
    mode: 'dark',
    background: { default: BG, paper: PAPER },
    divider: BORDER,
    text: { primary: '#E2E8F0', secondary: '#94A3B8' },
    primary: { main: '#38BDF8' },
    error: { main: '#EF4444' },
    warning: { main: '#F59E0B' },
    success: { main: '#22C55E' },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
    h6: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: `1px solid ${BORDER}`,
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 8 },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { backgroundColor: PAPER },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { backgroundColor: BORDER, fontSize: '0.75rem' },
        arrow: { color: BORDER },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        notchedOutline: { borderColor: BORDER },
      },
    },
  },
});

export default theme;

/**
 * Semantic colours for run / simulation status pills.
 */
export const STATUS_COLORS = {
  running: '#22C55E',
  finished: '#3B82F6',
  failed: '#EF4444',
  idle: '#64748B',
  warning: '#F59E0B',
} as const;

/** Vivid, legible-on-#0F172A hues cycled per vessel. */
const VESSEL_PALETTE = [
  '#38BDF8',
  '#F472B6',
  '#4ADE80',
  '#FBBF24',
  '#A78BFA',
  '#FB923C',
  '#2DD4BF',
  '#F87171',
] as const;

/**
 * Deterministic vessel colour: djb2 hash of the name → one of 8 palette hues.
 * Same name always maps to the same colour (stable across renders / sessions).
 */
export function vesselColor(name: string): string {
  let hash = 5381;
  for (let i = 0; i < name.length; i++) {
    hash = ((hash << 5) + hash + name.charCodeAt(i)) | 0; // hash * 33 + c, 32-bit
  }
  return VESSEL_PALETTE[Math.abs(hash) % VESSEL_PALETTE.length];
}
