/*
 * Copyright (c) 2025 Naval Group
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License 2.0 which is available at
 * https://www.eclipse.org/legal/epl-2.0.
 *
 * SPDX-License-Identifier: EPL-2.0
 */

import { test, expect } from 'bun:test';
import { nextDelay } from './backoff';

test('nextDelay grows exponentially and caps at 15000', () => {
  expect(nextDelay(0)).toBe(1000);
  expect(nextDelay(1)).toBe(2000);
  expect(nextDelay(2)).toBe(4000);
  expect(nextDelay(3)).toBe(8000);
  expect(nextDelay(4)).toBe(15000);
  expect(nextDelay(10)).toBe(15000);
});
