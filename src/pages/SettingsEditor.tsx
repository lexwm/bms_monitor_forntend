import { useEffect, useRef, useState, type FormEvent } from 'react';
import { valueText } from '../configurationLayout';
import { time } from '../format';
import type { ControlBatch, ControlBatchInput } from '../api/validation';
import { capacityHint, changedSettings, type SettingRow, type SettingsChange } from './controlSettings';

type Props = {
 rows: SettingRow[];
 capturedAt: string | null;
 canSave: boolean;
 capacitySyncing: boolean;
 busy: boolean;
 pending: ControlBatchInput | null;
 batch: ControlBatch | null;
 error: string | null;
 reasonText(reason: string): string;
 onCancelBatch(id: string, password: string): Promise<boolean>;
 onSave(changes: SettingsChange[], password: string, retry: boolean): Promise<boolean>;
};

type Confirmation = { kind: 'new' | 'retry' } | { kind: 'cancel'; id: string };

export function SettingsEditor({ rows, capturedAt, canSave, capacitySyncing, busy, pending, batch, error, reasonText, onSave, onCancelBatch }: Props) {
 const [original, setOriginal] = useState<SettingRow[] | null>(null);
 const [edits, setEdits] = useState(new Map<string, string>());
 const [group, setGroup] = useState('');
 const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
 const [focusTarget, setFocusTarget] = useState<string | null>(null);
 const tabsStart = useRef<HTMLDivElement>(null);
 useEffect(() => {
  if (!focusTarget) return;
  const input = document.getElementById(focusTarget);
  input?.focus({ preventScroll: true });
  input?.scrollIntoView({ block: 'center' });
  setFocusTarget(null);
 }, [focusTarget]);
 const current = original ?? rows;
 const groups = [...new Set(current.map(row => row.group).filter(Boolean))];
 const selected = groups.includes(group) ? group : groups[0];
 const { changes, invalid } = changedSettings(current, edits);
 const firstInvalid = invalid[0];
 const invalidGroups = new Set(invalid.map(row => row.group));
 const visibleRows = current.filter(row => row.group && row.group === selected);
 const labels = new Map(rows.map(row => [row.target, row.label]));
 const live = new Map(rows.map(row => [row.target, row]));
 const outdated = changes.filter(item => {
  const row = live.get(item.change.target);
  const parsed = row?.parse(edits.get(item.change.target) ?? '');
  return row?.before !== item.before || parsed?.change.expected !== item.change.expected
   || parsed.change.value !== item.change.value || parsed.after !== item.after;
 });
 const list: SettingsChange[] = confirmation?.kind === 'retry' && pending ? pending.changes.map(change => ({
  change, label: labels.get(change.target) ?? 'Налаштування батареї',
  before: live.get(change.target)?.describe(change.expected) ?? String(change.expected),
  after: live.get(change.target)?.describe(change.value) ?? String(change.value),
 })) : changes;
 function cancel() { setOriginal(null); setEdits(new Map()); }
 function selectGroup(name: string) {
  setGroup(name);
  const anchor = tabsStart.current;
  if (anchor && anchor.getBoundingClientRect().top < 0) anchor.scrollIntoView({ block: 'start' });
 }
 function goToError(row: SettingRow) {
  if (row.group) setGroup(row.group);
  setFocusTarget(row.target);
 }
 function rowView(row: SettingRow) {
  const input = edits.get(row.target);
  const result = input === undefined || input === row.initial ? null : row.parse(input);
  const changed = result !== null && result.change.expected !== result.change.value;
  const wrong = input !== undefined && input !== row.initial && result === null;
  return <div key={row.target} className={changed ? 'setting-changed' : undefined}>
   <dt><label htmlFor={original && row.available ? row.target : undefined}>{row.label}</label><small id={row.target + '-limit'}>{row.limit}</small></dt>
   <dd>{original && row.available ? <>
    <input id={row.target} type="text" inputMode={row.inputMode} value={input ?? row.initial} maxLength={row.maxLength} aria-describedby={row.target + '-limit'}
     aria-invalid={wrong || undefined} autoComplete="off" spellCheck={false} disabled={busy}
     onChange={event => setEdits(new Map(edits).set(row.target, event.target.value))}/>
    {row.target === 'remaining_capacity' && <small>Зараз {live.get(row.target)?.before}</small>}
    {changed && <span className="control-change-summary">{row.before} → {result.after}</span>}
    {wrong && <small className="control-warning">Перевірте формат і межі.</small>}
   </> : row.before}</dd>
  </div>;
 }

 return <section className="panel control-card" aria-label="Поточні налаштування">
  <div className="control-card-heading">
   <div><h2>Поточні налаштування</h2><p className="configuration-meta">{capturedAt ? `Знімок від ${time(capturedAt)}` : 'Знімка налаштувань ще немає.'}</p></div>
   {!original && <button type="button" className="refresh-button" disabled={!canSave || !rows.some(row => row.available)}
    onClick={() => setOriginal(rows)}>Редагувати</button>}
  </div>
  {error && !confirmation && <p className="control-warning" role="alert">{error}</p>}
  {batch && <section className="control-batch" aria-label="Хід збереження" data-testid="control-batch">
   <strong role="status">{batch.saved} з {batch.changes.length} збережено</strong>
   {batch.state === 'stopped' && <p>{batchStopText(batch, reasonText)}</p>}
   {batch.state === 'active' && <div className="control-actions">
    <p>Зміни виконуються послідовно.</p>
    <button type="button" className="refresh-button" disabled={busy} onClick={() => setConfirmation({ kind: 'cancel', id: batch.batch_id })}>Скасувати решту</button>
   </div>}
   <ol>{batch.changes.map((change, index) => <li key={change.target}>
    <span>{labels.get(change.target) ?? 'Налаштування батареї'}</span>
    <small>{index < batch.saved ? 'Збережено' : index === batch.saved && batch.state === 'active'
     ? batch.request_id ? 'Виконується' : 'Очікує готовності батареї'
     : batch.state === 'stopped' ? stoppedStep(batch, index) : 'У черзі'}</small>
   </li>)}</ol>
  </section>}
  {pending && <div className="control-pending">
   <p>Сервер ще не підтвердив збереження. Перевіряємо стан за тим самим ідентифікатором.</p>
   <button type="button" className="refresh-button" disabled={busy} onClick={() => setConfirmation({ kind: 'retry' })}>Повторити те саме збереження</button>
  </div>}
  <dl className="configuration-fields control-values control-capacity">{current.filter(row => !row.group).map(rowView)}</dl>
  <div ref={tabsStart}/>
  {groups.length > 0 && <div className="configuration-tabs control-group-tabs" role="group" aria-label="Групи налаштувань">{groups.map(name => <button type="button" key={name}
   aria-pressed={name === selected} onClick={() => selectGroup(name)}>{name}{invalidGroups.has(name) && <small> · Є помилка</small>}</button>)}</div>}
  {visibleRows.some(row => row.raw) && <p className="configuration-meta">Для окремих параметрів показано шістнадцятковий запис. Використовуйте цифри 0–9 і літери A–F у зазначеній довжині.</p>}
  <dl className="configuration-fields control-values">{visibleRows.map(rowView)}</dl>
  {original && <div className="control-editor-actions">
   {firstInvalid && <p id="control-save-error" className="control-warning">
    Виправте значення {firstInvalid.group ? `у групі «${firstInvalid.group}»` : 'залишку ємності'}.{' '}
    <button type="button" className="refresh-button" onClick={() => goToError(firstInvalid)}>Перейти до поля</button>
   </p>}
   <div className="control-actions">
    <strong role="status">Змінено: {changes.length}</strong>
    <button type="button" className="refresh-button" disabled={busy} onClick={cancel}>Скасувати</button>
    <button type="button" className="refresh-button" disabled={!canSave || busy || invalid.length > 0 || changes.length === 0}
     aria-describedby={firstInvalid ? 'control-save-error' : undefined} onClick={() => setConfirmation({ kind: 'new' })}>Зберегти</button>
   </div>
  </div>}
  {confirmation && <BatchConfirmation key={confirmation.kind} changes={list} busy={busy} error={error}
   cancelling={confirmation.kind === 'cancel'}
   syncing={confirmation.kind === 'new' && canSave && capacitySyncing && outdated.length === 1 && outdated[0]?.change.target === 'remaining_capacity'}
   valid={confirmation.kind === 'cancel' ? batch?.batch_id === confirmation.id && batch.state === 'active'
    : confirmation.kind === 'retry' ? pending !== null : canSave && outdated.length === 0}
   close={() => setConfirmation(null)} submit={async password => {
    if (confirmation.kind === 'cancel') {
     if (await onCancelBatch(confirmation.id, password)) setConfirmation(null);
    } else if (await onSave(list, password, confirmation.kind === 'retry')) {
     cancel();
     setConfirmation(null);
    }
   }}/>}
 </section>;
}

