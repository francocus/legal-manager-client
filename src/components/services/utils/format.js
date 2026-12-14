const pad = (value) => String(value).padStart(2, '0');

// The API stores dates as UTC ISO timestamps ('2026-11-17T17:02:13.3146127Z')
// while some forms still save plain 'yyyy-mm-dd'. Both paths are supported.
const isTimestamp = (value) => {
  if (value instanceof Date) return true;
  const str = String(value);
  return str.includes('T') || str.includes(':');
};

const parseTimestamp = (value) => {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  let str = String(value).trim();
  if (!str) return null;

  // .NET serializes up to seven fractional digits; keep three so every engine
  // parses the milliseconds consistently.
  str = str.replace(/(\.\d{3})\d+/, '$1');

  // Timestamps without a timezone designator were persisted as UTC.
  if (str.includes('T') && !str.endsWith('Z') && !/[+-]\d{2}(:\d{2})?$/.test(str)) {
    str += 'Z';
  }

  const date = new Date(str);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatParts = (date, dateFormat) => {
  const parts = new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(date);

  const get = (type) => parts.find((part) => part.type === type)?.value ?? '';

  if (dateFormat === 'yyyy-mm-dd') {
    return `${get('year')}-${get('month')}-${get('day')}`;
  }

  return `${get('day')}/${get('month')}/${get('year')}`;
};

export const formatDate = (value, dateFormat = 'dd/mm/yyyy') => {
  if (!value) {
    return '—';
  }

  // A full timestamp must not be split on '-': that would leave the time
  // glued to the day ("17T17:02:13Z/11/2026"). Delegate to the AR calendar.
  if (isTimestamp(value)) {
    const date = parseTimestamp(value);
    if (date) {
      return formatParts(date, dateFormat);
    }
  }

  const [year, month, day] = String(value).split('-');
  if (!year || !month || !day) {
    return String(value);
  }

  if (dateFormat === 'yyyy-mm-dd') {
    return `${year}-${month}-${day}`;
  }

  return `${pad(day)}/${pad(month)}/${year}`;
};

export const formatDateTime = (value, dateFormat = 'dd/mm/yyyy') => {
  if (!value) {
    return '—';
  }

  const date = parseTimestamp(value);
  if (!date) {
    return formatDate(value, dateFormat);
  }

  const parts = new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const get = (type) => parts.find((part) => part.type === type)?.value ?? '';
  const datePart =
    dateFormat === 'yyyy-mm-dd'
      ? `${get('year')}-${get('month')}-${get('day')}`
      : `${get('day')}/${get('month')}/${get('year')}`;
  return `${datePart} ${get('hour')}:${get('minute')} hs`;
};

export const formatPhone = (raw) => {
  if (!raw) return '—';
  const str = String(raw).trim();
  const digits = str.replace(/[^\d]/g, '');
  if (!digits) return str;

  // Format 549 + area (3 or 4 digits) + local number cleanly
  if (digits.startsWith('549') && digits.length >= 12) {
    const rest = digits.slice(3);
    // 4-digit area codes like 3471 (Cañada de Gómez) vs 3-digit like 341 (Rosario)
    if (rest.startsWith('3471') && rest.length === 10) {
      return `+54 9 3471 ${rest.slice(4, 6)}-${rest.slice(6)}`;
    }
    if (rest.startsWith('11') && rest.length === 10) {
      return `+54 9 11 ${rest.slice(2, 6)}-${rest.slice(6)}`;
    }
    if (rest.length === 10) {
      return `+54 9 ${rest.slice(0, 3)} ${rest.slice(3, 6)}-${rest.slice(6)}`;
    }
  }
  if (digits.length === 10 && digits.startsWith('341')) {
    return `341 ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return str;
};
