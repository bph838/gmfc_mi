// Data access layer: reads a members CSV chosen by the user (file picker or
// drag and drop), checks it is a membership export, and turns it into a dataset
// the views can use. The file is read in the browser and never uploaded or stored.

import { parseCsv } from './csv.js';

/** Columns the views rely on. A file without all of these is not a members export. */
export const REQUIRED_COLUMNS = [
  'First name',
  'Last name',
  'Date of birth',
  'Email',
  'Membership',
  'Membership state',
  'Member since',
  'Expires on',
];

const MAX_BYTES = 20 * 1024 * 1024;

/** Read and validate a File. Throws an Error with a user-facing message if it is rejected. */
export async function loadMembersFile(file) {
  if (!file) throw new Error('No file selected.');
  if (!/\.csv$/i.test(file.name)) {
    throw new Error(`"${file.name}" is not a CSV file. Please choose a .csv membership export.`);
  }
  if (file.size === 0) throw new Error(`"${file.name}" is empty.`);
  if (file.size > MAX_BYTES) throw new Error(`"${file.name}" is too large to be a membership export.`);

  let text = await file.text();
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1); // strip BOM
  if (text.includes('\u0000')) throw new Error(`"${file.name}" is not a text CSV file.`);

  const { headers, rows } = parseCsv(text);
  const missing = REQUIRED_COLUMNS.filter((c) => !headers.includes(c));
  if (missing.length) {
    throw new Error(
      `"${file.name}" doesn't look like a GMFC membership export. Missing column${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}.`
    );
  }
  const members = rows.filter((r) => Object.values(r).some((v) => v !== ''));
  if (!members.length) throw new Error(`"${file.name}" has the right columns but no member records.`);

  return {
    file: file.name,
    modified: new Date(file.lastModified),
    headers,
    members,
  };
}

/** The club's membership year starts on this month (0-based: 4 = May). */
export const YEAR_START_MONTH = 4;

/** Parse an ISO date string (YYYY-MM-DD) as a local date. Returns null if blank/invalid. */
export function parseDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || '');
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return isNaN(d) ? null : d;
}

/**
 * The membership year containing `date`: 1 May to 30 April.
 * Returns { start, end (exclusive), label, months: [Date x12] }.
 */
export function membershipYear(date = new Date()) {
  const startYear = date.getMonth() >= YEAR_START_MONTH ? date.getFullYear() : date.getFullYear() - 1;
  const start = new Date(startYear, YEAR_START_MONTH, 1);
  const end = new Date(startYear + 1, YEAR_START_MONTH, 1);
  const months = Array.from({ length: 12 }, (_, i) => new Date(startYear, YEAR_START_MONTH + i, 1));
  return { start, end, label: `${startYear}/${String(startYear + 1).slice(-2)}`, months };
}

/** Age in whole years on a given date. */
export function ageOn(dob, date = new Date()) {
  let age = date.getFullYear() - dob.getFullYear();
  const birthdayThisYear = new Date(date.getFullYear(), dob.getMonth(), dob.getDate());
  if (date < birthdayThisYear) age--;
  return age;
}

export const formatDate = (d) =>
  d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** Count rows by the value of a column, sorted descending. */
export function countBy(rows, column) {
  const counts = new Map();
  for (const row of rows) {
    const key = row[column] || '(blank)';
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}
