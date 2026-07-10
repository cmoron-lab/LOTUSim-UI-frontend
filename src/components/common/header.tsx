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
 * *******************************   HEADER COMPONENT   *******************************
 * ************************************************************************************
 *
 * Thin operations-console top bar: brand + route nav on the left, and on the
 * right a live cluster — the active ROS instance chip, the vessel-feed
 * connection pill, and the settings gear.
 */

import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppBar, Box, Button, IconButton, Toolbar, Tooltip, Typography } from '@mui/material';
import DnsRoundedIcon from '@mui/icons-material/DnsRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';

/** Live state of the vessel feed. Produced by A3's useVesselFeed hook. */
export type FeedStatus = 'connecting' | 'online' | 'reconnecting' | 'offline';

interface HeaderProps {
  instance: string;
  /** Omit to hide the connection pill (e.g. on pages with no live feed). */
  feedStatus?: FeedStatus;
  onOpenSettings: () => void;
}

const FEED_META: Record<FeedStatus, { label: string; color: string; pulse: boolean }> = {
  online: { label: 'Online', color: '#22C55E', pulse: true },
  connecting: { label: 'Connecting…', color: '#64748B', pulse: false },
  reconnecting: { label: 'Reconnecting…', color: '#F59E0B', pulse: false },
  offline: { label: 'Offline', color: '#EF4444', pulse: false },
};

const Header: React.FC<HeaderProps> = ({ instance, feedStatus, onOpenSettings }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const nav = [
    { label: 'Map', path: '/', active: pathname === '/' },
    { label: 'Models', path: '/models', active: pathname.startsWith('/models') },
  ];

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        height: 56,
        backgroundColor: '#0F172A',
        border: 'none',
        borderBottom: '1px solid #334155',
        backgroundImage: 'none',
      }}
    >
      <Toolbar variant="dense" disableGutters sx={{ minHeight: 56, height: 56, px: 2, gap: 3 }}>
        {/* Brand */}
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
          <Typography
            component="span"
            sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.06em', color: 'text.primary' }}
          >
            LOTUSim
          </Typography>
          <Typography
            component="span"
            sx={{ fontSize: 12, letterSpacing: '0.02em', color: 'text.secondary' }}
          >
            Operations Console
          </Typography>
        </Box>

        {/* Route nav */}
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          {nav.map((n) => (
            <Button
              key={n.path}
              size="small"
              disableRipple
              onClick={() => navigate(n.path)}
              sx={{
                minWidth: 0,
                px: 1.25,
                borderRadius: 0,
                fontWeight: 600,
                color: n.active ? 'primary.main' : 'text.secondary',
                borderBottom: '2px solid',
                borderColor: n.active ? 'primary.main' : 'transparent',
                '&:hover': { color: 'text.primary', backgroundColor: 'transparent' },
              }}
            >
              {n.label}
            </Button>
          ))}
        </Box>

        <Box sx={{ flexGrow: 1 }} />

        {/* Live cluster */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Tooltip title="ROS instance" arrow>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
                px: 1,
                py: 0.5,
                borderRadius: 1,
                backgroundColor: '#1E293B',
                border: '1px solid #334155',
              }}
            >
              <DnsRoundedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
              <Typography component="span" sx={{ fontSize: 13, fontWeight: 500, color: 'text.primary' }}>
                {instance}
              </Typography>
            </Box>
          </Tooltip>

          {feedStatus && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Box
                className={FEED_META[feedStatus].pulse ? 'feed-dot feed-dot--pulse' : 'feed-dot'}
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: FEED_META[feedStatus].color,
                }}
              />
              <Typography component="span" sx={{ fontSize: 12, color: 'text.secondary' }}>
                {FEED_META[feedStatus].label}
              </Typography>
            </Box>
          )}

          <Tooltip title="Settings" arrow>
            <IconButton
              size="small"
              onClick={onOpenSettings}
              sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary' } }}
            >
              <SettingsRoundedIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Header;
