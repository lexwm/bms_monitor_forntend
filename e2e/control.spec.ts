import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { validateConfigurationState, validateControlBatchInput, type ConfigurationState, type ControlBatch, type ControlBatchInput, type ControlRequest, type ControlState, type JbdField } from '../src/api/validation';
import { emit, freshState, measurementSignal, mockState, noOverflow, setHidden, stubStream } from './support';

const path = '/api/v1/battery/control';
const loopback = 'http://127.0.0.1:5173';
const shots = process.env.BMS_CONTROL_SCREENSHOTS;
const nominal = 'Номінальна ємність';
const capacity = 'Залишок ємності';
const cycle = 'Ємність для лічильника циклів';
const fullVoltage = 'Напруга комірки для повного заряду';
const currentId = 'a1111111-1111-4111-8111-111111111111';

function syntheticSnapshot(at: string, coarseCapacity = false): ConfigurationState {
 const word = (address: number, raw_hex: string, value: number, unit: string | null): JbdField => ({
  code: 'parameter_' + address, label_uk: 'Налаштування батареї', raw_hex, value, candidate_value: null,
  unit, status: 'verified', source: 'FA', address: String(address),
 });
 return { revision: 0, server_time: at, request: null, previous_complete: null, latest: {
  request_id: currentId, request_order: 1, capture_started_at: at, capture_finished_at: at,
  received_at: at, accepted_at: at, data_status: 'partial', decoded: { data_status: 'partial',
   fields: [word(0, '4e20', coarseCapacity ? 2000 : 200, 'Ah'), word(1, '3e80', coarseCapacity ? 1600 : 160, 'Ah'),
    word(2, '0e10', 3600, 'mV'), word(29, coarseCapacity ? '1000' : '0000', coarseCapacity ? 4096 : 0, null), word(104, '0b54', 2900, 'mV')],
   slots: [{ slot: 'fa_0_56', status: 'verified', raw_hex: '000038' }, { slot: 'fa_104_19', status: 'verified', raw_hex: '006813' }], issues: [],
  },
 }};
}

