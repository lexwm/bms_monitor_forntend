import { useEffect, useRef, useState, type FormEvent } from 'react';
import { configurationRequestId, fetchValidated } from '../api/client';
import {
 cancelControlBatch, canonicalUuid, ControlFailure, controlPath, decisionRequestId, matchesBatch, observedDecision, pendingBatch, pendingDecision, previouslyViewed,
 rememberBatch, rememberRequest, saveDecision, sendControlBatch, sendControlDecision, type ControlDecision,
} from '../api/control';
import {
 validateControlReports, type ConfigurationSnapshot, type ControlBatch, type ControlBatchInput, type ControlIntent, type ControlReports, type ControlRequest, type LatestResponse,
} from '../api/validation';
import { time } from '../format';
import { useControl } from './useControl';
import { controlFieldLabels } from './controlLabels';
import { SettingsEditor } from './SettingsEditor';
import { capacityRow, settingsRows, type SettingsChange } from './controlSettings';

const statuses: Record<ControlRequest['status'], string> = {
 queued: 'У черзі', claimed: 'Видано збирачу даних', dispatching: 'Розпочато надсилання',
 awaiting_result: 'Очікуємо відповідь батареї', review_required: 'Потрібна ручна звірка', finished: 'Завершено', expired: 'Строк дії минув',
};
const outcomes = {
 saved: 'Запис підтверджено читанням', unchanged: 'Значення вже було встановлено', not_written: 'Значення не записано',
 rejected: 'Батарея відхилила запис', unknown: 'Результат запису невідомий', acknowledged: 'Журнал підтверджено',
};
const reasons: Readonly<Record<string, string>> = {
 dispatch_disabled: 'Видачу нових заявок вимкнено на сервері.',
 profile_unverified: 'Профіль цієї батареї ще не підтверджено для запису.',
 source_not_ready: 'Потрібні свіжі показання батареї та підтвердження готовності до запису.',
 source_blocked: 'Батарея блокує наступний запис.',
 unknown_pending_operation: 'Ідентифікатор у журналі відсутній серед відомих заявок. Потрібна діагностика.',
 journal_pending: 'У журналі батареї залишилась попередня операція.',
 journal_unavailable: 'Журнал батареї недоступний.',
 boot_changed: 'Батарея перезапустилася. Потрібна звірка попередньої операції.',
 boot_counter_unknown: 'Збирач даних не знає номера наступної команди для поточного запуску плати. Зверніться до адміністратора збирача.',
 counter_exhausted: 'Лічильник команд досяг граничного значення. Зверніться до адміністратора збирача.',
 collector_delivery_unconfirmed: 'Збирач отримав заявку, але не підтвердив, чи надіслав її.',
 conflicting_evidence: 'Звіти суперечать один одному.',
 preflight_unverified: 'Початкове значення або умови запису не підтверджено.',
 evidence_incomplete: 'Для підтвердження бракує показань від батареї.',
 expired_before_dispatch: 'Час для початку запису минув.',
 old_value_mismatch: 'Значення на батареї вже змінилося.',
 busy: 'Батарея зайнята.',
 ble_unavailable: 'Немає зв’язку з батареєю.',
 write_outcome_unknown: 'Батарея не підтвердила підсумок запису.',
 response_timeout: 'Від батареї вчасно не надійшла відповідь.',
 journal_clear_failed: 'Батарея не підтвердила очищення журналу.',
 wrong_boot: 'Заявка належить до попереднього сеансу батареї.',
};
const errors: Readonly<Record<string, string>> = {
 authentication_required: 'Сервер не прийняв майстер-пароль.',
 too_many_attempts: 'Забагато спроб. Зачекайте хвилину перед повторним введенням.',
 origin_forbidden: 'З цієї адреси змінювати батарею заборонено.',
 target_not_allowed: 'Сервер не дозволяє це значення або параметр.',
 active_request: 'Попередня заявка ще не завершена.',
 device_blocked: 'Сервер перевірив поточний стан і заблокував дію.',
 expected_mismatch: 'Поточне значення відрізняється від підтвердженого. Звірте налаштування й повторіть редагування.',
 batch_conflict: 'Сервер уже зберіг інші зміни під цим ідентифікатором.',
 snapshot_unavailable: 'Немає читання, яке підтверджує вихідне значення.',
 rejected: 'Батарея відхилила запис.',
 unknown: 'Результат запису не підтверджено.',
 not_written: 'Батарея не записала значення.',
 recovery_window_unavailable: 'Докази звірки застаріли або неповні. Дочекайтеся нового звіту збирача.',
 state_conflict: 'Поки ви переглядали звіти, стан змінився. Звірте нові дані.',
 invalid_expiry: 'Час цієї заявки минув. Спочатку звірте стан.',
 request_conflict: 'Сервер уже зберіг іншу заявку під цим ідентифікатором.',
 resolution_conflict: 'Сервер уже зберіг іншу звірку під цим ідентифікатором.',
};
function reasonText(reason: string): string {
 const message = reasons[reason] ?? errors[reason];
 if (typeof message === 'string') return message;
 return /^[a-z][a-z0-9_]{0,127}$/.test(reason) ? 'Код причини: ' + reason : 'Сервер не надав коду причини.';
}

