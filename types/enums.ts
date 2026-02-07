/**
 * Review response types - matches Obsidian SR plugin exactly
 * Source: src/algorithms/base/repetition-item.ts
 */
export enum ReviewResponse {
  Easy = 'Easy',
  Good = 'Good',
  Hard = 'Hard',
  Reset = 'Reset', // Called "Again" in UI
}

/**
 * Card types based on parsing format
 * Source: src/question.ts
 */
export enum CardType {
  SingleLineBasic = 'SingleLineBasic',
  SingleLineReversed = 'SingleLineReversed',
  MultiLineBasic = 'MultiLineBasic',
  MultiLineReversed = 'MultiLineReversed',
  Cloze = 'Cloze',
}

/**
 * Card sync status for offline support
 */
export enum SyncStatus {
  Synced = 'synced',
  Pending = 'pending',
  Failed = 'failed',
}