async function setup(page: Page, api: APIRequestContext) {
 const basis = await freshState(api);
 const latest = basis.latest;
 if (!latest?.battery) throw new Error('Expected local synthetic telemetry');
 const snapshot: unknown = shots ? await (await api.get('/api/v1/battery/configuration')).json() : syntheticSnapshot(latest.server_time);
 if (!validateConfigurationState(snapshot) || !snapshot.latest) throw new Error('Expected local settings fixture');
 await page.route('**/api/v1/battery/configuration', route => route.fulfill({ json: snapshot }));
 const initial = { ...basis, latest: { ...latest, battery: { ...latest.battery, remaining_ah: 109.78, reported_capacity_ah: 200 } } };
 const state: ControlState = {
  schema: 1, device_id: 'sacred-sun-monitor-01', revision: 0, server_time: latest.server_time,
  gate: 'clear', active_request_id: null, recovery_request_id: null, block_reasons: [],
  latest_source: { boot_id: latest.boot_id, sequence: latest.sequence, received_at: latest.received_at,
   valid: true, ble_connected: true, protection_flags: 0, capabilities: { jbd_write_pending_operation_id: null } },
 };
 await stubStream(page);
 await mockState(page, () => initial);
 await page.clock.install();
 let reads = 0;
 let batch: ControlBatch | null = null;
 let loseResponse = false;
 let loseRequest = false;
 let refuseRetry = false;
 let request: ControlRequest | null = null;
 let recoveryUntil: string | null = null;
 const bodies: ControlBatchInput[] = [];
 const attempts: string[] = [];
 const cancellations: { id: string; authorization: string }[] = [];
 await page.route('**' + path + '/state', route => {
  reads++;
  return route.fulfill({ json: state, headers: { 'BMS-Control-Policy': JSON.stringify({ capacity_enabled: true, led_timeout_seconds: null }) } });
 });
 await page.route('**' + path + '/requests/*', route => request && route.request().url().endsWith(request.request.request_id)
  ? route.fulfill({ json: request, headers: recoveryUntil ? { 'BMS-Control-Recovery-Until': recoveryUntil } : {} })
  : route.fulfill({ status: 404, json: { error: { code: 'not_found', message: 'No request' } } }));
 await page.route(new RegExp(path + '/batches(?:/[^/?]+/cancel|[?].*)?$'), route => {
  if (route.request().method() === 'GET') return route.fulfill({ json: { batch } });
  const authorization = route.request().headers()['authorization'];
  const cancelId = /\/batches\/([^/]+)\/cancel$/.exec(route.request().url())?.[1];
  if (cancelId) cancellations.push({ id: cancelId, authorization: authorization ?? '' });
  else attempts.push(authorization ?? '');
  if (authorization !== 'Bearer synthetic-test') return route.fulfill({
   status: 401, json: { error: { code: 'authentication_required', message: 'Invalid credential' } },
  });
  if (cancelId) {
   if (!batch || batch.batch_id !== cancelId) throw new Error('Cancellation must match the displayed batch');
   batch = { ...batch, state: 'stopped', request_id: currentId, reason: 'batch_cancelled', in_flight: true };
   return route.fulfill({ json: { batch } });
  }
  const body: unknown = route.request().postDataJSON();
  if (!validateControlBatchInput(body)) throw new Error('Wrong settings contract');
  bodies.push(body);
  if (loseRequest) {
   loseRequest = false;
   refuseRetry = true;
   return route.abort('connectionreset');
  }
  if (refuseRetry) {
   refuseRetry = false;
   return route.fulfill({ status: 409, json: { error: { code: 'expected_mismatch', message: 'Value changed' } } });
  }
  batch = { batch_id: body.batch_id, state: 'active', saved: 0, request_id: null, reason: null, changes: body.changes };
  state.gate = 'held';
  return loseResponse ? route.abort('connectionreset') : route.fulfill({ status: 201, json: { batch } });
 });
 const capacityRequest: ControlRequest = {
  schema: 1, request: {
   schema: 1, request_id: currentId, device_id: state.device_id, boot_id: latest.boot_id,
   catalog_id: 'jbd-0.3.1-fields-v1', expires_at: state.server_time,
   command: { action: 'set', target: 'remaining_capacity', encoding: 'mah', expected: 109780, value: 200000 },
  },
  status: 'review_required', delivery: 'unconfirmed', outcome: null, reason: 'collector_delivery_unconfirmed',
  review_resolution: null, last_report_no: 3, revision: 1, created_at: state.server_time,
  claimed_at: state.server_time, server_time: state.server_time,
 };
 return {
  attempts, bodies, cancellations, reads: () => reads,
  measure: async (remaining: number) => {
   initial.latest.sequence++;
   initial.latest.battery.remaining_ah = remaining;
   await measurementSignal(page, initial, ++initial.revision);
  },
  syncSource: async () => {
   if (!state.latest_source) throw new Error('Missing test source');
   state.latest_source.sequence = initial.latest.sequence;
   await page.clock.runFor(2200);
  },
  nominal: snapshot.latest.decoded.fields.find(field => field.code === 'parameter_0')?.value,
  changeCapacityUnit: async () => {
   await page.route('**/api/v1/battery/configuration', route => route.fulfill({ json: {
    ...syntheticSnapshot(latest.server_time, true), revision: 1,
   } }));
   await emit(page, 'configuration.updated.v1', { configuration_revision: 1, server_time: latest.server_time });
  },
  loseNext: () => { loseResponse = true; },
  loseBeforeSaving: () => { loseRequest = true; },
  progress: (saved: number, rejected = false) => {
   if (!batch) throw new Error('No saved batch');
   batch = { ...batch, saved, state: rejected ? 'stopped' : 'active', reason: rejected ? 'rejected' : null };
  },
  stop: (reason: 'batch_expired' | 'capacity_changed') => {
   if (!batch) throw new Error('No saved batch');
   batch = { ...batch, state: 'stopped', reason, actual_capacity_mah: reason === 'capacity_changed' ? 60010 : null };
   state.gate = 'clear';
  },
  notSent: (reason: string) => {
   batch = {
    batch_id: 'b1111111-1111-4111-8111-111111111111', state: 'stopped', saved: 0, request_id: currentId, reason,
    changes: [{ target: 'remaining_capacity', expected: 109780, value: 200000 }],
   };
   request = { ...capacityRequest, status: 'finished', delivery: 'not_sent', reason, last_report_no: 1 };
  },
  review: () => {
   state.gate = 'review_required';
   state.active_request_id = currentId;
   state.block_reasons = ['collector_delivery_unconfirmed'];
   request = capacityRequest;
   recoveryUntil = new Date(Date.parse(state.server_time) + 18000).toISOString();
  },
  invalidateRecoveryTime: () => { recoveryUntil = recoveryUntil?.replace('T', ' ') ?? null; },
 };
}

