import { afterEach, describe, expect, it, vi } from 'vitest';
import { matchesIntent, parseControlValue, pendingDecision, saveDecision } from '../src/api/control';
import type { ControlIntent } from '../src/api/validation';

const intent: ControlIntent = {
 schema: 1, request_id: '11111111-1111-4111-8111-111111111111', device_id: 'sacred-sun-monitor-01',
 boot_id: '0123456789abcdef', catalog_id: 'jbd-0.3.1-fields-v1', expires_at: '2026-11-23T15:00:00.123Z',
 command: { action: 'set', encoding: 'mah', target: 'remaining_capacity', expected: 109780, value: 200000 },
};

afterEach(() => vi.unstubAllGlobals());

describe('control input and replay', () => {
 it('builds integer mAh from Ukrainian decimal input without rounding', () => {
  expect(parseControlValue('109,79', true)).toBe(109790);
  expect(parseControlValue('120.5', true)).toBe(120500);
  expect(parseControlValue('109,789', true)).toBeNull();
  expect(parseControlValue('1e2', true)).toBeNull();
  expect(parseControlValue('09', false)).toBe(9);
 });

 it('matches exact expected values and timestamps when reconciling a replay', () => {
  expect(matchesIntent(intent, { ...intent, expires_at: '2026-11-23T15:00:00.123000Z' })).toBe(true);
  expect(matchesIntent(intent, { ...intent, expires_at: '2026-11-23T15:00:00.123001Z' })).toBe(false);
  expect(matchesIntent(intent, { ...intent, command: { action: 'set', encoding: 'mah', target: 'remaining_capacity', expected: 109790, value: 200000 } })).toBe(false);
 });

 it('recovers only a validated unchanged decision from tab storage', () => {
  const values = new Map<string, string>();
  vi.stubGlobal('sessionStorage', { setItem: (key: string, value: string) => values.set(key, value),
   getItem: (key: string) => values.get(key) ?? null, removeItem: (key: string) => values.delete(key) });
  saveDecision({ intent });
  expect(pendingDecision()).toEqual({ intent });
  for (const key of values.keys()) values.set(key, '{"intent":{"request_id":"unvalidated"}}');
  expect(pendingDecision()).toBeNull();
 });
});
