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
 * Exponential backoff delay, in ms, for reconnection attempts: 1 s, 2 s, 4 s, 8 s,
 * then capped at 15 s.
 *
 * The cap matters more than the growth: a browser tab left open against a stopped
 * backend would otherwise retry every second for hours.
 */
export function nextDelay(attempt: number): number {
  return Math.min(1000 * 2 ** attempt, 15000);
}