function batchStopText(batch: ControlBatch, reasonText: (reason: string) => string): string {
 if (batch.reason === 'batch_expired') return 'Час збереження минув. Підтвердьте решту змін заново.';
 if (batch.reason === 'batch_cancelled') return batch.in_flight
  ? 'Решту змін скасовано. Уже виданий крок завершується за звичайними правилами.' : 'Решту змін скасовано.';
 if (batch.reason === 'capacity_changed') {
  const expected = batch.changes.find(item => item.target === 'remaining_capacity')?.expected;
  const actual = batch.actual_capacity_mah;
  return typeof expected === 'number' && typeof actual === 'number'
   ? `Залишок змінився з ${valueText(expected / 1000, 'Ah')} на ${valueText(actual / 1000, 'Ah')}. Підтвердьте заново.`
   : 'Залишок ємності змінився. Підтвердьте заново.';
 }
 return 'Збереження зупинено.' + (batch.reason ? ' ' + reasonText(batch.reason) : '');
}

function stoppedStep(batch: ControlBatch, index: number): string {
 if (batch.reason === 'batch_expired') return 'Не виконано · минув термін';
 if (batch.reason === 'batch_cancelled') {
  if (index === batch.saved && batch.request_id) {
   return batch.in_flight ? 'Видано · очікуємо результат' : 'Результат виданого кроку — у подробицях';
  }
  return 'Не виконано · скасовано';
 }
 return index === batch.saved ? 'Зупинено' : 'Не виконано';
}

