/**
 * Date and time formatting utilities for financial ledger grouping and period filtering.
 * Formats according to user's local timezone.
 */

/**
 * Checks if a given ISO date string is today.
 */
export function isToday(isoString: string): boolean {
  const d = new Date(isoString);
  const now = new Date();
  return (
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear()
  );
}

/**
 * Checks if a given ISO date string was yesterday.
 */
export function isYesterday(isoString: string): boolean {
  const d = new Date(isoString);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return (
    d.getDate() === yesterday.getDate() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getFullYear() === yesterday.getFullYear()
  );
}

/**
 * Formats an ISO date into user-friendly ledger section headers:
 * - "Today"
 * - "Yesterday"
 * - "Mon, 03 Nov 2026"
 */
export function formatDateHeader(isoString: string): string {
  if (isToday(isoString)) {
    return 'Today';
  }
  if (isYesterday(isoString)) {
    return 'Yesterday';
  }

  const d = new Date(isoString);
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Formats time from ISO string, e.g. "09:41 PM"
 */
export function formatTime(isoString: string): string {
  const d = new Date(isoString);
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Formats a short date, e.g. "03 Nov"
 */
export function formatShortDate(isoString: string): string {
  const d = new Date(isoString);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}

/**
 * Formats a calendar date with year, e.g. "03 Nov 2026"
 */
export function formatCalendarDate(isoString: string): string {
  const d = new Date(isoString);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export type PeriodType = 'today' | 'this_week' | 'this_month' | 'last_month' | 'this_year' | 'all';

export interface PeriodBounds {
  start: string; // ISO 8601 string
  end: string;   // ISO 8601 string
  label: string;
}

/**
 * Calculates start and end ISO bounds for standard financial review periods.
 */
export function getPeriodBounds(period: PeriodType, referenceDate = new Date()): PeriodBounds {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();

  switch (period) {
    case 'today': {
      const start = new Date(year, month, referenceDate.getDate(), 0, 0, 0, 0);
      const end = new Date(year, month, referenceDate.getDate(), 23, 59, 59, 999);
      return { start: start.toISOString(), end: end.toISOString(), label: 'Today' };
    }
    case 'this_week': {
      const day = referenceDate.getDay();
      const diffToMonday = referenceDate.getDate() - day + (day === 0 ? -6 : 1);
      const start = new Date(year, month, diffToMonday, 0, 0, 0, 0);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);
      return { start: start.toISOString(), end: end.toISOString(), label: 'This Week' };
    }
    case 'this_month': {
      const start = new Date(year, month, 1, 0, 0, 0, 0);
      const end = new Date(year, month + 1, 0, 23, 59, 59, 999);
      const label = referenceDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      return { start: start.toISOString(), end: end.toISOString(), label };
    }
    case 'last_month': {
      const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
      const end = new Date(year, month, 0, 23, 59, 59, 999);
      const label = start.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      return { start: start.toISOString(), end: end.toISOString(), label };
    }
    case 'this_year': {
      const start = new Date(year, 0, 1, 0, 0, 0, 0);
      const end = new Date(year, 11, 31, 23, 59, 59, 999);
      return { start: start.toISOString(), end: end.toISOString(), label: `${year}` };
    }
    case 'all':
    default: {
      return {
        start: new Date(2000, 0, 1).toISOString(),
        end: new Date(2100, 11, 31).toISOString(),
        label: 'All Time',
      };
    }
  }
}
