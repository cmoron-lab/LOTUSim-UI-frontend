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
 * *******************************   REST API CLIENT   ********************************
 * ************************************************************************************
 *
 * This module provides TypeScript wrappers around the backend REST APIs.
 *
 * - Centralizes all HTTP calls made to the server (via Axios).
 * - Each section groups related endpoints (Server, Scenario, Instance, Model).
 * - Responses are strongly typed using TypeScript generics.
 * - Local storage is used to persist server address and active instance.
 * - Errors are NOT caught here: axios rejections propagate to the caller, which
 *   decides how to surface them (toast, best-effort silence, etc). Use
 *   `errorMessage()` below to turn a caught error into a display string.
 *
 */

import axios from 'axios';

/**
 * ************************************************************************************
 * ******************************   Server Configuration   ****************************
 * ************************************************************************************
 *
 * This section defines environment variables, wave, wind, weather.
 */
export const getAddress = (): { ip: string, port: number } => {
    const ip = localStorage.getItem('ip') || 'localhost';
    const port = parseInt(localStorage.getItem('port') || '', 10);

    return {
        ip,
        port: Number.isInteger(port) && port >= 1 && port <= 65535 ? port : 5050,
    };
};

let currentIp: string = getAddress().ip;
let currentPort: number = getAddress().port;

export const saveAddress = (ip: string, port: number) => {
    localStorage.setItem('ip', ip);
    localStorage.setItem('port', port.toString());
    currentIp = ip;
    currentPort = port;
};

export const saveInstance = (instance: string) => {
    localStorage.setItem('instance', instance);
};

export const getInstance = (): string => {
    return localStorage.getItem('instance') || 'lotusim';
};

/**
 * Turns a caught error (typically an axios rejection) into a display string.
 */
export function errorMessage(e: unknown): string {
    if (axios.isAxiosError(e) && e.response) {
        const data = e.response.data as { error?: string } | undefined;
        return `HTTP ${e.response.status} — ${data?.error ?? e.response.statusText}`;
    }
    if (e instanceof Error) return e.message;
    return String(e);
}

/**
 * ************************************************************************************
 * *******************************   SCENARIO APIs   **********************************
 * ************************************************************************************
 *
 * A Scenario is defined as a group of vessels, weather, and environment settings.
 *
 * - Scenarios are saved as JSON files on the server.
 * - They can be loaded through mascmd when scenario is launched.
 * - Weather settings to be implemented.
 */

export const listScenarios = async (): Promise<string[]> => {
    const response = await axios.get<string[]>(`http://${currentIp}:${currentPort}/scenarios`);
    return response.data;
};

export const createScenario = async (requestBody: Record<string, unknown>): Promise<void> => {
    await axios.post(`http://${currentIp}:${currentPort}/scenarios`, requestBody);
};

export const deleteScenario = async (name: string): Promise<void> => {
    await axios.delete(`http://${currentIp}:${currentPort}/scenarios/${name}`);
};


/**
 * ************************************************************************************
 * ******************************   INSTANCES APIs   **********************************
 * ************************************************************************************
 * An Instance is defined as a running process of lotusim
 *
 * This is yet to be implemented but the idea is that there is multiple instance running for RL training
 */
export const listInstances = async (): Promise<string[]> => {
    const response = await axios.get<string[]>(`http://${currentIp}:${currentPort}/instances`);
    return response.data;
};

export const createInstance = async (requestBody: Record<string, unknown>): Promise<void> => {
    await axios.post(`http://${currentIp}:${currentPort}/instances`, requestBody);
};

export const deleteInstance = async (name: string): Promise<void> => {
    await axios.delete(`http://${currentIp}:${currentPort}/instances/${name}`);
};

export const spawnVesselOnInstance = async (instanceName: string, mascmd: string): Promise<void> => {
    await axios.post(`http://${currentIp}:${currentPort}/instance/${instanceName}/vessel`, mascmd, {
        headers: {
            "Content-Type": "application/json",
        },
    });
};

/**
 * ************************************************************************************
 * *******************************   MODELS APIs   ************************************
 * ************************************************************************************
 * This APIs handle all the assets (3D models, images) used for vessels.
 */
export const listModels = async (): Promise<string[]> => {
    const response = await axios.get<string[]>(`http://${currentIp}:${currentPort}/models`);
    return response.data;
};

export const createModel = async (requestBody: Record<string, unknown>, stlFile: File, image: File): Promise<void> => {
    await axios.post(`http://${currentIp}:${currentPort}/model`, requestBody);

    const formData = new FormData();
    formData.append('stlFile', stlFile);
    formData.append('image', image);
    formData.append('modelName', requestBody.modelName as string);
    await axios.post(`http://${currentIp}:${currentPort}/upload`, formData);
};

export const deleteModel = async (name: string): Promise<void> => {
    await axios.delete(`http://${currentIp}:${currentPort}/model`, {
        params: { name }
    });
};