test('view, edit, revert and confirm only changed parameters with one master password', async ({ page, request }, info) => {
 const mock = await setup(page, request);
 await page.goto(loopback + '/#configuration');
 await expect(page.getByRole('heading', { name: 'Налаштування батареї' })).toBeVisible();
 const panel = page.getByRole('region', { name: 'Поточні налаштування' });
 await expect(panel.getByRole('button', { name: 'Редагувати' })).toBeEnabled();
 await expect(panel.getByRole('textbox')).toHaveCount(0);
 let count = 0;
 for (const group of ['Основні', 'Маркування', 'Додаткові', 'Модель і обладнання']) {
  await panel.getByRole('button', { name: group, exact: true }).click();
  count += await panel.locator('.control-values').last().locator('dt').count();
 }
 expect(count).toBe(81);
 await panel.getByRole('button', { name: 'Основні', exact: true }).click();
 expect(await noOverflow(page)).toBe(true);

 const edit = panel.getByRole('button', { name: 'Редагувати' });
 await edit.click();
 const save = panel.getByRole('button', { name: 'Зберегти', exact: true });
 await expect(save).toBeDisabled();
 const capacityInput = panel.getByRole('textbox', { name: capacity });
 const nominalInput = panel.getByRole('textbox', { name: nominal });
 const cycleInput = panel.getByRole('textbox', { name: cycle });
 const voltageInput = panel.getByRole('textbox', { name: fullVoltage });
 const nominalBefore = await nominalInput.inputValue();
 expect(typeof mock.nominal).toBe('number');
 expect(nominalBefore).toBe(mock.nominal?.toLocaleString('uk-UA'));
 const cycleBefore = await cycleInput.inputValue();
 const nominalAfter = nominalBefore === '190' ? '195' : '190';
 const voltageAfter = await voltageInput.inputValue() === '3400' ? '3450' : '3400';
 await nominalInput.fill('999999');
 await expect(save).toBeDisabled();
 await nominalInput.fill(nominalAfter);
 await cycleInput.fill(cycleBefore === '150' ? '155' : '150');
 await cycleInput.fill(cycleBefore);
 await capacityInput.fill('120,50');
 await expect(panel.getByText('Змінено: 2')).toBeVisible();
 await panel.getByRole('button', { name: 'Скасувати' }).click();
 await expect(panel.getByRole('textbox')).toHaveCount(0);
 await edit.click();
 await expect(nominalInput).toHaveValue(nominalBefore);
 await nominalInput.fill(nominalAfter);
 await capacityInput.fill('120,50');
 await voltageInput.fill(voltageAfter);
 if (shots && (info.project.name === 'desktop' || info.project.name === 'mobile')) {
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: shots + `/round3-settings-edit-${page.viewportSize()?.width}.png` });
 }
 await save.click();
 const modal = page.getByRole('dialog');
 await expect(modal.getByText(nominal, { exact: true })).toBeVisible();
 await expect(modal.getByText(capacity, { exact: true })).toBeVisible();
 await expect(modal.getByText(cycle, { exact: true })).toHaveCount(0);
 await expect(modal.getByText(fullVoltage, { exact: true })).toBeVisible();
 await expect(modal).toContainText('установити 200 А·год за повного заряду');
 const password = modal.getByLabel('Майстер-пароль');
 await expect(password).toHaveCount(1);
 const confirm = modal.getByRole('button', { name: 'Підтвердити', exact: true });
 await expect(confirm).toBeDisabled();
 if (shots && info.project.name === 'desktop') await page.screenshot({ path: shots + '/round3-confirmation.png' });
 await password.press('Enter');
 expect(mock.attempts).toEqual([]);
 await password.fill('synthetic-test');
 expect(mock.attempts).toEqual([]);
 await confirm.click();
 await expect(modal).not.toBeVisible();
 expect(mock.attempts).toEqual(['Bearer synthetic-test']);
 const changes = mock.bodies[0]?.changes;
 expect(changes?.map(item => item.target)).toEqual(['remaining_capacity', 'setting/nominal_capacity', 'setting/cell_full_voltage']);
 expect(changes?.[0]).toEqual({ target: 'remaining_capacity', expected: 109780, value: 120500 });
 const progress = page.getByTestId('control-batch');
 await expect(progress).toContainText('0 з 3 збережено');

 await setHidden(page, true);
 const reads = mock.reads();
 await page.clock.runFor(8000);
 expect(mock.reads()).toBe(reads);
 await setHidden(page, false);
 mock.progress(1);
 await page.clock.runFor(2200);
 await expect(progress).toContainText('1 з 3 збережено');
 await page.reload();
 await emit(page, 'error');
 await emit(page, 'open');
 await expect(page.locator('html')).toHaveAttribute('data-stream-count', '1');
 expect(mock.attempts).toHaveLength(1);
 mock.progress(1, true);
 await page.clock.runFor(2200);
 await expect(progress).toContainText('Збереження зупинено');
 await expect(progress).toContainText('Батарея відхилила запис.');
 await expect(progress).toContainText('Не виконано');
 const saved = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage }, cookies: document.cookie }));
 expect(saved).not.toContain('synthetic-test');
});

