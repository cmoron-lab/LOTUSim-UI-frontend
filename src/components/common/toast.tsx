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
 * **********************************   TOASTS   *************************************
 * ************************************************************************************
 *
 * App-wide toast notifications. Wrap the tree in <ToastProvider> once, then call
 * `const toast = useToast()` anywhere to fire `toast.success/error/info(msg)`.
 * One toast at a time — a new one replaces the current (timer resets). Errors
 * linger 6s, everything else 4s. Bottom-right, filled MUI Alert.
 */

import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Alert, Snackbar } from '@mui/material';
import type { AlertColor } from '@mui/material';

interface ToastApi {
  success: (msg: string) => void;
  error: (msg: string) => void;
  info: (msg: string) => void;
}

interface ToastState {
  id: number;
  message: string;
  severity: AlertColor;
}

const ToastContext = createContext<ToastApi | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<ToastState | null>(null);
  const [open, setOpen] = useState(false);
  const idRef = useRef(0);

  const show = useCallback((message: string, severity: AlertColor) => {
    // Bump the id so the Snackbar remounts and its auto-hide timer restarts,
    // giving proper "new replaces old" behaviour even for identical messages.
    idRef.current += 1;
    setToast({ id: idRef.current, message, severity });
    setOpen(true);
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      success: (m) => show(m, 'success'),
      error: (m) => show(m, 'error'),
      info: (m) => show(m, 'info'),
    }),
    [show],
  );

  const handleClose = (_event?: unknown, reason?: string) => {
    if (reason === 'clickaway') return;
    setOpen(false);
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      {toast && (
        <Snackbar
          key={toast.id}
          open={open}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          autoHideDuration={toast.severity === 'error' ? 6000 : 4000}
          onClose={handleClose}
        >
          <Alert
            onClose={handleClose}
            severity={toast.severity}
            variant="filled"
            sx={{ width: '100%', boxShadow: 6 }}
          >
            {toast.message}
          </Alert>
        </Snackbar>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastApi => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a <ToastProvider>');
  }
  return ctx;
};
