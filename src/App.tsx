/*
 * Copyright (c) 2025 Naval Group
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License 2.0 which is available at
 * https://www.eclipse.org/legal/epl-2.0.
 *
 * SPDX-License-Identifier: EPL-2.0
 */
import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import ModelSelection from './components/models/ModelDashboard';
import { HomeDashboard } from './components/home/HomeDashboard';
import InstanceDashboard from './components/instances/InstancesDashboard';
import { ScenarioDashboard } from './components/scenarios/ScenariosDashboard';
import { ScenarioEditor } from './components/scenarios/ScenarioEditor';
import { ToastProvider } from './context/ToastContext';
import theme from './theme';
// theme.ts asks for Inter and nothing was ever loading it, so every screen has been
// falling back to system-ui. Self-hosted through @fontsource rather than a Google
// Fonts link: no third-party request, and it works with no network at all.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './App.css';

const App: React.FC = () => {
  return (
    <ThemeProvider theme={theme}>
      {/* CssBaseline paints <body> with the theme's background and text colour. */}
      <CssBaseline />
      <ToastProvider>
        <BrowserRouter>
          <div className="App-content">
            <Routes>
              <Route path="/models" element={<ModelSelection />} />
              <Route path="/instances" element={<InstanceDashboard />} />
              <Route path="/instances/:name" element={<InstanceDashboard />} />
              <Route path="/scenarios" element={<ScenarioDashboard />} />
              <Route path="/scenarios/:name" element={<ScenarioEditor />} />

              {/* TODO: Temp route for quick debugging. Currently only support one instance "" */}
              <Route path="/" element={<HomeDashboard />} />
              {/* <Route path="/" element={<InstanceDashboard />} /> */}

              <Route path="*" element={<InstanceDashboard />} />
            </Routes>
          </div>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
};

export default App;
