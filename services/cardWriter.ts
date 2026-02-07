/**
 * Card Writer - Updates scheduling metadata in markdown files
 *
 * Handles writing updated scheduling info back to source files
 * without corrupting other content.
 */

import { Card, SchedulingInfo } from '../types/card';
import { SCHEDULING_REGEX } from '../utils/constants';
import { formatSchedulingComment } from './cardParser';

/**
 * Update a card's scheduling metadata in its source file content
 *
 * @param content - Original file content
 * @param card - Card with updated scheduling
 * @returns Updated file content
 */
export function updateCardInContent(
  content: string,
  card: Card,
  newScheduling: SchedulingInfo
): string {
  const lines = content.split('\n');

  // Find the line range for this card
  const startLine = card.lineStart;
  const endLine = Math.min(card.lineEnd, lines.length - 1);

  // Look for existing scheduling comment
  let schedulingLineIdx = -1;
  for (let i = startLine; i <= endLine + 1 && i < lines.length; i++) {
    if (lines[i].includes('<!--SR:')) {
      schedulingLineIdx = i;
      break;
    }
  }

  const newComment = formatSchedulingComment([newScheduling]);

  if (schedulingLineIdx !== -1) {
    // Replace existing scheduling comment
    lines[schedulingLineIdx] = lines[schedulingLineIdx].replace(
      SCHEDULING_REGEX,
      newComment
    );
  } else {
    // Append scheduling comment to the last line of the card
    const lastLineIdx = endLine;
    const lastLine = lines[lastLineIdx];

    // If it's an inline card, append to same line
    // If it's a multiline card, add on next line
    if (card.lineStart === card.lineEnd) {
      // Inline card - append to same line
      lines[lastLineIdx] = lastLine + newComment;
    } else {
      // Multiline card - add after the answer
      lines.splice(lastLineIdx + 1, 0, newComment);
    }
  }

  return lines.join('\n');
}

/**
 * Update multiple sibling cards (bidirectional or cloze) in content
 *
 * @param content - Original file content
 * @param cards - Array of sibling cards with their new scheduling
 * @returns Updated file content
 */
export function updateSiblingCardsInContent(
  content: string,
  cards: Array<{ card: Card; scheduling: SchedulingInfo }>
): string {
  if (cards.length === 0) return content;

  // Sort by siblingIdx to maintain order
  const sorted = [...cards].sort((a, b) => a.card.siblingIdx - b.card.siblingIdx);

  const lines = content.split('\n');
  const firstCard = sorted[0].card;

  // Build combined scheduling for all siblings
  const schedulingInfos = sorted.map((c) => c.scheduling);
  const newComment = formatSchedulingComment(schedulingInfos);

  // Find existing scheduling comment
  let schedulingLineIdx = -1;
  for (let i = firstCard.lineStart; i <= firstCard.lineEnd + 1 && i < lines.length; i++) {
    if (lines[i].includes('<!--SR:')) {
      schedulingLineIdx = i;
      break;
    }
  }

  if (schedulingLineIdx !== -1) {
    // Replace existing
    lines[schedulingLineIdx] = lines[schedulingLineIdx].replace(
      SCHEDULING_REGEX,
      newComment
    );
  } else {
    // Append new
    const lastLineIdx = firstCard.lineEnd;
    if (firstCard.lineStart === firstCard.lineEnd) {
      lines[lastLineIdx] = lines[lastLineIdx] + newComment;
    } else {
      lines.splice(lastLineIdx + 1, 0, newComment);
    }
  }

  return lines.join('\n');
}

/**
 * Batch update multiple cards in the same file
 * Groups by sibling cards and updates efficiently
 */
export function batchUpdateCardsInContent(
  content: string,
  updates: Array<{ card: Card; scheduling: SchedulingInfo }>
): string {
  // Group cards by their source location (lineStart)
  const groups = new Map<number, Array<{ card: Card; scheduling: SchedulingInfo }>>();

  for (const update of updates) {
    const key = update.card.lineStart;
    const existing = groups.get(key) || [];
    existing.push(update);
    groups.set(key, existing);
  }

  // Sort groups by line number descending (so line numbers don't shift)
  const sortedKeys = Array.from(groups.keys()).sort((a, b) => b - a);

  let result = content;
  for (const key of sortedKeys) {
    const groupUpdates = groups.get(key)!;
    result = updateSiblingCardsInContent(result, groupUpdates);
  }

  return result;
}