test('save dialog stays in place while readings converge and a password is rejected', async ({ page, request }) => {
 const mock = await setup(page, request);
 const response = Promise.withResolvers<void>();
 await page.route('**' + path + '/batches', async route => {
  if (route.request().method() === 'POST') await response.promise;
  await route.fallback();
 });
 await page.goto('/#configuration');
 await page.getByRole('button', { name: 'Редагувати' }).click();
 await page.getByRole('textbox', { name: capacity }).fill('120');
 await page.getByRole('button', { name: 'Зберегти', exact: true }).click();
 const modal = page.getByRole('dialog');
 const password = modal.getByLabel('Майстер-пароль');
 const confirm = modal.getByRole('button', { name: 'Підтвердити', exact: true });
 const positions = () => Promise.all([modal.boundingBox(), password.boundingBox(), confirm.boundingBox()]);
 await password.fill('wrong-synthetic');
 await expect(confirm).toBeEnabled();
 const initial = await positions();
 await mock.measure(109.78);
 await expect(confirm).toBeDisabled();
 expect(await positions()).toEqual(initial);
 await expect(modal.getByRole('status')).toContainText('Звіряємо показання');
 await mock.syncSource();
 await expect(confirm).toBeEnabled();
 await expect(password).toHaveValue('wrong-synthetic');
 expect(await positions()).toEqual(initial);
 await confirm.click();
 await expect(password).toBeDisabled();
 await expect(modal.getByRole('status')).toHaveCount(0);
 expect(await positions()).toEqual(initial);
 response.resolve();
 await expect(modal.getByRole('alert')).toContainText('Сервер не прийняв майстер-пароль');
 expect(await positions()).toEqual(initial);
 await password.fill('synthetic-test');
 await mock.measure(109.77);
 await expect(modal.getByRole('status')).toContainText('Звіряємо показання');
 await expect(modal.getByRole('alert')).toBeVisible();
 await mock.syncSource();
 await expect(modal.getByRole('status')).toContainText('Поточне значення або стан змінився');
 await expect(modal.getByRole('alert')).toBeVisible();
 await expect(confirm).toBeDisabled();
 expect(await positions()).toEqual(initial);
 expect(mock.attempts).toEqual(['Bearer wrong-synthetic']);
});

