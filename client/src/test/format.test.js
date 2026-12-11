import { daysUntil, deadlineLabel, parseQuickAdd, toInputDate } from '../utils/format';
import validateApplication from '../utils/validateApplication';

describe('parseQuickAdd', () => {
  it('splits "Role at Company"', () => {
    expect(parseQuickAdd('Frontend Intern at Nimbus Labs')).toEqual({
      role: 'Frontend Intern',
      company: 'Nimbus Labs',
    });
  });

  it('supports "@" and extra spaces', () => {
    expect(parseQuickAdd('  SDE   @  Acme ')).toEqual({ role: 'SDE', company: 'Acme' });
  });

  it('treats text without "at" as the role', () => {
    expect(parseQuickAdd('Backend Intern')).toEqual({ role: 'Backend Intern' });
  });

  it('returns an empty object for empty input', () => {
    expect(parseQuickAdd('   ')).toEqual({});
  });
});

describe('date helpers', () => {
  const now = new Date(2026, 11, 10, 15, 0); // 10 Dec 2026, 3pm

  it('counts calendar days, ignoring the time of day', () => {
    expect(daysUntil(new Date(2026, 11, 12, 9, 0), now)).toBe(2);
    expect(daysUntil(new Date(2026, 11, 10, 23, 0), now)).toBe(0);
    expect(daysUntil(new Date(2026, 11, 8), now)).toBe(-2);
    expect(daysUntil(null, now)).toBeNull();
  });

  it('labels deadlines', () => {
    expect(deadlineLabel(new Date(2026, 11, 10), now)).toBe('Today');
    expect(deadlineLabel(new Date(2026, 11, 11), now)).toBe('Tomorrow');
    expect(deadlineLabel(new Date(2026, 11, 15), now)).toBe('in 5 days');
    expect(deadlineLabel(new Date(2026, 11, 7), now)).toBe('3 days ago');
  });

  it('formats dates for <input type="date">', () => {
    expect(toInputDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(toInputDate('')).toBe('');
    expect(toInputDate('not a date')).toBe('');
  });
});

describe('validateApplication', () => {
  it('requires company and role', () => {
    expect(validateApplication({ company: ' ', role: '' })).toEqual({
      company: 'Company is required',
      role: 'Role is required',
    });
  });

  it('checks the job link format', () => {
    expect(validateApplication({ company: 'A', role: 'B', jobUrl: 'acme.com' }).jobUrl).toBeDefined();
    expect(validateApplication({ company: 'A', role: 'B', jobUrl: 'https://acme.com/jobs/1' })).toEqual({});
  });
});
