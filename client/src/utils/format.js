const DAY = 24 * 60 * 60 * 1000;

/** "12 Dec 2026", or "—" for empty values. */
export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Whole days from today until the date (negative if it's in the past). */
export function daysUntil(value, now = new Date()) {
  if (!value) return null;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const d = new Date(value);
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((target - start) / DAY);
}

/** Human label for a deadline: "Today", "in 3 days", "2 days ago". */
export function deadlineLabel(value, now = new Date()) {
  const days = daysUntil(value, now);
  if (days === null) return '';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  return days > 0 ? `in ${days} days` : `${Math.abs(days)} days ago`;
}

/** ISO date -> "YYYY-MM-DD" for <input type="date">. */
export function toInputDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Turns the landing-page quick-add text into form fields.
 * "Frontend Intern at Nimbus Labs" -> { role: 'Frontend Intern', company: 'Nimbus Labs' }
 * Text without " at " becomes just the role.
 */
export function parseQuickAdd(text) {
  const clean = (text || '').trim().replace(/\s+/g, ' ');
  if (!clean) return {};
  const match = clean.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i);
  if (!match) return { role: clean.slice(0, 100) };
  return { role: match[1].slice(0, 100), company: match[2].slice(0, 100) };
}
