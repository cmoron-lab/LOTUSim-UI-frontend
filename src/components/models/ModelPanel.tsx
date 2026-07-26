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
 * Displays a responsive grid of model previews with options to edit or delete each model.
 *
 * Features:
 * - Uses Material-UI ImageList to display model previews.
 * - Responsive column count based on screen size (xs, sm, md).
 * - Fetches preview images from the server using model names.
 * - Provides delete functionality for each model.
 * - (Optional) Edit functionality can be enabled via handleEdit callback.
 *
 * Props:
 * - model_name_list: string[] — Array of model names to display.
 * - handleEdit: (modelName: string) => void — Callback when the edit button is clicked.
 * - handleDelete: (modelName: string) => void — Callback when the delete button is clicked.
 *
 */

import DeleteIcon from '@mui/icons-material/Delete';
import ImageList from '@mui/material/ImageList';
import ImageListItem from '@mui/material/ImageListItem';
import ImageListItemBar from '@mui/material/ImageListItemBar';
import IconButton from '@mui/material/IconButton';
import { getAddress } from '../../services/api';
import { useTheme, useMediaQuery, Typography } from '@mui/material';

interface ModelPanelsProps {
  modelNameList: string[];
  handleDelete: (modelName: string) => void;
}

const ModelPanels: React.FC<ModelPanelsProps> = ({ modelNameList, handleDelete }) => {
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down('sm'));
  const isMd = useMediaQuery(theme.breakpoints.up('md'));
  const cols = isXs ? 1 : isMd ? 4 : 2;

  const models = Array.isArray(modelNameList) ? modelNameList : [];
  if (models.length === 0) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          width: '100%',
          height: '100%',
        }}
      >
        <Typography variant="h6" color="text.secondary">
          No models available
        </Typography>
      </div>
    );
  }

  const { ip, port } = getAddress();

  return (
    <ImageList
      // The grid used to run edge to edge with no gutter, so the tiles read as one
      // unbroken sheet rather than as cards.
      sx={{ width: '100%', height: '100%', m: 0, p: 2 }}
      cols={cols}
      rowHeight={300}
      gap={16}
    >
      {models.map((modelName) => (
        <ImageListItem
          key={modelName}
          sx={{
            height: 300,
            width: '100%',
            overflow: 'hidden',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <img
            src={`http://${ip}:${port}/models/${modelName}/preview`}
            alt={modelName}
            loading="lazy"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              backgroundColor: theme.palette.background.default,
            }}
            onError={(e) => {
              const target = e.currentTarget;
              target.style.display = 'none';
              const placeholder = document.createElement('div');
              placeholder.textContent = 'No image is found';
              // Built by hand rather than rendered, so the palette has to be read out of
              // the theme here instead of coming from an sx prop.
              // 50px here filled the whole tile and wrapped mid-sentence.
              placeholder.style.cssText = `width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:${theme.palette.text.secondary};background:${theme.palette.background.default};font-size:0.875rem;`;
              target.parentElement?.insertBefore(placeholder, target);
            }}
          />
          <ImageListItemBar
            title={modelName}
            actionIcon={
              <IconButton
                sx={{
                  color: 'rgba(255, 255, 255, 0.54)',
                  '&:hover': { color: 'white' },
                }}
                aria-label={`delete ${modelName}`}
                onClick={() => handleDelete(modelName)}
              >
                <DeleteIcon />
              </IconButton>
            }
          />
        </ImageListItem>
      ))}
    </ImageList>
  );
};

export default ModelPanels;