// These rejections come after the server has checked the saved batch identity.
const refusedBatch = new Set(['batch_conflict', 'catalog_mismatch', 'device_blocked', 'expected_mismatch',
 'target_not_allowed', 'capacity_not_first', 'invalid_value']);

type Draft = { kind: 'ack'; id: string; boot: string }
 | { kind: 'review'; request: ControlRequest }
 | { kind: 'repeat'; decision: ControlDecision };

const valueFormat = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 2 });
const capacityText = (mah: number) => valueFormat.format(mah / 1000);
export function ControlPage({ latest, snapshot }: { latest: LatestResponse | null; snapshot: ConfigurationSnapshot | null }) {
 const [pending, setPending] = useState(pendingDecision);
 const [selected, setSelected] = useState(() => pending ? decisionRequestId(pending) : previouslyViewed());
 const [lookup, setLookup] = useState('');
 const [draft, setDraft] = useState<Draft | null>(null);
 const [busy, setBusy] = useState(false);
 const sending = useRef(false);
 const [writingError, setWritingError] = useState<string | null>(null);
 const [submittedBatch, setSubmittedBatch] = useState<ControlBatch | null>(null);
 const [unconfirmedBatch, setUnconfirmedBatch] = useState(pendingBatch);
 const [batchError, setBatchError] = useState<string | null>(null);
 const model = useControl(selected, unconfirmedBatch?.batch_id ?? null);
 const source = model.state?.latest_source;
 const batch = submittedBatch && submittedBatch.batch_id !== model.batch?.batch_id ? submittedBatch : model.batch;
 const batchRequest = model.requests.find(item => item.request.request_id === batch?.request_id);
 const confirmedBatch = unconfirmedBatch && model.batch && matchesBatch(unconfirmedBatch, model.batch);
 useEffect(() => {
  if (confirmedBatch) {
   rememberBatch(null);
   setUnconfirmedBatch(null);
   setBatchError(null);
  }
  if (submittedBatch && model.batch?.batch_id === submittedBatch.batch_id) setSubmittedBatch(null);
 }, [confirmedBatch, model.batch?.batch_id, submittedBatch]);
 const capacityEnabled = model.policy?.capacity_enabled === true;
 const [, tick] = useState(0);
 const hasRecoveryWindow = model.windows.size > 0;
 useEffect(() => {
  if (!hasRecoveryWindow) return;
  const timer = setInterval(() => { if (!document.hidden) tick(value => value + 1); }, 1000);
  return () => clearInterval(timer);
 }, [hasRecoveryWindow]);
 const secondsFor = (id: string) => Math.max(0, Math.ceil(((model.windows.get(id) ?? 0) - performance.now()) / 1000));
 const request = model.requests.find(item => item.request.request_id === selected);
 const confirmedPending = pending !== null && model.requests.some(item => observedDecision(pending, item));
 const unsettled = pending !== null && !confirmedPending;
 const parent = model.requests.find(item => item.request.request_id === source?.capabilities.jbd_write_pending_operation_id
  && item.status === 'review_required' && item.request.command.action === 'set');
 const sameBoot = source && latest?.boot_id === source.boot_id;
 const remaining = sameBoot && source.sequence === latest.sequence
  && latest.battery?.reported_capacity_ah === 200 && latest.battery.remaining_ah !== null
  ? Math.round(latest.battery.remaining_ah * 1000) : null;
 const recoverySeconds = draft?.kind === 'ack' ? secondsFor(draft.id)
  : draft?.kind === 'review' ? secondsFor(draft.request.request.request_id) : null;
 const activeReview = model.requests.find(item => item.status === 'review_required'
  && (item.request.request_id === model.state?.active_request_id || item.request.request_id === model.state?.recovery_request_id));
 const canReview = (item: ControlRequest) => !unsettled && !busy && item.status === 'review_required' && item.last_report_no > 0
  && item.request.command.action === 'set' && secondsFor(item.request.request_id) > 0 && model.state?.recovery_request_id === null
  && source?.capabilities.jbd_write_pending_operation_id === null && !model.error;
 const gate = activeReview ? 'review_required' : model.state?.gate;
 const canSet = Boolean(model.state && source && !model.error && gate === 'clear' && model.state.block_reasons.length === 0
  && !unsettled && !busy && !unconfirmedBatch && batch?.state !== 'active');
 function select(id: string) { setSelected(id); setLookup(''); rememberRequest(id); }
 function begin(next: Draft) { setWritingError(null); setDraft(next); }
 function record(decision: ControlDecision | null) {
  setPending(decision);
  saveDecision(decision);
 }
 async function saveBatch(changes: SettingsChange[], password: string, retry: boolean): Promise<boolean> {
  if (sending.current || !password.trim() || (!retry && (!canSet || !source || changes.length === 0))) return false;
  const input: ControlBatchInput | null = retry ? unconfirmedBatch : source ? {
   batch_id: configurationRequestId(), catalog_id: 'jbd-0.3.1-fields-v1', boot_id: source.boot_id, changes: changes.map(item => item.change),
  } : null;
  if (!input) return false;
  sending.current = true;
  setBusy(true);
  setBatchError(null);
  rememberBatch(input);
  try {
   const saved = await sendControlBatch(input, password);
   setSubmittedBatch(saved);
   setUnconfirmedBatch(null);
   rememberBatch(null);
   return true;
  } catch (failure) {
   const uncertain = !(failure instanceof ControlFailure) || failure.uncertain;
   const refusedRetry = retry && failure instanceof ControlFailure && !uncertain && refusedBatch.has(failure.code);
   if (uncertain || (retry && !refusedRetry)) setUnconfirmedBatch(input);
   else {
    setUnconfirmedBatch(null);
    rememberBatch(null);
   }
   setBatchError(failure instanceof ControlFailure ? errors[failure.code] ?? 'Сервер відхилив збереження.'
    : 'Зв’язок перервався. Звірте хід збереження.');
   return uncertain || refusedRetry;
  } finally {
   sending.current = false;
   setBusy(false);
   model.reconcile();
  }
 }
 async function cancelBatch(id: string, password: string) {
  if (sending.current || !password.trim() || batch?.batch_id !== id || batch.state !== 'active') return false;
  sending.current = true;
  setBusy(true);
  setBatchError(null);
  try {
   const result = await cancelControlBatch(id, password);
   model.acceptBatch(result);
   setSubmittedBatch(null);
   return true;
  } catch (failure) {
   setBatchError(failure instanceof ControlFailure ? errors[failure.code] ?? 'Сервер не підтвердив скасування.'
    : 'Зв’язок перервався. Звірте хід збереження.');
   return false;
  } finally {
   sending.current = false;
   setBusy(false);
   model.reconcile();
  }
 }
 async function submit(password: string, note: string, reportNumbers: string) {
  if (!draft || sending.current || !password.trim()) return;
  if ((draft.kind === 'ack' && (model.error || secondsFor(draft.id) === 0))
   || (draft.kind === 'review' && (model.error || secondsFor(draft.request.request.request_id) === 0))) {
   setWritingError(errors.recovery_window_unavailable ?? '');
   return;
  }
  let decision: ControlDecision;
  if (draft.kind === 'repeat') {
   decision = draft.decision;
  } else if (draft.kind === 'review') {
   const id = draft.request.request.request_id;
   const references = [...new Set(reportNumbers.split(/[\s,]+/).filter(Boolean).map(token => /^\d+$/.test(token) ? Number(token) : Number.NaN))];
   if (!model.state || !note.trim() || references.length === 0 || references.length > 64
    || references.some(number => !Number.isSafeInteger(number) || number < 1 || number > draft.request.last_report_no)) {
    setWritingError('Вкажіть наявні номери звітів і заповніть примітку.');
    return;
   }
   decision = { requestId: id, resolution: {
    schema: 1, resolution_id: configurationRequestId(), expected_revision: draft.request.revision,
    decision: 'close_after_review', report_numbers: references, note: note.trim(),
   } };
  } else {
   if (!source || source.boot_id !== draft.boot || !model.state || model.error || parent?.request.request_id !== draft.id) {
    setWritingError('Умови змінилися. Закрийте вікно та звірте поточний стан.');
    return;
   }
   const command: ControlIntent['command'] = { action: 'acknowledge', pending_operation_id: draft.id };
   decision = { intent: { schema: 1, request_id: configurationRequestId(), device_id: model.state.device_id, boot_id: source.boot_id,
    catalog_id: 'jbd-0.3.1-fields-v1', expires_at: new Date(Date.parse(model.state.server_time) + 90000).toISOString(), command } };
  }
  const alreadyUncertain = draft.kind === 'repeat';
  sending.current = true;
  setBusy(true);
  setWritingError(null);
  record(decision);
  select(decisionRequestId(decision));
  try {
   await sendControlDecision(decision, password);
   record(null);
   setDraft(null);
  } catch (failure: unknown) {
   const uncertain = !(failure instanceof ControlFailure) || failure.uncertain;
   const definitelyNotStored = failure instanceof ControlFailure
    && (failure.code === 'invalid_expiry' || failure.code === 'state_conflict');
   if (uncertain || (alreadyUncertain && !definitelyNotStored)) {
    setDraft({ kind: 'repeat', decision });
    setWritingError(failure instanceof ControlFailure ? errors[failure.code] ?? 'Результат запиту не підтверджено.' : 'Зв’язок перервався. Звірте стан заявки.');
   } else {
    record(null);
    if (alreadyUncertain) setDraft(null);
    setWritingError(draft.kind === 'ack' && failure.code === 'device_blocked' ? errors.recovery_window_unavailable ?? ''
     : errors[failure.code] ?? 'Сервер відхилив дію.');
   }
  } finally {
   sending.current = false;
   setBusy(false);
   model.reconcile();
  }
 }

 return <div className="control-page">
  <SettingsEditor rows={[capacityRow(remaining, capacityEnabled), ...settingsRows(model.catalog, snapshot, model.policy)]}
   capturedAt={snapshot?.capture_finished_at ?? null} canSave={canSet} busy={busy} pending={confirmedBatch ? null : unconfirmedBatch}
   capacitySyncing={!!sameBoot && source.sequence !== latest.sequence}
   batch={batch} error={batchError} reasonText={reason => batchRequest?.delivery === 'not_sent' && batchRequest.status === 'finished'
    ? 'Команду не надіслано. ' + reasonText(reason) : reasonText(reason)}
   onSave={saveBatch} onCancelBatch={cancelBatch}/>
  {writingError && !draft && <p role="alert" className="control-warning">{writingError}</p>}
  {(activeReview || !!model.state?.block_reasons.length || model.error) && <section className="control-notice">
    {!!model.state?.block_reasons.length && <ul className="configuration-issues">{model.state.block_reasons.map(reason => <li key={reason}>{reasons[reason] ?? 'Стан батареї поки не дозволяє збереження.'}</li>)}</ul>}
    {model.error && <p role="alert">Поточний стан недоступний. Оновимо його, коли з’явиться зв’язок.</p>}
    {activeReview && canReview(activeReview) && <button type="button" className="refresh-button"
     onClick={() => begin({ kind: 'review', request: activeReview })}>Зберегти ручну звірку</button>}
    {parent && source && !unsettled && !busy && !model.error && model.state?.recovery_request_id === null
     && !model.state.block_reasons.includes('dispatch_disabled') && <button type="button" className="refresh-button"
      disabled={secondsFor(parent.request.request_id) === 0}
      onClick={() => begin({ kind: 'ack', id: parent.request.request_id, boot: source.boot_id })}>Підтвердити журнал</button>}
  </section>}
  <details className="panel control-card control-details">
   <summary>Подробиці запису</summary>
    {unsettled && <div className="control-pending"><strong>Результат запиту не підтверджено</strong>
     <p>Звірте стан. Повтор того самого рішення збереже ідентифікатор заявки.</p>
     <div className="control-actions"><button className="refresh-button" type="button" onClick={model.reconcile}>Звірити стан</button>
      <button type="button" className="refresh-button" disabled={busy} onClick={() => begin({ kind: 'repeat', decision: pending })}>Повторити те саме рішення</button></div></div>}
    <form className="control-lookup" onSubmit={event => { event.preventDefault(); if (canonicalUuid(lookup.trim())) select(lookup.trim()); }}>
     <label htmlFor="control-lookup">Знайти заявку за ідентифікатором</label>
     <div><input id="control-lookup" value={lookup} onChange={event => setLookup(event.target.value)} maxLength={36} spellCheck={false}/>
      <button type="submit" className="refresh-button" disabled={!canonicalUuid(lookup.trim())}>Знайти</button></div>
    </form>
    {!model.requests.length && <p className="configuration-meta">{selected && model.state && !model.error ? 'Заявку поки не знайдено.' : 'Активних заявок немає.'}</p>}
    {model.requests.map(item => <RequestCard key={item.request.request_id} item={item} selected={request === item}
     recoveryHint={item.status === 'review_required' && item.request.command.action === 'set'
      ? recoveryHint(secondsFor(item.request.request_id), parent === item) : null}
     onSelect={() => select(item.request.request_id)}
     onReview={item !== activeReview && canReview(item) ? () => begin({ kind: 'review', request: item }) : undefined}/>)}
  </details>
  {draft && <Confirm key={draft.kind} draft={draft} busy={busy} error={writingError} confirmed={confirmedPending}
   recoverySeconds={recoverySeconds} onClose={() => { if (confirmedPending) record(null); setDraft(null); }} onSubmit={submit}/>}
 </div>;
}

