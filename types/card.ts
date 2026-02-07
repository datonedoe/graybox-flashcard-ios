import { CardType, SyncStatus } from './enums';

/**
 * Scheduling information for a card
 */
export interface SchedulingInfo {
  dueDate: Date | null; // null for new/unreviewed cards
  interval: number; // Days until next review
  ease: number; // Ease factor (130-400+)
}

/**
 * A single flashcard
 */
export interface Card {
  id: string;

  // Content
  question: string;
  answer: string;

  // Source tracking
  sourceFile: string; // Relative path from vault root
  lineStart: number; // 0-indexed
  lineEnd: number;

  // Scheduling (matches Obsidian SR format)
  dueDate: Date | null;
  interval: number;
  ease: number;
  delayedBeforeReviewMs: number; // How overdue when last reviewed

  // Metadata
  cardType: CardType;
  siblingIdx: number; // For multi-card questions (bidirectional, cloze)
  reviewCount: number;

  // Sync
  syncStatus: SyncStatus;
  lastModified: Date;
}

/**
 * A deck of flashcards (corresponds to a folder)
 */
export interface Deck {
  id: string;
  name: string;
  folderPath: string; // Absolute path to folder
  bookmarkData?: string; // For persistent iCloud access
  lastScanned: Date;
}

/**
 * Parsed card from markdown before being stored
 */
export interface ParsedCard {
  cardType: CardType;
  text: string; // Full card text including Q and A
  question: string;
  answer: string;
  firstLineNum: number; // 0-indexed
  lastLineNum: number;
  siblingIdx: number;
  scheduling: SchedulingInfo | null;
}

/**
 * Result of scheduling calculation
 */
export interface ScheduleResult {
  interval: number;
  ease: number;
  dueDate: Date;
}
