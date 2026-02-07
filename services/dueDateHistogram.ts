/**
 * Due Date Histogram for Load Balancing
 *
 * Tracks how many cards are due on each day to distribute reviews evenly.
 * Source: src/due-date-histogram.ts
 */

import { format, addDays, differenceInDays } from 'date-fns';

export class DueDateHistogram {
  private histogram: Map<string, number>;
  private baseDate: Date;

  constructor() {
    this.histogram = new Map();
    this.baseDate = new Date();
    this.baseDate.setHours(0, 0, 0, 0);
  }

  /**
   * Get the date key for a given date
   */
  private getDateKey(date: Date): string {
    return format(date, 'yyyy-MM-dd');
  }

  /**
   * Get the date key for a given interval from today
   */
  private getIntervalKey(interval: number): string {
    const date = addDays(this.baseDate, Math.round(interval));
    return this.getDateKey(date);
  }

  /**
   * Increment the count for a specific date
   */
  increment(date: Date): void {
    const key = this.getDateKey(date);
    const current = this.histogram.get(key) || 0;
    this.histogram.set(key, current + 1);
  }

  /**
   * Decrement the count for a specific date
   */
  decrement(date: Date): void {
    const key = this.getDateKey(date);
    const current = this.histogram.get(key) || 0;
    if (current > 0) {
      this.histogram.set(key, current - 1);
    }
  }

  /**
   * Get the count for a specific interval (days from today)
   */
  getCount(interval: number): number {
    const key = this.getIntervalKey(interval);
    return this.histogram.get(key) || 0;
  }

  /**
   * Find the least used interval within the given range
   *
   * Source: findLeastUsedIntervalOverRange() in due-date-histogram.ts
   *
   * @param interval - Target interval in days
   * @param fuzz - Fuzz range (±fuzz days)
   * @returns The interval with the fewest cards due
   */
  findLeastUsedIntervalOverRange(interval: number, fuzz: number): number {
    const minInterval = Math.max(1, interval - fuzz);
    const maxInterval = interval + fuzz;

    let bestInterval = interval;
    let minCount = this.getCount(interval);

    for (let i = minInterval; i <= maxInterval; i++) {
      const count = this.getCount(i);
      if (count < minCount) {
        minCount = count;
        bestInterval = i;
      }
    }

    return bestInterval;
  }

  /**
   * Build histogram from a list of due dates
   */
  buildFromDueDates(dueDates: Date[]): void {
    this.histogram.clear();

    for (const date of dueDates) {
      this.increment(date);
    }
  }

  /**
   * Update histogram when a card's due date changes
   */
  updateCardDueDate(oldDate: Date | null, newDate: Date): void {
    if (oldDate) {
      this.decrement(oldDate);
    }
    this.increment(newDate);
  }

  /**
   * Get total number of cards tracked
   */
  getTotalCount(): number {
    let total = 0;
    for (const count of this.histogram.values()) {
      total += count;
    }
    return total;
  }

  /**
   * Get counts for the next N days (for stats display)
   */
  getForecast(days: number): Array<{ date: Date; count: number }> {
    const forecast: Array<{ date: Date; count: number }> = [];

    for (let i = 0; i < days; i++) {
      const date = addDays(this.baseDate, i);
      const key = this.getDateKey(date);
      forecast.push({
        date,
        count: this.histogram.get(key) || 0,
      });
    }

    return forecast;
  }

  /**
   * Clear all data
   */
  clear(): void {
    this.histogram.clear();
    this.baseDate = new Date();
    this.baseDate.setHours(0, 0, 0, 0);
  }
}

// Singleton instance for app-wide use
let globalHistogram: DueDateHistogram | null = null;

export function getGlobalHistogram(): DueDateHistogram {
  if (!globalHistogram) {
    globalHistogram = new DueDateHistogram();
  }
  return globalHistogram;
}

export function resetGlobalHistogram(): void {
  globalHistogram = null;
}