function recoveryHint(seconds: number, ack: boolean): string {
 if (seconds > 0) return `Дані для підтвердження актуальні ще ${seconds} с.`;
 return ack ? 'Для підтвердження журналу потрібен звіт звірки та свіже читання батареї (до 20 с).'
  : 'Для закриття звірки потрібні звіт збирача, підтверджений вихід із налаштування та два показання після читання. Останнє читання й показання мають бути не старші 20 с.';
}

function RequestCard({ item, selected, onSelect, onReview, recoveryHint }: {
 item: ControlRequest; selected: boolean; onSelect: () => void; onReview: (() => void) | undefined; recoveryHint: string | null;
}) {
 const id = item.request.request_id;
 const [page, setPage] = useState<{ data: ControlReports; raw: string } | null>(null);
 const [failed, setFailed] = useState(false);
 const controller = useRef<AbortController | null>(null);
 useEffect(() => () => controller.current?.abort(), []);
 async function readReports(after: number) {
  controller.current?.abort();
  const current = new AbortController();
  controller.current = current;
  try {
   let raw = '';
   const data = await fetchValidated(`${controlPath}/requests/${id}/reports?after=${after}`, validateControlReports,
    current.signal, undefined, body => { raw = body; });
   if (data.items.some(report => report.request_id !== id)) throw new Error('Unexpected request identity');
   if (!current.signal.aborted) { setPage({ data, raw }); setFailed(false); }
  } catch { if (!current.signal.aborted) setFailed(true); }
 }
 const title = item.request.command.action === 'acknowledge' ? 'Підтвердження журналу'
  : item.request.command.target === 'remaining_capacity' ? 'Залишок ємності'
   : controlFieldLabels[item.request.command.target.replace('setting/', '')] ?? 'Налаштування батареї';
 return <article className="control-request" data-testid="control-request">
  <h3>{title}</h3>
  <p><strong>{statuses[item.status]}</strong>{item.outcome && <> · {outcomes[item.outcome]}</>}
   {item.delivery === 'rejected' && ' · Команду відхилено до виконання'}{item.status === 'finished' && item.delivery === 'not_sent' && ' · Команду не надсилали'}</p>
  {item.reason && <p className="configuration-meta">{reasonText(item.reason)}</p>}
  {recoveryHint && <p className="configuration-meta">{recoveryHint}</p>}
  {item.review_resolution && <p className="configuration-meta">Звірку збережено · {time(item.review_resolution.resolved_at)}</p>}
  <p className="configuration-meta"><code>{id}</code></p>
  <div className="control-actions">
   {!selected && <button type="button" className="refresh-button" onClick={onSelect}>Стежити за заявкою</button>}
   {item.last_report_no > 0 && <button type="button" className="refresh-button" onClick={() => { void readReports(0); }}>Звіти · {item.last_report_no}</button>}
   {onReview && <button type="button" className="refresh-button" onClick={onReview}>Зберегти ручну звірку</button>}
  </div>
  {failed && <p role="alert">Не вдалося прочитати звіти.</p>}
  {page && <div className="control-report-list">
   <ol>{page.data.items.map(report => <li key={report.report_no}>
    Звіт №{report.report_no} · {time(report.recorded_at)}{report.outcome ? ' · ' + outcomes[report.outcome] : ''}
   </li>)}</ol>
   {page.data.items.length > 0 && <details><summary>Вихідні дані звітів</summary><pre>{page.raw}</pre></details>}
  </div>}
  {page?.data.next_after != null && <button type="button" className="refresh-button" onClick={() => { if (page.data.next_after !== null) void readReports(page.data.next_after); }}>Наступні звіти</button>}
 </article>;
}