test('wrong password is refused and lost response reconciles by ID after reload', async ({ page, request }) => {
 const mock = await setup(page, request);
 await page.goto(loopback + '/#configuration');
 await page.getByRole('button', { name: 'Редагувати' }).click();
 await page.getByRole('textbox', { name: capacity }).fill('120');
 await page.getByRole('button', { name: 'Зберегти', exact: true }).click();
 const modal = page.getByRole('dialog');
 const password = modal.getByLabel('Майстер-пароль');
 const confirm = modal.getByRole('button', { name: 'Підтвердити', exact: true });
 await password.fill('wrong-synthetic');
 await confirm.click();
 await expect(modal.getByRole('alert')).toContainText('Сервер не прийняв майстер-пароль');
 await expect(password).toHaveValue('');
 mock.loseNext();
 await password.fill('synthetic-test');
 await confirm.click();
 await expect(page.getByTestId('control-batch')).toContainText('0 з 1 збережено');
 await page.reload();
 await emit(page, 'open');
 await expect(page.getByTestId('control-batch')).toContainText('0 з 1 збережено');
 expect(mock.attempts).toEqual(['Bearer wrong-synthetic', 'Bearer synthetic-test']);
 expect(mock.bodies).toHaveLength(1);
});

test('a changed capacity unit invalidates an open confirmation even when both words match', async ({ page, request }) => {
 const mock = await setup(page, request);
 await page.goto(loopback + '/#configuration');
 await page.getByRole('button', { name: 'Редагувати' }).click();
 await page.getByRole('textbox', { name: nominal }).fill('0');
 await page.getByRole('textbox', { name: capacity }).fill('120');
 await page.getByRole('button', { name: 'Зберегти', exact: true }).click();
 const modal = page.getByRole('dialog');
 const confirm = modal.getByRole('button', { name: 'Підтвердити', exact: true });
 await modal.getByLabel('Майстер-пароль').fill('synthetic-test');
 await expect(confirm).toBeEnabled();
 await mock.measure(109.78);
 await expect(modal.getByRole('status')).toContainText('Звіряємо показання');
 await mock.changeCapacityUnit();
 await expect(confirm).toBeDisabled();
 await expect(modal.getByRole('status')).toContainText('Поточне значення або стан змінився');
 await mock.syncSource();
 await expect(confirm).toBeDisabled();
 expect(mock.attempts).toEqual([]);
});

test('a definitive retry refusal releases an unconfirmed batch', async ({ page, request }) => {
 const mock = await setup(page, request);
 mock.loseBeforeSaving();
 await page.goto(loopback + '/#configuration');
 await page.getByRole('button', { name: 'Редагувати' }).click();
 await page.getByRole('textbox', { name: capacity }).fill('120');
 await page.getByRole('button', { name: 'Зберегти', exact: true }).click();
 const modal = page.getByRole('dialog');
 const submit = modal.getByRole('button', { name: 'Підтвердити', exact: true });
 await modal.getByLabel('Майстер-пароль').fill('synthetic-test');
 await submit.click();
 const retry = page.getByRole('button', { name: 'Повторити те саме збереження' });
 await retry.click();
 await modal.getByLabel('Майстер-пароль').fill('synthetic-test');
 await submit.click();
 await expect(retry).toHaveCount(0);
 await expect(modal).toHaveCount(0);
 await expect(page.getByText(/Поточне значення відрізняється від підтвердженого/)).toBeVisible();
 await expect(page.getByRole('button', { name: 'Редагувати' })).toBeEnabled();
 expect(mock.bodies).toHaveLength(2);
 expect(mock.bodies[1]).toEqual(mock.bodies[0]);
 await page.reload();
 await expect(page.getByRole('button', { name: 'Редагувати' })).toBeEnabled();
});