function BatchConfirmation({ changes, busy, error, valid, cancelling, syncing, close, submit }: {
 changes: SettingsChange[]; busy: boolean; error: string | null; valid: boolean; cancelling: boolean; syncing: boolean; close(): void; submit(password: string): Promise<void>;
}) {
 const dialog = useRef<HTMLDialogElement>(null);
 const password = useRef<HTMLInputElement>(null);
 const [entered, setEntered] = useState(false);
 useEffect(() => {
  const element = dialog.current;
  element?.showModal();
  return () => element?.close();
 }, []);
 function confirm(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const value = password.current?.value;
  if (!valid || busy || !password.current || !value?.trim()) return;
  password.current.value = '';
  setEntered(false);
  void submit(value);
 }
 const alert = error && <p role="alert" className="control-warning">{error}</p>;
 return <dialog className="panel control-dialog" aria-labelledby="settings-confirm-title" ref={dialog}
  onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
  <form onSubmit={confirm}>
   <h2 id="settings-confirm-title">{cancelling ? 'Підтвердження скасування' : 'Підтвердження збереження'}</h2>
   {cancelling ? <p className="control-warning">Скасовуються лише кроки, які ще не видано. Уже виданий крок може завершитися, а збережені зміни залишаться.</p> : <>
   <dl className="configuration-fields">
    {changes.map(item => <div key={item.change.target}><dt>{item.label}</dt><dd>{item.before} → {item.after}</dd></div>)}
   </dl>
   <p className="control-warning">Батарея застосовує зміни по одній. Якщо запис зупиниться, уже підтверджені зміни залишаться.</p>
   {changes.some(item => item.change.target === 'remaining_capacity') && <p>{capacityHint}</p>}
   </>}
   {cancelling && !valid && <p role="status">Стан збереження змінився. Закрийте вікно й перевірте результат.</p>}
   <label>Майстер-пароль<input ref={password} type="password" required autoComplete="off" maxLength={512} disabled={busy}
    onChange={event => setEntered(event.target.value.trim().length > 0)}/></label>
   {cancelling ? alert : <div className="control-feedback">
    {alert}
    {!busy && !valid && <p role="status">{syncing ? 'Звіряємо показання батареї…'
     : 'Поточне значення або стан змінився. Закрийте вікно і звірте налаштування.'}</p>}
   </div>}
   <div className="control-actions"><button type="button" className="refresh-button" disabled={busy} onClick={close}>Назад</button>
    <button type="submit" className="refresh-button control-primary" disabled={!valid || !entered || busy}>Підтвердити</button></div>
  </form>
 </dialog>;
}