function Confirm({ draft, busy, error, confirmed, recoverySeconds, onClose, onSubmit }: {
 draft: Draft; busy: boolean; error: string | null; confirmed: boolean; onClose: () => void; recoverySeconds: number | null;
 onSubmit: (password: string, note: string, reports: string) => Promise<void>;
}) {
 const dialog = useRef<HTMLDialogElement>(null);
 const passwordField = useRef<HTMLInputElement>(null);
 const [note, setNote] = useState('');
 const [reports, setReports] = useState('');
 const [passwordEntered, setPasswordEntered] = useState(false);
 useEffect(() => {
  const current = dialog.current;
  current?.showModal();
  return () => { current?.close(); };
 }, []);
 const label = draft.kind === 'ack' ? 'Підтвердження журналу'
  : draft.kind === 'review' ? 'Ручна звірка' : 'Повтор того самого рішення';
 const warning = draft.kind === 'ack' ? 'Підтверджуйте лише після звірки. Батарея отримає команду підтвердження журналу.'
  : draft.kind === 'review' ? 'Звірка закриває перевірку на сервері. Історичний результат запису залишиться таким, як його підтвердила батарея.'
   : 'Сервер отримає те саме рішення з тим самим ідентифікатором.';
 function submit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  if (busy || confirmed || !passwordEntered || recoverySeconds === 0) return;
  const form = event.currentTarget;
  const password = new FormData(form).get('master_password');
  if (passwordField.current) passwordField.current.value = '';
  setPasswordEntered(false);
  if (typeof password === 'string' && password.trim()) void onSubmit(password, note, reports);
 }
 return <dialog className="panel control-dialog" ref={dialog} aria-labelledby="control-confirm-title" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
  <form onSubmit={submit}>
   <h2 id="control-confirm-title">Підтвердження дії</h2>
   <p><strong>{label}</strong></p>
   {draft.kind === 'ack' && <dl className="configuration-fields"><div><dt>Поточний стан</dt><dd>Є операція в журналі</dd></div>
    <div><dt>Підтверджувана дія</dt><dd>Запит на підтвердження журналу</dd></div></dl>}
   {draft.kind === 'review' && <dl className="configuration-fields"><div><dt>Поточний стан</dt><dd>Потрібна ручна звірка</dd></div>
    <div><dt>Підтверджувана дія</dt><dd>Закрити перевірку на сервері</dd></div></dl>}
   {draft.kind === 'repeat' && 'intent' in draft.decision && draft.decision.intent.command.action === 'set'
    && <PreviousValues command={draft.decision.intent.command}/>}
   <p className="control-warning">{warning}</p>
   {recoverySeconds !== null && <p className="control-warning">{recoveryHint(recoverySeconds, draft.kind === 'ack')}</p>}
   {draft.kind === 'ack' && <p><code>{draft.id}</code></p>}
   {draft.kind === 'repeat' && <p><code>{decisionRequestId(draft.decision)}</code></p>}
   {draft.kind === 'review' && <><label>Номери перевірених звітів<input required value={reports} onChange={event => setReports(event.target.value)}
    placeholder="1, 2, 3" maxLength={256}/></label><label>Що підтверджено під час звірки<textarea required value={note}
     onChange={event => setNote(event.target.value)} maxLength={1000}/></label></>}
   <label>Майстер-пароль<input ref={passwordField} name="master_password" type="password" required autoComplete="off" maxLength={512} disabled={busy || confirmed} onChange={event => setPasswordEntered(event.target.value.trim().length > 0)}/></label>
   {error && <p role="alert" className="control-warning">{error}</p>}
   {confirmed && <p role="status">Сервер підтвердив збереження цього рішення.</p>}
   <div className="control-actions"><button type="button" className="refresh-button" disabled={busy} onClick={onClose}>{confirmed ? 'Закрити' : 'Скасувати'}</button>
    <button type="submit" className="refresh-button control-primary" disabled={busy || confirmed || !passwordEntered || recoverySeconds === 0}>{busy ? 'Надсилаємо…' : 'Підтвердити'}</button></div>
  </form>
 </dialog>;
}


function PreviousValues({ command }: { command: Extract<ControlIntent['command'], { action: 'set' }> }) {
 const capacity = command.encoding === 'mah';
 const unit = capacity ? 'А·год' : command.target === 'setting/led_timeout' ? 'с' : '';
 const display = (value: string | number) => typeof value === 'number' ? capacityText(value) : unit === 'с' ? String(parseInt(value, 16)) : value;
 return <dl className="configuration-fields">
  <div><dt>Поточне значення в заявці</dt><dd>{display(command.expected)} {unit}</dd></div>
  <div><dt>Нове значення в заявці</dt><dd>{display(command.value)} {unit}</dd></div>
 </dl>;
}