test('a stopped save explains the collector counter failure and preserves unknown reason codes', async ({ page, request }) => {
 const mock = await setup(page, request);
 mock.notSent('boot_counter_unknown');
 await page.goto(loopback + '/#configuration');
 const progress = page.getByTestId('control-batch');
 await expect(progress).toContainText('0 з 1 збережено');
 await expect(progress).toContainText('Команду не надіслано');
 await page.getByText('Подробиці запису', { exact: true }).click();
 const details = page.getByTestId('control-request');
 await expect(details).toContainText('Команду не надсилали');
 const unknown = 'collector_'.padEnd(128, 'x');
 for (const [reason, message] of [
  ['boot_counter_unknown', 'Збирач даних не знає номера наступної команди'],
  ['counter_exhausted', 'Лічильник команд досяг граничного значення'],
  [unknown, 'Код причини: ' + unknown],
 ] as const) {
  mock.notSent(reason);
  await page.clock.runFor(2200);
  await expect(progress).toContainText(message);
  await expect(details).toContainText(message);
  expect(await noOverflow(page)).toBe(true);
 }
});

test('technical report details preserve exact numbers from the server', async ({ page, request }) => {
 const mock = await setup(page, request);
 mock.review();
 await page.route('**' + path + '/requests/*/reports?*', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({
  items: [{ schema: 1, request_id: currentId, report_no: 1, recorded_at: '2026-11-23T18:00:00Z',
   phase: 'reconciling', delivery: 'unconfirmed', reason: null, outcome: null, usb_command: null,
   evidence: { events: [], reads: [], measurements: [{ received_at: '2026-11-23T18:00:00Z', record: { exact: 'exact-value' } }] } }],
  next_after: null,
 }).replace('"exact-value"', '9007199254740993') }));
 await page.goto(loopback + '/#configuration');
 await page.getByText('Подробиці запису', { exact: true }).click();
 await page.getByRole('button', { name: 'Звіти · 3' }).click();
 await page.getByText('Вихідні дані звітів', { exact: true }).click();
 await expect(page.locator('.control-report-list pre')).toContainText('9007199254740993');
});

test('manual review still requires a valid recovery timestamp and explicit password', async ({ page, request }) => {
 const mock = await setup(page, request);
 mock.review();
 await page.goto(loopback + '/#configuration');
 await page.getByText('Подробиці запису', { exact: true }).click();
 await page.getByRole('button', { name: 'Зберегти ручну звірку' }).click();
 const modal = page.getByRole('dialog');
 await expect(modal).toContainText(/актуальні ще \d+ с/);
 mock.invalidateRecoveryTime();
 await page.clock.runFor(2200);
 await expect(modal).toContainText('не старші 20 с');
 await modal.getByLabel('Майстер-пароль').fill('synthetic-test');
 await expect(modal.getByRole('button', { name: 'Підтвердити', exact: true })).toBeDisabled();
 expect(mock.attempts).toEqual([]);
});

async function createCapacityBatch(page: Page) {
 await page.getByRole('button', { name: 'Редагувати' }).click();
 await page.getByRole('textbox', { name: capacity }).fill('120');
 await page.getByRole('textbox', { name: nominal }).fill('190');
 await page.getByRole('button', { name: 'Зберегти', exact: true }).click();
 const modal = page.getByRole('dialog');
 await modal.getByLabel('Майстер-пароль').fill('synthetic-test');
 await modal.getByRole('button', { name: 'Підтвердити', exact: true }).click();
 await expect(modal).not.toBeVisible();
 return page.getByTestId('control-batch');
}

test('cancellation confirms the same batch with the master password and keeps the issued step', async ({ page, request }, info) => {
 const mock = await setup(page, request);
 await page.goto(loopback + '/#configuration');
 const progress = await createCapacityBatch(page);
 const cancel = progress.getByRole('button', { name: 'Скасувати решту' });
 await expect(cancel).toBeVisible();
 if (shots && info.project.name === 'desktop') await page.screenshot({ path: shots + '/round3-active-cancel.png' });
 await cancel.click();
 const modal = page.getByRole('dialog', { name: 'Підтвердження скасування' });
 await expect(modal).toContainText('Уже виданий крок може завершитися');
 const password = modal.getByLabel('Майстер-пароль');
 const submit = modal.getByRole('button', { name: 'Підтвердити', exact: true });
 await expect(submit).toBeDisabled();
 await password.press('Enter');
 expect(mock.cancellations).toEqual([]);
 await password.fill('wrong-synthetic');
 expect(mock.cancellations).toEqual([]);
 await submit.click();
 await expect(modal.getByRole('alert')).toContainText('Сервер не прийняв майстер-пароль');
 await password.fill('synthetic-test');
 await submit.click();
 await expect(modal).not.toBeVisible();
 await expect(progress).toContainText('Решту змін скасовано');
 await expect(progress).toContainText('Видано · очікуємо результат');
 await expect(progress).toContainText('Не виконано · скасовано');
 const id = mock.bodies[0]?.batch_id;
 expect(mock.cancellations).toEqual([{ id, authorization: 'Bearer wrong-synthetic' }, { id, authorization: 'Bearer synthetic-test' }]);
 await page.reload();
 await expect(progress).toContainText('Решту змін скасовано');
 expect(mock.cancellations).toHaveLength(2);
});

