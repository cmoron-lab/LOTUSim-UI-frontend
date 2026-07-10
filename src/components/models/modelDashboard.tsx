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
 * *******************************   MODEL DASHBOARD   *********************************
 * ************************************************************************************
 *
 * The main dashboard for managing simulation models in Lotusim.
 *
 * Features:
 * - Displays a list of available simulation models.
 * - Supports creating, editing, and deleting models.
 * - Integrates AddModelDialog and EditDialog for model creation and modification.
 * - Uses ModelPanels to show models and provide edit/delete actions.
 * - Page header has an "Add model" button to open AddModelDialog.
 * - Fetches model list from backend APIs (listModels, createModel, deleteModel).
 *
 */

import * as React from 'react';
import Header from "../common/header";
import ModelPanels from "./modelPanel"
import EditDialog from "./modelEdit"
import AddIcon from '@mui/icons-material/Add';
import { Box, Button, Skeleton, Typography } from '@mui/material';
import { listModels, createModel, deleteModel, errorMessage, getInstance } from '../common/apis';
import { AddModelDialog } from "./modelAdd"
import SettingsDialog from "../common/SettingsDialog";
import { useToast } from '../common/toast';

const ModelDashboard: React.FC = () => {
    const toast = useToast();
    const [folders, setFolders] = React.useState<string[]>([]);
    const [loading, setLoading] = React.useState<boolean>(true);
    const [refreshFlag, setRefreshFlag] = React.useState<boolean>(false);
    const [instance, setInstance] = React.useState<string>(getInstance());
    const [settingsOpen, setSettingsOpen] = React.useState<boolean>(false);

    const [openEditModelDialog, setOpenEditModelDialog] = React.useState<boolean>(false);
    const [openAddModelDialog, setOpenAddModelDialog] = React.useState<boolean>(false);
    const [currentModel, setCurrentModel] = React.useState<string>('');


    // Runs once per refreshFlag change — a failed fetch toasts once and keeps
    // the list empty (the dashboard stays usable, e.g. to fix the settings).
    React.useEffect(() => {
        const fetchFolders = async () => {
            try {
                setLoading(true);
                const models = await listModels();
                setFolders(models);
            } catch (error) {
                setFolders([]);
                toast.error(errorMessage(error));
            } finally {
                setLoading(false);
            }
        };

        fetchFolders();
    }, [refreshFlag, toast]);

    const handleDelete = async (modelName: string) => {
        try {
            await deleteModel(modelName);
            toast.success(`Model ${modelName} deleted`);
            setRefreshFlag(prev => !prev);
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    const handleEdit = (modelName: string) => {
        setCurrentModel(modelName);
        setOpenEditModelDialog(true);
    };

    // TODO: rename not implemented yet (no backend endpoint). EditDialog's Save
    // button is unreachable today (Edit action is disabled in modelPanel.tsx).
    const handleRename = (modelName: string, newName: string) => {
        console.log(`Rename requested: ${modelName} -> ${newName}`);
    };

    const handleAdd = () => {
        setOpenAddModelDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenEditModelDialog(false);
        setOpenAddModelDialog(false);
    };

    // Errors propagate to AddModelDialog, which toasts and stays open.
    const handleSave = async (requestBody: Record<string, unknown>, stlFile: File, image: File) => {
        await createModel(requestBody, stlFile, image);
        setRefreshFlag(prev => !prev);
    };

    return (
        <Box sx={{ height: '100%', width: '100%', overflowY: 'auto' }}>
            <Header instance={instance} onOpenSettings={() => setSettingsOpen(true)} />
            <Box sx={{ maxWidth: 1200, mx: 'auto', px: 3, py: 4 }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 3, gap: 2 }}>
                    <Box>
                        <Typography variant="h5" sx={{ fontWeight: 600 }}>Models</Typography>
                        <Typography variant="body2" color="text.secondary">
                            Vessel models available to the simulation
                        </Typography>
                    </Box>
                    <Button variant="contained" startIcon={<AddIcon />} onClick={handleAdd}>
                        Add model
                    </Button>
                </Box>

                {loading ? (
                    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 2 }}>
                        {[0, 1, 2, 3].map((i) => (
                            <Skeleton key={i} variant="rectangular" height={220} sx={{ borderRadius: '10px' }} />
                        ))}
                    </Box>
                ) : (
                    <ModelPanels model_name_list={folders} handleDelete={handleDelete} handleEdit={handleEdit} />
                )}
            </Box>
            <EditDialog
                open={openEditModelDialog}
                modelName={currentModel}
                onClose={handleCloseDialog}
                onSave={handleRename}
            />
            <AddModelDialog
                open={openAddModelDialog}
                onClose={handleCloseDialog}
                onSave={handleSave}
            />
            <SettingsDialog
                open={settingsOpen}
                onClose={() => setSettingsOpen(false)}
                onSaved={(s) => setInstance(s.instance)}
            />
        </Box>
    );
};

export default ModelDashboard;
