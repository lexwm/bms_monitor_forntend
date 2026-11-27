import { useEffect, useState } from 'react';
import { ApiFailure, fetchValidated } from '../api/client';
import { controlPath } from '../api/control';
import { validateControlBatchResponse, validateControlCatalog, validateControlPolicy, validateControlRequest, validateControlState, validateControlTime, type ControlBatch, type ControlPolicy, type ControlCatalog, type ControlRequest, type ControlState } from '../api/validation';

function controlPolicy(header: string | null): ControlPolicy | null {
 if (header === null) return null;
 try {
  const value: unknown = JSON.parse(header);
  if (validateControlPolicy(value) && (value.led_timeout_seconds === null || value.led_timeout_seconds.min <= value.led_timeout_seconds.max)
   && Object.values(value.settings ?? {}).every(limit => limit === false || limit.min <= limit.max)) return value;
 } catch { /* Invalid metadata leaves writing unavailable. */ }
 return null;
}

export function useControl(requestId: string | null, batchId: string | null) {
 const [catalog, setCatalog] = useState<ControlCatalog | null>(null);
 const [state, setState] = useState<ControlState | null>(null);
 const [policy, setPolicy] = useState<ControlPolicy | null>(null);
 const [windows, setWindows] = useState(new Map<string, number>());
 const [batch, setBatch] = useState<ControlBatch | null>(null);
 const [requests, setRequests] = useState<ControlRequest[]>([]);
 const [error, setError] = useState<string | null>(null);
 const [refresh, setRefresh] = useState(0);
 useEffect(() => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let active: AbortController | null = null;
  let catalogLoaded = false;
  function clear() {
   clearTimeout(timer);
   active?.abort();
   active = null;
  }
  async function poll() {
   if (document.hidden || document.visibilityState !== 'visible' || active) return;
   const own = new AbortController();
   active = own;
   try {
    let nextPolicy: ControlPolicy | null = null;
    const deadlines = new Map<string, number>();
    const [current, batchResponse] = await Promise.all([
     fetchValidated(controlPath + '/state', validateControlState, own.signal,
      headers => { nextPolicy = controlPolicy(headers.get('BMS-Control-Policy')); }),
     fetchValidated(controlPath + '/batches' + (batchId ? '?batch_id=' + batchId : ''), validateControlBatchResponse, own.signal),
    ]);
    if (own.signal.aborted) return;
    if (!catalogLoaded) {
     setCatalog(await fetchValidated(controlPath + '/catalog', validateControlCatalog, own.signal));
     catalogLoaded = true;
    }
    const ids = new Set([current.active_request_id, current.recovery_request_id, requestId, batchResponse.batch?.request_id ?? null]);
    ids.delete(null);
    const results = await Promise.all([...ids].flatMap(id => {
     if (id === null) return [];
     const sentAt = performance.now();
     return [fetchValidated(controlPath + '/requests/' + id, validateControlRequest, own.signal, (headers, request) => {
      const until = headers.get('BMS-Control-Recovery-Until');
      if (validateControlTime(until)) {
       const remaining = Date.parse(until) - Date.parse(request.server_time);
       if (remaining > 0 && remaining <= 20000) deadlines.set(id, sentAt + remaining);
      }
     }).then(request => {
      if (request.request.request_id !== id) throw new ApiFailure('incompatible_response');
      return request;
     }).catch((failure: unknown) => {
      if (failure instanceof ApiFailure && failure.code === 'not_found') return null;
      throw failure;
     })];
    }));
    if (!own.signal.aborted) {
     setState(current);
     setBatch(batchResponse.batch);
     setPolicy(nextPolicy);
     setWindows(deadlines);
     setRequests(results.filter(request => request !== null));
     setError(null);
    }
   } catch (failure: unknown) {
    if (!own.signal.aborted) setError(failure instanceof ApiFailure ? failure.code : 'network_error');
   } finally {
    if (active === own) {
     active = null;
     if (!document.hidden && document.visibilityState === 'visible') timer = setTimeout(poll, 2000);
    }
   }
  }
  function visibility() { clear(); void poll(); }
  document.addEventListener('visibilitychange', visibility);
  void poll();
  return () => { document.removeEventListener('visibilitychange', visibility); clear(); };
 }, [requestId, batchId, refresh]);
 return { catalog, state, policy, windows, requests, error, batch, acceptBatch: setBatch, reconcile: () => setRefresh(value => value + 1) };
}
