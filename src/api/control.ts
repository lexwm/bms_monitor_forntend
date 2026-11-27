import { ApiFailure } from './client';
import {
 validateControlBatchInput, validateControlBatchResponse, validateControlCreate, validateControlError, validateControlIntent, validateControlReceipt, validateControlResolution,
 type ControlBatch, type ControlBatchInput, type ControlIntent, type ControlRequest, type ControlResolution,
} from './validation';

export const controlPath = '/api/v1/battery/control';
export type ControlDecision = { intent: ControlIntent } | { requestId: string; resolution: ControlResolution };

export function controlWriteOrigin({ protocol, hostname }: Location = window.location): boolean {
 return protocol === 'https:' || (protocol === 'http:' && ['127.0.0.1', '[::1]', 'localhost'].includes(hostname));
}

export const canonicalUuid = (value: string) => /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/.test(value) && value.length === 36;
export const decisionRequestId = (value: ControlDecision) => 'intent' in value ? value.intent.request_id : value.requestId;

function canonicalTime(value: string) {
 const [seconds, fraction] = value.slice(0, -1).split('.');
 return seconds + '.' + (fraction ?? '').padEnd(6, '0') + 'Z';
}

export function matchesIntent(a: ControlIntent, b: ControlIntent) {
 return a.request_id === b.request_id && a.schema === b.schema && a.device_id === b.device_id && a.boot_id === b.boot_id
  && a.catalog_id === b.catalog_id && canonicalTime(a.expires_at) === canonicalTime(b.expires_at)
  && a.command.action === b.command.action && (a.command.action === 'acknowledge'
   ? b.command.action === 'acknowledge' && a.command.pending_operation_id === b.command.pending_operation_id
   : b.command.action === 'set' && a.command.target === b.command.target && a.command.encoding === b.command.encoding
    && a.command.expected === b.command.expected && a.command.value === b.command.value);
}

export function observedDecision(decision: ControlDecision, request: ControlRequest): boolean {
 if ('intent' in decision) return matchesIntent(decision.intent, request.request);
 const stored = request.review_resolution?.resolution;
 const desired = decision.resolution;
 return request.request.request_id === decision.requestId && stored?.resolution_id === desired.resolution_id
  && stored.expected_revision === desired.expected_revision && stored.decision === desired.decision && stored.note === desired.note
  && stored.report_numbers.length === desired.report_numbers.length && stored.report_numbers.every((number, i) => number === desired.report_numbers[i]);
}

export class ControlFailure extends ApiFailure {
 constructor(code: string, public readonly uncertain: boolean) { super(code); }
}

export function matchesBatch(input: ControlBatchInput, batch: ControlBatch): boolean {
 return batch.batch_id === input.batch_id && batch.changes.length === input.changes.length
  && input.changes.every((change, i) => change.target === batch.changes[i]?.target
   && change.expected === batch.changes[i]?.expected && change.value === batch.changes[i]?.value);
}

const batchSlot = 'bms-control-unconfirmed-batch';
export function pendingBatch(): ControlBatchInput | null {
 try {
  const data: unknown = JSON.parse(sessionStorage.getItem(batchSlot) ?? 'null');
  return validateControlBatchInput(data) ? data : null;
 } catch { return null; }
}

export function rememberBatch(input: ControlBatchInput | null): void {
 try {
  if (input) sessionStorage.setItem(batchSlot, JSON.stringify(input));
  else sessionStorage.removeItem(batchSlot);
 } catch { /* The batch remains available in memory. */ }
}

export async function sendControlBatch(input: ControlBatchInput, password: string): Promise<ControlBatch> {
 const batch = await sendBatchRequest('/batches', input.batch_id, password, JSON.stringify(input));
 if (matchesBatch(input, batch)) return batch;
 throw new ControlFailure('incompatible_response', true);
}

export function cancelControlBatch(id: string, password: string): Promise<ControlBatch> {
 return sendBatchRequest('/batches/' + id + '/cancel', id, password);
}

