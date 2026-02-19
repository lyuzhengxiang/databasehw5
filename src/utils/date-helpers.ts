// Date utility functions

/**
 * Generate date_key in YYYYMMDD format from a Date object
 */
export function generateDateKey(date: Date): number {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return parseInt(`${year}${month}${day}`);
}

/**
 * Get quarter from month (1-4)
 */
export function getQuarter(month: number): number {
  return Math.ceil(month / 3);
}

/**
 * Check if date is weekend (Saturday=6, Sunday=0)
 */
export function isWeekend(date: Date): number {
  const day = date.getDay();
  return (day === 0 || day === 6) ? 1 : 0;
}

/**
 * Get day of week (1-7, Monday=1)
 */
export function getDayOfWeek(date: Date): number {
  const day = date.getDay();
  return day === 0 ? 7 : day;
}

/**
 * Create a Date object from date_key (YYYYMMDD)
 */
export function dateKeyToDate(dateKey: number): Date {
  const str = String(dateKey);
  const year = parseInt(str.substring(0, 4));
  const month = parseInt(str.substring(4, 6)) - 1;
  const day = parseInt(str.substring(6, 8));
  return new Date(year, month, day);
}
