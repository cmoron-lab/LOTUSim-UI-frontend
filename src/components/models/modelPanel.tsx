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
 * *******************************   MODEL PANELS COMPONENT   ************************
 * ************************************************************************************
 *
 * Displays a responsive grid of model preview cards with options to edit or delete
 * each model.
 *
 * Features:
 * - Auto-filling CSS grid of cards (no manual breakpoint bookkeeping).
 * - Fetches preview images from the server using model names, with a clean
 *   fallback (vessel icon) if the image fails to load.
 * - Confirms before deleting a model.
 * - (Optional) Edit functionality can be enabled via handleEdit callback.
 *
 * Props:
 * - model_name_list: string[] — Array of model names to display.
 * - handleEdit: (modelName: string) => void — Callback when the edit button is clicked.
 * - handleDelete: (modelName: string) => void — Callback when the delete button is clicked.
 *
 */

import { useState } from 'react';
import DeleteIcon from '@mui/icons-material/Delete';
import DirectionsBoatIcon from '@mui/icons-material/DirectionsBoat';
import { Box, Card, IconButton, Typography } from '@mui/material';
import { getAddress } from '../common/apis';

interface ModelPanelsProps {
    model_name_list: string[];
    handleEdit: (modelName: string) => void;
    handleDelete: (modelName: string) => void;
}

const ModelCard: React.FC<{ modelName: string; onDelete: (name: string) => void }> = ({ modelName, onDelete }) => {
    const [imgError, setImgError] = useState(false);
    const { ip, port } = getAddress();

    return (
        <Card
            sx={{
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                '&:hover': {
                    borderColor: 'primary.main',
                    boxShadow: '0 6px 20px rgba(0,0,0,0.4)',
                },
            }}
        >
            <Box sx={{ height: 180, backgroundColor: '#0F172A' }}>
                {imgError ? (
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                        <DirectionsBoatIcon sx={{ fontSize: 48, color: 'text.secondary' }} />
                    </Box>
                ) : (
                    <Box
                        component="img"
                        src={`http://${ip}:${port}/models/${modelName}/preview`}
                        alt={modelName}
                        loading="lazy"
                        onError={() => setImgError(true)}
                        sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                )}
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, px: 1.5, py: 1 }}>
                <Typography noWrap title={modelName} sx={{ fontWeight: 600 }}>
                    {modelName}
                </Typography>
                <IconButton
                    size="small"
                    aria-label={`delete ${modelName}`}
                    onClick={() => {
                        if (window.confirm(`Delete model "${modelName}"? This cannot be undone.`)) {
                            onDelete(modelName);
                        }
                    }}
                    sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}
                >
                    <DeleteIcon fontSize="small" />
                </IconButton>
            </Box>
        </Card>
    );
};

const ModelPanels: React.FC<ModelPanelsProps> = ({ model_name_list, handleDelete }) => {
    if (model_name_list.length === 0) {
        return (
            <Typography color="text.secondary" sx={{ textAlign: 'center', py: 8 }}>
                No models yet — add one to spawn custom vessels.
            </Typography>
        );
    }

    return (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 2 }}>
            {model_name_list.map((model_name) => (
                <ModelCard key={model_name} modelName={model_name} onDelete={handleDelete} />
            ))}
        </Box>
    );
};

export default ModelPanels;
