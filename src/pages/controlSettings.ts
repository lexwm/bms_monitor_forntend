import { parseControlValue } from '../api/control';
import type { ConfigurationSnapshot, ControlBatchChange, ControlCatalog, ControlField, ControlPolicy, JbdField } from '../api/validation';
import { valueText } from '../configurationLayout';
import { controlFieldLabels } from './controlLabels';

export const remainingLabel = 'Залишок ємності';
export const capacityHint = 'Під навантаженням залишок змінюється кожні кілька секунд, тому основний сценарій — установити 200 А·год за повного заряду.';
const numberFormat = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 2, useGrouping: false });
const hexWord = (n: number) => n.toString(16).padStart(4, '0');
const hexValue = (value: string) => Number.parseInt(value, 16);
const labels: Readonly<Record<string, string>> = {
 fa_0_56: 'Основні', fa_56_48: 'Маркування', fa_104_19: 'Додаткові', fa_158_26: 'Модель і обладнання',
};
const word = /^(?:[0-9a-f]{4})$/;

export type SettingRow = {
 target: string;
 label: string;
 group: string;
 before: string;
 initial: string;
 limit: string;
 inputMode: 'text' | 'decimal' | 'numeric';
 maxLength: number;
 available: boolean;
 raw?: boolean;
 parse(input: string): { change: ControlBatchChange; after: string } | null;
 describe(value: string | number): string;
};
export type SettingsChange = { change: ControlBatchChange; label: string; before: string; after: string };

type Editor = Pick<SettingRow, 'before' | 'initial' | 'limit' | 'inputMode' | 'maxLength' | 'raw'> & {
 encode(input: string): string | null;
 display(encoded: string): string;
};

function decimal(value: string, scale: number): number | null {
 const match = /^(-?)([0-9]{1,6})(?:[.,]([0-9]+))?$/.exec(value.trim());
 if (!match) return null;
 const places = Math.log10(scale);
 const fraction = match[3] ?? '';
 if (fraction.length > places) return null;
 return (match[1] === '-' ? -1 : 1) * (Number(match[2]) * scale + Number(fraction.padEnd(places, '0')));
}

function dateCode(value: string): string | null {
 const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(value);
 if (!match) return null;
 const year = Number(match[1]); const month = Number(match[2]); const day = Number(match[3]);
 const date = new Date(Date.UTC(year, month - 1, day));
 return year >= 2000 && year <= 2127 && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  ? hexWord(((year - 2000) << 9) | (month << 5) | day) : null;
}

function editor(field: ControlField, reading: JbdField | undefined, expected: string | null, mask: number, min: number, max: number): Editor {
 const raw = expected ? hexValue(expected) : 0;
 if (field.format === 'Text') {
  const initial = typeof reading?.value === 'string' ? reading.value : '';
  const maxLength = field.hex_length / 2 - 1;
  return {
   initial, before: expected ? typeof reading?.value === 'string' ? initial : 'Некоректний текст' : 'Немає даних',
   limit: `Допустимо до ${maxLength} латинських літер, цифр і звичайних знаків`, inputMode: 'text', maxLength,
   encode(input) {
    if (expected === null || input.length > maxLength || !/^[ -~]*$/.test(input)) return null;
    const bytes = Array.from(input, char => char.charCodeAt(0).toString(16).padStart(2, '0')).join('');
    return input.length.toString(16).padStart(2, '0') + bytes + expected.slice(2 + bytes.length);
   },
   display: encoded => {
    const length = hexValue(encoded.slice(0, 2));
    const bytes = encoded.slice(2, 2 + length * 2).match(/../g) ?? [];
    return bytes.map(byte => String.fromCharCode(hexValue(byte))).join('') || 'Порожній текст';
   },
  };
 }
 if (field.address === 5) {
  const initial = typeof reading?.candidate_value === 'string' ? reading.candidate_value : '';
  return { initial, before: initial || 'Невідома дата', limit: 'Допустимо: 2000–2127 · РРРР-ММ-ДД', inputMode: 'text', maxLength: 10,
   encode: dateCode, display: encoded => {
    const code = hexValue(encoded);
    return [2000 + (code >>> 9), (code >>> 5) & 15, code & 31].map(part => String(part).padStart(2, '0')).join('-');
   } };
 }
 if (field.format !== 'Word' || (reading?.status !== 'verified' && reading !== undefined)) {
  const range = field.hex_length === 4 ? `${hexWord(min)}–${hexWord(max)}` : `${field.hex_length / 2} байтів`;
  return {
   initial: expected ?? '', before: expected ?? 'Немає даних', limit: `Допустимо: ${range} · шістнадцятковий запис`,
   inputMode: 'text', maxLength: field.hex_length, raw: true,
   encode(input) {
    const encoded = input.trim().toLowerCase();
    if (encoded.length !== field.hex_length || !/^[0-9a-f]+$/.test(encoded)) return null;
    return field.address === 29 && ((hexValue(encoded) ^ raw) & 0xe800) !== 0 ? null : encoded;
   },
   display: encoded => encoded,
  };
 }
 const address = field.address;
 const signed = address === 25;
 const flags = address === 28 ? raw & 0x8000 : 0;
 const offset = address >= 8 && address <= 15 ? 2731 : 0;
 const scale = [0, 1, 24, 25].includes(address) ? (mask & 0x1000 ? 10 : 100)
  : address === 28 ? (flags ? 100 : 10) : address === 112 || (address >= 16 && address <= 19) ? 100
   : offset !== 0 || address === 114 || address === 117 ? 10 : 1;
 const unit = reading?.unit ?? (address === 7 ? 'count' : null);
 const numeric = (n: number) => ((signed && n >= 0x8000 ? n - 0x10000 : address === 28 ? n & 0x7fff : n) - offset) / scale;
 const display = (encoded: string) => valueText(numeric(hexValue(encoded)), unit);
 const low = signed ? -32768 / scale : numeric(address === 28 ? Math.max(min, flags) : min);
 const high = signed ? 32767 / scale : numeric(address === 28 ? Math.min(max, flags | 0x7fff) : max);
 return {
  initial: expected ? numberFormat.format(numeric(raw)) : '', before: expected ? display(expected) : 'Немає даних',
  limit: `Допустимо для введення: ${numberFormat.format(low)}–${valueText(high, unit)}`, inputMode: scale === 1 ? 'numeric' : 'decimal', maxLength: 12,
  encode(input) {
   const scaled = decimal(input, scale);
   if (scaled === null) return null;
   const code = scaled + offset;
   if (signed) return code >= -32768 && code <= 32767 ? hexWord(code & 0xffff) : null;
   if (code < 0 || code > (address === 28 ? 0x7fff : 0xffff)) return null;
   return hexWord(code | flags);
  },
  display,
 };
}

