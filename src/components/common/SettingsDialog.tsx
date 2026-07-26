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
 * *****************************   SETTINGS DIALOG   *********************************
 * ************************************************************************************
 *
 * Connection settings — server IP / port and the active ROS instance. Persists to
 * localStorage (keys: ip, port, instance) and tells the caller, so the vessel feed can
 * reconnect against the new address.
 *
 * The instance list is best effort: with the backend down the Select falls back to a
 * free-text field, because a dialog whose whole purpose is fixing a bad address must
 * work when the address is bad.
 */

import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from '@mui/material';
import {
  getAddress,
  getInstance,
  listInstances,
  saveAddress,
  saveInstance,
} from '../../services/api';

const MIN_PORT = 1;
const MAX_PORT = 65535;

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  onSaved: (settings: { ip: string; port: number; instance: string }) => void;
}

const SettingsDialog: React.FC<SettingsDialogProps> = ({ open, onClose, onSaved }) => {
  const [ip, setIp] = useState('');
  const [port, setPort] = useState('');
  const [instance, setInstance] = useState('');
  const [instances, setInstances] = useState<string[]>([]);

  // (Re)hydrate from what is persisted, and refresh the instance list, each time the
  // dialog opens -- so it shows whatever the last save wrote rather than a stale copy.
  useEffect(() => {
    if (!open) return;
    const address = getAddress();
    setIp(address.ip);
    setPort(String(address.port));
    setInstance(getInstance());
    listInstances()
      .then(setInstances)
      .catch(() => setInstances([]));
  }, [open]);

  const ipError = ip.trim().length === 0;
  const portNumber = Number(port);
  const portError = !Number.isInteger(portNumber) || portNumber < MIN_PORT || portNumber > MAX_PORT;
  const canSave = !ipError && !portError && instance.trim().length > 0;

  const handleSave = () => {
    if (!canSave) return;
    const trimmedIp = ip.trim();
    const trimmedInstance = instance.trim();
    saveAddress(trimmedIp, portNumber);
    saveInstance(trimmedInstance);
    onSaved({ ip: trimmedIp, port: portNumber, instance: trimmedInstance });
    onClose();
  };

  // Keep the current value selectable even when the fetched list does not contain it,
  // or picking it up from localStorage would silently clear it.
  const options =
    instances.includes(instance) || instance === '' ? instances : [instance, ...instances];

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Connection settings</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 2, fontSize: 13 }}>
          Applied immediately — the vessel feed reconnects.
        </DialogContentText>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 0.5 }}>
          <TextField
            label="Server IP"
            value={ip}
            onChange={(e) => setIp(e.target.value)}
            error={ipError}
            helperText={ipError ? 'Required' : ' '}
            size="small"
            fullWidth
          />
          <TextField
            label="Port"
            type="number"
            value={port}
            onChange={(e) => setPort(e.target.value)}
            error={portError}
            helperText={portError ? `Enter a port between ${MIN_PORT} and ${MAX_PORT}` : ' '}
            slotProps={{ htmlInput: { min: MIN_PORT, max: MAX_PORT } }}
            size="small"
            fullWidth
          />
          {options.length > 0 ? (
            <FormControl size="small" fullWidth>
              <InputLabel id="settings-instance-label">Instance</InputLabel>
              <Select
                labelId="settings-instance-label"
                label="Instance"
                value={instance}
                onChange={(e) => setInstance(e.target.value)}
              >
                {options.map((name) => (
                  <MenuItem key={name} value={name}>
                    {name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          ) : (
            <TextField
              label="Instance"
              value={instance}
              onChange={(e) => setInstance(e.target.value)}
              error={instance.trim().length === 0}
              helperText={instance.trim().length === 0 ? 'Required' : ' '}
              size="small"
              fullWidth
            />
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button onClick={handleSave} variant="contained" disabled={!canSave}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SettingsDialog;
