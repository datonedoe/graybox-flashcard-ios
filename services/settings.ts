/**
 * Settings matching Obsidian SR plugin defaults
 * Source: src/settings.ts
 */

export interface SRSettings {
  // Algorithm settings
  baseEase: number;
  lapsesIntervalChange: number;
  easyBonus: number;
  maximumInterval: number;
  loadBalance: boolean;

  // Parser settings
  singleLineCardSeparator: string;
  singleLineReversedCardSeparator: string;
  multilineCardSeparator: string;
  multilineReversedCardSeparator: string;
  multilineCardEndMarker: string;

  // Cloze settings
  convertHighlightsToClozes: boolean;
  convertCurlyBracketsToClozes: boolean;
}

export const DEFAULT_SETTINGS: SRSettings = {
  // Algorithm - exact values from Obsidian SR
  baseEase: 250,
  lapsesIntervalChange: 0.5,
  easyBonus: 1.3,
  maximumInterval: 36525, // ~100 years
  loadBalance: true,

  // Parser - exact values from Obsidian SR
  singleLineCardSeparator: '::',
  singleLineReversedCardSeparator: ':::',
  multilineCardSeparator: '?',
  multilineReversedCardSeparator: '??',
  multilineCardEndMarker: '',

  // Cloze
  convertHighlightsToClozes: true,
  convertCurlyBracketsToClozes: false,
};

// Algorithm constants
export const INITIAL_INTERVAL = 1.0;
export const MINIMUM_EASE = 130;
