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
 * *******************************   HEADER COMPONENT   ********************************
 * ************************************************************************************
 *
 * A reusable top navigation header for the dashboard.
 *
 */

import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AppBar, Box, Button, Toolbar, Typography } from '@mui/material';
import { FeedStatus } from '../../services/websocketClient';
import { STATUS_COLORS } from '../../theme';

interface HeaderProps {
  backgroundPrimaryColor?: string;
  textPrimaryColor?: string;
  title: string;
  /** When given, a live/offline pill is shown at the right of the bar. */
  feedStatus?: FeedStatus;
}

const FEED_COLORS: Record<FeedStatus, string> = {
  connecting: STATUS_COLORS.idle,
  online: STATUS_COLORS.running,
  reconnecting: STATUS_COLORS.warning,
  offline: STATUS_COLORS.failed,
};

// "live" rather than "online": what the dot reports is that frames are arriving.
const FEED_LABELS: Record<FeedStatus, string> = {
  connecting: 'connecting',
  online: 'live',
  reconnecting: 'reconnecting',
  offline: 'offline',
};

/**
 * Header Component
 *
 * A top navigation header with a title and navigation buttons.
 *
 * @param backgroundPrimaryColor - Background color of the header bar.
 * @param textPrimaryColor - Color for the text and buttons.
 * @param title - Title text displayed in the header.
 *
 *  * @example
 * <Header
 *    title="Dashboard"
 *    backgroundPrimaryColor="#1a2027"
 *    textPrimaryColor="#FFFFFF"
 * />
 */
const Header: React.FC<HeaderProps> = ({
  backgroundPrimaryColor,
  textPrimaryColor,
  title,
  feedStatus,
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  const goTo = (path: string) => {
    if (location.pathname === path) {
      navigate(0);
    } else {
      navigate(path);
    }
  };

  const navItems = [
    { label: 'Home', onClick: () => goTo('/') },
    { label: 'Models', onClick: () => goTo('/models') },
    { label: 'Scenarios', onClick: () => goTo('/scenarios') },
  ];

  return (
    <AppBar
      position="sticky"
      sx={{
        // Falls back to the theme surface rather than a hardcoded slate. Left to
        // itself AppBar paints primary.main, which in this palette is a bright
        // cyan accent. Callers can still override either colour.
        backgroundColor: backgroundPrimaryColor ?? 'background.paper',
        color: textPrimaryColor ?? 'text.primary',
        height: '64px',
      }}
    >
      <Toolbar className="App-header">
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            height: '100%',
            gap: { xs: '8px', sm: '16px', md: '24px' },
          }}
        >
          <Button onClick={() => goTo('/')} sx={{ color: textPrimaryColor, gap: '8px' }}>
            <Box
              component="img"
              src="/lotus.svg"
              alt="Lotus logo"
              sx={{ height: 'clamp(14px, calc(1.3vw + 1rem), 28px)', width: 'auto' }}
            />
            <Typography
              variant="h4"
              style={{ fontWeight: '700', fontSize: 'clamp(14px, calc(1.3vw + 1rem),28px)' }}
              sx={{ color: textPrimaryColor }}
            >
              {title}
            </Typography>
          </Button>

          {navItems.map((item) => (
            <Button
              key={item.label}
              onClick={item.onClick}
              style={{
                fontWeight: '700',
                fontSize: 'clamp(8px, calc(0.8vw + 0.8rem), 18px)',
              }}
              sx={{ color: textPrimaryColor }}
            >
              {item.label}
            </Button>
          ))}
        </Box>

        {feedStatus && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, pr: 1 }}>
            <Box
              sx={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                flexShrink: 0,
                backgroundColor: FEED_COLORS[feedStatus],
              }}
            />
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {FEED_LABELS[feedStatus]}
            </Typography>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  );
};

export default Header;