test('an expired batch labels every unissued change and removes the cancel action', async ({ page, request }, info) => {
 const mock = await setup(page, request);
 await page.goto(loopback + '/#configuration');
 const progress = await createCapacityBatch(page);
 mock.stop('batch_expired');
 await page.clock.runFor(2200);
 await expect(progress).toContainText('Час збереження минув');
 await expect(progress.getByText('Не виконано · минув термін', { exact: true })).toHaveCount(2);
 await expect(progress.getByRole('button', { name: 'Скасувати решту' })).toHaveCount(0);
 if (shots && info.project.name === 'desktop') await page.screenshot({ path: shots + '/round3-expired.png' });
 expect(mock.attempts).toHaveLength(1);
});

test('a capacity mismatch displays both readings and requires confirmation again', async ({ page, request }) => {
 const mock = await setup(page, request);
 await page.goto(loopback + '/#configuration');
 const progress = await createCapacityBatch(page);
 mock.stop('capacity_changed');
 await page.clock.runFor(2200);
 await expect(progress).toContainText('Залишок змінився з 109,78 А·год на 60,01 А·год. Підтвердьте заново.');
 expect(mock.attempts).toHaveLength(1);
});

test('the hidden group shows its validation error and the save hint focuses its field', async ({ page, request }) => {
 const mock = await setup(page, request);
 await page.goto(loopback + '/#configuration');
 const panel = page.getByRole('region', { name: 'Поточні налаштування' });
 await panel.getByRole('button', { name: 'Редагувати' }).click();
 const tabs = panel.getByRole('group', { name: 'Групи налаштувань' });
 await tabs.getByRole('button', { name: 'Додаткові', exact: true }).click();
 const gps = panel.getByRole('textbox', { name: 'Напруга вимкнення GPS', exact: true });
 const before = await gps.inputValue();
 await gps.fill('999999');
 await expect(gps).toHaveAttribute('aria-invalid', 'true');
 await tabs.getByRole('button', { name: 'Основні', exact: true }).click();
 await expect(tabs.getByRole('button', { name: 'Додаткові · Є помилка' })).toBeVisible();
 await panel.getByRole('textbox', { name: nominal }).fill('190');
 await expect(panel.getByRole('button', { name: 'Зберегти', exact: true })).toBeDisabled();
 await expect(panel.getByText('Виправте значення у групі «Додаткові».')).toBeVisible();
 if (page.viewportSize()?.width === 390) {
  await panel.locator('.control-values').last().locator('dt').last().scrollIntoViewIfNeeded();
  const box = await tabs.boundingBox();
  expect(box?.y).toBeGreaterThanOrEqual(0);
  expect(box?.y).toBeLessThan(30);
  expect(await noOverflow(page)).toBe(true);
 }
 await panel.getByRole('button', { name: 'Перейти до поля' }).click();
 await expect(gps).toBeFocused();
 await gps.fill(before);
 await expect(panel.getByRole('button', { name: 'Зберегти', exact: true })).toBeEnabled();
 expect(mock.attempts).toEqual([]);
});

test('plain HTTP outside loopback allows saving settings with the master password', async ({ page, request }) => {
 const mock = await setup(page, request);
 await page.goto('/#configuration');
 const progress = await createCapacityBatch(page);
 await expect(progress).toBeVisible();
 expect(mock.bodies).toHaveLength(1);
 await expect(page.getByText('Для зміни налаштувань відкрийте захищену адресу HTTPS.')).toHaveCount(0);
});
