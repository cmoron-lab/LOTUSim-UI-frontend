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
 * Thin operations-console top bar: brand and route nav on the left, and on the right a
 * live cluster — run control, the active ROS instance, the vessel-feed connection pill
 * and the settings gear.
 *
 * Every prop past `title` is optional, because most pages have no live feed and no
 * simulation to launch. Pass nothing and you get brand plus navigation.
 *
 * This replaces a bar that centred a 4 kB SVG next to an h4 whose line box was taller
 * than the image, so brand and wordmark never sat on the same line. There is no image
 * here: the wordmark is type.
 */

import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Box,
  Button,
  IconButton,
  MenuItem,
  Select,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import DnsRoundedIcon from '@mui/icons-material/DnsRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import StopRoundedIcon from '@mui/icons-material/StopRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import type { FeedStatus } from '../../services/websocketClient';
import { STATUS_COLORS } from '../../theme';

/** The bar is 56px; pages that size themselves against it import this. */
export const HEADER_HEIGHT = 56;

interface HeaderProps {
  title?: string;
  /** Active ROS instance, shown as a chip. Omit to hide it. */
  instance?: string;
  /** Omit to hide the connection pill, e.g. on pages with no live feed. */
  feedStatus?: FeedStatus;
  onOpenSettings?: () => void;
  /** Provide to show run control. An empty array renders it disabled. */
  scenarios?: string[];
  onLaunchScenario?: (name: string) => void;
  onClearSimulation?: () => void;
}

const FEED_META: Record<FeedStatus, { label: string; color: string; pulse: boolean }> = {
  online: { label: 'Online', color: STATUS_COLORS.running, pulse: true },
  connecting: { label: 'Connecting…', color: STATUS_COLORS.idle, pulse: false },
  reconnecting: { label: 'Reconnecting…', color: STATUS_COLORS.warning, pulse: false },
  offline: { label: 'Offline', color: STATUS_COLORS.failed, pulse: false },
};

const Header: React.FC<HeaderProps> = ({
  title = 'LOTUSim',
  instance,
  feedStatus,
  onOpenSettings,
  scenarios,
  onLaunchScenario,
  onClearSimulation,
}) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [selectedScenario, setSelectedScenario] = useState('');

  const nav = [
    { label: 'Map', path: '/', active: pathname === '/' },
    { label: 'Models', path: '/models', active: pathname.startsWith('/models') },
    { label: 'Scenarios', path: '/scenarios', active: pathname.startsWith('/scenarios') },
  ];

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        height: HEADER_HEIGHT,
        backgroundColor: 'background.default',
        backgroundImage: 'none',
        border: 'none',
        borderBottom: '1px solid',
        borderBottomColor: 'divider',
      }}
    >
      <Toolbar
        variant="dense"
        disableGutters
        sx={{ minHeight: HEADER_HEIGHT, height: HEADER_HEIGHT, px: 2, gap: 3 }}
      >
        {/* Brand */}
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
          <Typography
            component="span"
            sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.06em', color: 'text.primary' }}
          >
            {title}
          </Typography>
          <Typography
            component="span"
            sx={{
              fontSize: 12,
              letterSpacing: '0.02em',
              color: 'text.secondary',
              display: { xs: 'none', md: 'inline' },
            }}
          >
            Operations Console
          </Typography>
        </Box>

        {/* Route nav: an underline, not a raised button. */}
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

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          {/* Run control. This is where the sidebar's scenario selector, Launch and
              Clear buttons moved to: the map wants the whole viewport, and these three
              belong with the other live controls rather than in a panel of their own. */}
          {scenarios && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Select
                size="small"
                displayEmpty
                value={selectedScenario}
                onChange={(e) => setSelectedScenario(e.target.value)}
                sx={{ minWidth: 150, fontSize: 13, '& .MuiSelect-select': { py: 0.5 } }}
              >
                <MenuItem value="">
                  <em>{scenarios.length ? 'Scenario…' : 'No scenarios'}</em>
                </MenuItem>
                {scenarios.map((name) => (
                  <MenuItem key={name} value={name}>
                    {name}
                  </MenuItem>
                ))}
              </Select>
              <Tooltip title="Launch scenario" arrow>
                <IconButton
                  size="small"
                  disabled={!selectedScenario}
                  onClick={() => onLaunchScenario?.(selectedScenario)}
                  sx={{ color: 'success.main' }}
                >
                  <PlayArrowRoundedIcon sx={{ fontSize: 20 }} />
                </IconButton>
              </Tooltip>
              <Tooltip title="Clear simulation" arrow>
                <IconButton
                  size="small"
                  onClick={() => onClearSimulation?.()}
                  sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}
                >
                  <StopRoundedIcon sx={{ fontSize: 20 }} />
                </IconButton>
              </Tooltip>
            </Box>
          )}

          {instance && (
            <Tooltip title="ROS instance" arrow>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.75,
                  px: 1,
                  py: 0.5,
                  borderRadius: 1,
                  backgroundColor: 'background.paper',
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              >
                <DnsRoundedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                <Typography
                  component="span"
                  sx={{ fontSize: 13, fontWeight: 500, color: 'text.primary' }}
                >
                  {instance}
                </Typography>
              </Box>
            </Tooltip>
          )}

          {feedStatus && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Box
                className={FEED_META[feedStatus].pulse ? 'feed-dot--pulse' : undefined}
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  flexShrink: 0,
                  backgroundColor: FEED_META[feedStatus].color,
                }}
              />
              <Typography
                component="span"
                sx={{ fontSize: 12, color: 'text.secondary', whiteSpace: 'nowrap' }}
              >
                {FEED_META[feedStatus].label}
              </Typography>
            </Box>
          )}

          {onOpenSettings && (
            <Tooltip title="Connection settings" arrow>
              <IconButton
                size="small"
                onClick={onOpenSettings}
                sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary' } }}
              >
                <SettingsRoundedIcon sx={{ fontSize: 20 }} />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Header;