export function settingsRows(catalog: ControlCatalog | null, snapshot: ConfigurationSnapshot | null, policy: ControlPolicy | null): SettingRow[] {
 const readings = new Map(snapshot?.decoded.fields.map(field => [field.code, field]));
 const verified = new Set(snapshot?.decoded.slots.filter(slot => slot.status === 'verified').map(slot => slot.slot));
 const maskHex = readings.get('parameter_29')?.raw_hex ?? '';
 const mask = word.test(maskHex) ? hexValue(maskHex) : 0;
 return (catalog?.fields ?? []).map(field => {
  const original = readings.get(field.backend_field_code);
  const raw = original?.raw_hex ?? '';
  const expected = verified.has(field.read_slot) && raw.length === field.hex_length && /^[0-9a-f]+$/.test(raw) ? raw : null;
  const bounds = policy?.settings?.[field.target];
  const missingRequiredLimit = policy?.settings?.['*'] === false && bounds === undefined;
  const legacy = field.address === 33 ? policy?.led_timeout_seconds : null;
  const min = Math.max(bounds ? bounds.min : 0, legacy?.min ?? 0);
  const max = Math.min(bounds ? bounds.max : 65535, legacy?.max ?? 65535);
  const model = editor(field, original, expected, mask, min, max);
  const numericRestriction = Boolean(bounds || legacy);
  const available = expected !== null && policy !== null && bounds !== false && !missingRequiredLimit && min <= max
   && (!numericRestriction || field.hex_length === 4);
  return {
   ...model, target: field.target, label: controlFieldLabels[field.usb_field] ?? original?.label_uk ?? 'Налаштування батареї',
   group: model.raw ? 'Додаткові' : labels[field.read_slot] ?? 'Інші', available,
   limit: bounds === false ? 'Запис вимкнено на сервері' : missingRequiredLimit ? 'Лише перегляд · межі не задано' : model.limit,
   parse(input) {
    const encoded = model.encode(input);
    if (!available || encoded === null || expected === null
     || (numericRestriction && (hexValue(encoded) < min || hexValue(encoded) > max))) return null;
    return { change: { target: field.target, expected, value: encoded }, after: model.display(encoded) };
   },
   describe: value => typeof value === 'string' ? model.display(value) : String(value),
  };
 });
}

export function capacityRow(remaining: number | null, allowed: boolean): SettingRow {
 const display = (value: number) => valueText(value / 1000, 'Ah');
 const available = allowed && remaining !== null && remaining % 10 === 0;
 return {
  target: 'remaining_capacity', label: remainingLabel, group: '', before: remaining === null ? 'Немає свіжих даних' : display(remaining),
  initial: remaining === null ? '' : numberFormat.format(remaining / 1000),
  limit: allowed ? 'Допустимо: 0–200 А·год · крок 0,01 А·год' : 'Запис вимкнено на сервері',
  available, inputMode: 'decimal', maxLength: 6,
  parse(input) {
   const value = parseControlValue(input.trim(), true);
   return remaining !== null && available && value !== null && value <= 200000
    ? { change: { target: 'remaining_capacity', expected: remaining, value }, after: display(value) } : null;
  },
  describe: value => typeof value === 'number' ? display(value) : value,
 };
}

export function changedSettings(rows: SettingRow[], edits: ReadonlyMap<string, string>) {
 const changes: SettingsChange[] = [];
 const invalid: SettingRow[] = [];
 for (const row of rows) {
  const input = edits.get(row.target);
  if (input === undefined || input === row.initial) continue;
  const result = row.parse(input);
  if (!result) invalid.push(row);
  else if (result.change.expected !== result.change.value) changes.push({ ...result, label: row.label, before: row.before });
 }
 return { changes, invalid };
}
