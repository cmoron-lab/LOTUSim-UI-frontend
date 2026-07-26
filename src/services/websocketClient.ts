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
 * ******************************   WEBSOCKET CLIENT   ********************************
 * ************************************************************************************
 *
 * This module provides the `WebSocketClient` class to connect to the backend WebSocket server.
 *
 * Features:
 * - Connects to the server using IP and port from `getAddress()`.
 * - Sends client instance name to the server.
 * - Receives and validates `VesselPosition[]` messages.
 * - Provides a callback mechanism to handle incoming vessel data.
 * - Reconnects on its own, with exponential backoff, and reports a status.
 *
 * On reconnection: the backend restarting, or a laptop waking from sleep, used to
 * leave the map frozen on the last frame it happened to receive, with nothing on
 * screen to say so. Reconnecting is what makes the page survive a backend restart;
 * the status is what tells an empty map apart from a dead connection.
 */

import { getAddress, getInstance } from './api';
import { VesselPosition } from '../types';
import { nextDelay } from './backoff';

/**
 * Live state of the feed.
 *
 * `online` means the socket is open. The backend may legitimately push nothing
 * for a while (an empty scene) and that is not a connection problem.
 * `reconnecting` covers the first few retries; past those it reads as `offline`,
 * which is a statement about how it looks to a person, not a change of behaviour
 * -- retries continue either way.
 */
export type FeedStatus = 'connecting' | 'online' | 'reconnecting' | 'offline';

/** Retries past this many still retry, they just stop claiming to be transient. */
const RETRIES_BEFORE_OFFLINE = 3;

/**
 * WebSocketClient
 *
 * Manages a WebSocket connection to receive real-time vessel data from the server.
 *
 * @example
 * const client = new WebSocketClient(
 *   (data) => console.log('Received vessel data:', data),
 *   (status) => console.log('Feed is', status),
 * );
 * client.connect();
 */
export class WebSocketClient {
  private ws: WebSocket | null = null;

  private vesselPositionCallback: (data: VesselPosition[]) => void;

  private statusCallback?: (status: FeedStatus) => void;

  /** Consecutive failed attempts; reset by a successful open. */
  private attempt = 0;

  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  /** Set by disconnect(), so a reconnect already in flight does not resurrect us. */
  private disposed = false;

  constructor(
    vesselPositionCallback: (data: VesselPosition[]) => void,
    statusCallback?: (status: FeedStatus) => void
  ) {
    this.vesselPositionCallback = vesselPositionCallback;
    this.statusCallback = statusCallback;
  }

  private setStatus(status: FeedStatus): void {
    this.statusCallback?.(status);
  }

  /**
   * Initializes the WebSocket connection and sets up event handlers.
   */
  public connect(): void {
    this.disposed = false;

    if (this.ws && this.ws.readyState !== WebSocket.CLOSED) {
      console.log('WebSocket is already connected.');
      return;
    }
    // A closed socket left in this.ws would make the guard above reject every
    // reconnection, so it is dropped before dialling again.
    this.ws = null;
    this.setStatus(this.attempt === 0 ? 'connecting' : this.statusForAttempt());

    const address = getAddress();

    try {
      this.ws = new WebSocket(`ws://${address.ip}:${address.port}`);
    } catch (error) {
      // The address comes from a free-text settings field, so it can be invalid.
      // Retry rather than leaving the page with a dead feed and no explanation.
      console.error('WebSocket connect failed:', error);
      this.scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      console.log('Connected to WebSocket server');
      this.attempt = 0;
      this.setStatus('online');
      this.sendClientName();
    };

    this.ws.onmessage = (event) => {
      this.handleMessage(event);
    };

    // A failed connection fires onerror and then onclose. Reconnection is
    // scheduled from onclose only, or each failure would start two timers.
    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    this.ws.onclose = (event) => {
      if (event.wasClean) {
        console.log('Closed cleanly');
      } else {
        console.error('Connection died');
      }
      this.scheduleReconnect();
    };
  }

  private statusForAttempt(): FeedStatus {
    return this.attempt <= RETRIES_BEFORE_OFFLINE ? 'reconnecting' : 'offline';
  }

  private scheduleReconnect(): void {
    if (this.disposed || this.reconnectTimer) return;
    this.attempt += 1;
    this.setStatus(this.statusForAttempt());
    this.reconnectTimer = setTimeout(
      () => {
        this.reconnectTimer = null;
        this.connect();
      },
      nextDelay(this.attempt - 1)
    );
  }

  /**
   * Closes the WebSocket connection and stops reconnecting.
   */
  public disconnect(): void {
    this.disposed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      // Drop onclose first: otherwise closing here schedules a reconnect.
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
      console.log('WebSocket connection closed.');
    }
  }

  /**
   * Sends the client name to the WebSocket server.
   */
  public sendClientName(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const instance = getInstance();
      this.ws.send(JSON.stringify({ instance }));
      console.log(`Sent client name: ${instance}`);
    } else {
      console.error('WebSocket connection is not open.');
    }
  }

  /**
   * Handles incoming WebSocket messages, parses them, and calls the callback.
   *
   * @param event - The WebSocket message event.
   */
  private handleMessage(event: MessageEvent): void {
    try {
      const data: VesselPosition[] = JSON.parse(event.data);
      if (Array.isArray(data) && data.every((item) => item.vesselName)) {
        this.vesselPositionCallback(data);
      } else {
        console.warn('Received unexpected data format:', data);
      }
    } catch (error) {
      console.error('Error parsing incoming data:', error);
    }
  }
}