async function sendBatchRequest(path: string, id: string, password: string, body?: string): Promise<ControlBatch> {
 if (!controlWriteOrigin()) throw new ControlFailure('origin_forbidden', false);
 const response = await fetch(controlPath + path, {
  method: 'POST', cache: 'no-store', credentials: 'omit', redirect: 'error',
  headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + password },
  body: body ?? null, signal: AbortSignal.timeout(5000),
 });
 if (!response.headers.get('content-type')?.includes('application/json')) throw new ControlFailure('incompatible_response', true);
 const data: unknown = await response.json();
 if ((response.status === 200 || response.status === 201) && validateControlBatchResponse(data)
  && data.batch?.batch_id === id) return data.batch;
 if (!response.ok && validateControlError(data)) throw new ControlFailure(data.error.code, response.status === 429 || response.status >= 500);
 throw new ControlFailure('incompatible_response', true);
}

export async function sendControlDecision(decision: ControlDecision, password: string): Promise<void> {
 if (!controlWriteOrigin()) throw new ControlFailure('origin_forbidden', false);
 const key = decisionRequestId(decision);
 const create = 'intent' in decision;
 const response = await fetch(create ? controlPath + '/requests' : controlPath + '/requests/' + key + '/resolutions', {
  method: 'POST',
  cache: 'no-store',
  credentials: 'omit',
  redirect: 'error',
  headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + password },
  body: JSON.stringify(create ? decision.intent : decision.resolution),
  signal: AbortSignal.timeout(5000),
 });
 if (!response.headers.get('content-type')?.includes('application/json')) throw new ControlFailure('incompatible_response', true);
 const data: unknown = await response.json();
 if ((response.status === 200 || response.status === 201) && (create
  ? validateControlCreate(data) && data.request_id === key && matchesIntent(decision.intent, data.request.request)
  : validateControlReceipt(data) && data.request_id === key && data.resolution_id === decision.resolution.resolution_id)) return;
 if (!response.ok && validateControlError(data)) throw new ControlFailure(data.error.code, response.status === 429 || response.status >= 500);
 throw new ControlFailure('incompatible_response', true);
}

const decisionSlot = 'bms-control-unconfirmed';
const requestSlot = 'bms-control-last-viewed';

export function pendingDecision(): ControlDecision | null {
 try {
  const stored: unknown = JSON.parse(sessionStorage.getItem(decisionSlot) ?? 'null');
  if (typeof stored !== 'object' || stored === null) return null;
  if ('intent' in stored && validateControlIntent(stored.intent)) return { intent: stored.intent };
  if ('requestId' in stored && typeof stored.requestId === 'string' && canonicalUuid(stored.requestId)
   && 'resolution' in stored && validateControlResolution(stored.resolution)) return { requestId: stored.requestId, resolution: stored.resolution };
 } catch { /* Storage can be disabled. */ }
 return null;
}

export function saveDecision(decision: ControlDecision | null): void {
 try {
  if (decision) sessionStorage.setItem(decisionSlot, JSON.stringify(decision));
  else sessionStorage.removeItem(decisionSlot);
 } catch { /* A decision remains available in memory. */ }
}

export function previouslyViewed(): string | null {
 try {
  const id = sessionStorage.getItem(requestSlot);
  return id && canonicalUuid(id) ? id : null;
 } catch { return null; }
}
export function rememberRequest(id: string): void {
 try { sessionStorage.setItem(requestSlot, id); } catch { /* The current view still works. */ }
}

export const parseControlValue = (value: string, capacity: boolean): number | null => {
 if (!capacity) return /^\d{1,5}$/.test(value) ? Number(value) : null;
 const parts = /^(\d{1,3})(?:[.,](\d{1,2}))?$/.exec(value);
 return parts ? Number(parts[1]) * 1000 + Number((parts[2] ?? '').padEnd(2, '0')) * 10 : null;
};
