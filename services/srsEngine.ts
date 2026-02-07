/**
 * SM-2-OSR Algorithm Implementation
 * Exact replication of Obsidian Spaced Repetition plugin
 *
 * Source: https://github.com/st3v3nmw/obsidian-spaced-repetition
 * - src/algorithms/osr/note-scheduling.ts (osrSchedule function)
 * - src/algorithms/osr/srs-algorithm-osr.ts (cardGetResetSchedule, cardGetNewSchedule)
 */

import { addDays } from 'date-fns';
import { ReviewResponse } from '../types/enums';
import { ScheduleResult } from '../types/card';
import { TICKS_PER_DAY } from '../utils/constants';
import { SRSettings, DEFAULT_SETTINGS, INITIAL_INTERVAL, MINIMUM_EASE } from './settings';
import { DueDateHistogram } from './dueDateHistogram';

/**
 * Main scheduling function - exact replication of osrSchedule()
 *
 * @param response - User's review response
 * @param originalInterval - Current interval in days
 * @param ease - Current ease factor
 * @param delayedBeforeReviewMs - How overdue the card was in milliseconds
 * @param settings - Algorithm settings
 * @param dueDateHistogram - For load balancing (optional)
 */
export function osrSchedule(
  response: ReviewResponse,
  originalInterval: number,
  ease: number,
  delayedBeforeReviewMs: number,
  settings: SRSettings = DEFAULT_SETTINGS,
  dueDateHistogram?: DueDateHistogram
): ScheduleResult {
  // Convert delay to days
  const delayedBeforeReviewDays = Math.max(
    0,
    Math.floor(delayedBeforeReviewMs / TICKS_PER_DAY)
  );

  let interval = originalInterval;

  // Handle Reset (Again) separately - complete reset
  if (response === ReviewResponse.Reset) {
    return {
      interval: INITIAL_INTERVAL,
      ease: settings.baseEase,
      dueDate: addDays(new Date(), INITIAL_INTERVAL),
    };
  }

  // Calculate new interval and ease based on response
  if (response === ReviewResponse.Easy) {
    ease += 20;
    interval = ((interval + delayedBeforeReviewDays) * ease) / 100;
    interval *= settings.easyBonus;
  } else if (response === ReviewResponse.Good) {
    interval = ((interval + delayedBeforeReviewDays / 2) * ease) / 100;
  } else if (response === ReviewResponse.Hard) {
    ease = Math.max(MINIMUM_EASE, ease - 20);
    interval = Math.max(
      1,
      (interval + delayedBeforeReviewDays / 4) * settings.lapsesIntervalChange
    );
  }

  // Load balancing: find least-used day within fuzz window
  if (settings.loadBalance && dueDateHistogram && interval > 7) {
    interval = Math.round(interval);
    let fuzz: number;

    if (interval <= 21) {
      // 3 day window: day - 1 <= x <= day + 1
      fuzz = 1;
    } else if (interval <= 180) {
      // Up to a week window: day - 3 <= x <= day + 3
      fuzz = Math.min(3, Math.floor(interval * 0.05));
    } else {
      // Up to a 2 weeks window: day - 7 <= x <= day + 7
      fuzz = Math.min(7, Math.floor(interval * 0.025));
    }

    interval = dueDateHistogram.findLeastUsedIntervalOverRange(interval, fuzz);
  }

  // Apply maximum interval limit
  interval = Math.min(interval, settings.maximumInterval);

  // Round to 1 decimal place
  interval = Math.round(interval * 10) / 10;

  return {
    interval,
    ease,
    dueDate: addDays(new Date(), Math.round(interval)),
  };
}

/**
 * Get schedule for a new card (first review)
 *
 * Source: cardGetNewSchedule() in srs-algorithm-osr.ts
 */
export function getNewCardSchedule(
  response: ReviewResponse,
  settings: SRSettings = DEFAULT_SETTINGS,
  dueDateHistogram?: DueDateHistogram
): ScheduleResult {
  const initialEase = settings.baseEase;
  const delayBeforeReview = 0;

  return osrSchedule(
    response,
    INITIAL_INTERVAL,
    initialEase,
    delayBeforeReview,
    settings,
    dueDateHistogram
  );
}

/**
 * Get reset schedule (for Reset/Again response on existing card)
 *
 * Source: cardGetResetSchedule() in srs-algorithm-osr.ts
 */
export function getResetSchedule(settings: SRSettings = DEFAULT_SETTINGS): ScheduleResult {
  return {
    interval: INITIAL_INTERVAL,
    ease: settings.baseEase,
    dueDate: addDays(new Date(), INITIAL_INTERVAL),
  };
}

/**
 * Calculate updated schedule for an existing card
 *
 * Source: cardCalcUpdatedSchedule() in srs-algorithm-osr.ts
 */
export function calcUpdatedSchedule(
  response: ReviewResponse,
  currentInterval: number,
  currentEase: number,
  delayedBeforeReviewMs: number,
  settings: SRSettings = DEFAULT_SETTINGS,
  dueDateHistogram?: DueDateHistogram
): ScheduleResult {
  return osrSchedule(
    response,
    currentInterval,
    currentEase,
    delayedBeforeReviewMs,
    settings,
    dueDateHistogram
  );
}

/**
 * Format interval for display (e.g., "5 days", "2.3 months", "1.5 years")
 *
 * Source: textInterval() in note-scheduling.ts
 */
export function formatInterval(interval: number | undefined): string {
  if (interval === undefined || interval === null) {
    return 'New';
  }

  const months = Math.round((interval / 30.4375) * 10) / 10;
  const years = Math.round((interval / 365.25) * 10) / 10;

  if (months < 1.0) {
    return `${Math.round(interval)}d`;
  } else if (years < 1.0) {
    return `${months}mo`;
  } else {
    return `${years}y`;
  }
}

/**
 * Calculate the delay before review in milliseconds
 * (How overdue the card was when reviewed)
 */
export function calculateDelayBeforeReview(dueDate: Date | null): number {
  if (!dueDate) {
    return 0;
  }

  const now = new Date();
  const delayMs = now.getTime() - dueDate.getTime();

  return Math.max(0, delayMs);
}
