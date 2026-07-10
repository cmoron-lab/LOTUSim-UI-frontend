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
 * Exponential backoff delay (ms) for WebSocket reconnection attempts.
 * 1s, 2s, 4s, 8s, capped at 15s.
 */
export function nextDelay(attempt: number): number {
  return Math.min(1000 * 2 ** attempt, 15000);
}
