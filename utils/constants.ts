/**
 * Constants matching Obsidian SR plugin
 * Source: src/constants.ts and src/settings.ts
 */

// Time constants
export const TICKS_PER_DAY = 24 * 60 * 60 * 1000;

// Date format for scheduling comments
export const DATE_FORMAT = 'yyyy-MM-dd';

// Dummy date for new/unreviewed cards
export const DUMMY_DATE_STR = '2000-01-01';

// Scheduling comment regex
// Matches: <!--SR:!2026-01-25,5,250--> or <!--SR:!2026-01-25,5,250!2026-01-28,10,270-->
export const SCHEDULING_REGEX = /<!--SR:((?:!\d{4}-\d{2}-\d{2},\d+(?:\.\d+)?,\d+)+)-->/;

// Single entry regex for extracting individual card schedules
export const SCHEDULE_ENTRY_REGEX = /!(\d{4}-\d{2}-\d{2}),(\d+(?:\.\d+)?),(\d+)/g;

// Card separator defaults
export const DEFAULT_SEPARATORS = {
  singleLine: '::',
  singleLineReversed: ':::',
  multiLine: '?',
  multiLineReversed: '??',
};

// Cloze patterns (simplified - the plugin uses clozecraft library)
export const DEFAULT_CLOZE_PATTERNS = {
  highlight: /==([^=]+)==/g,
  curly: /\{\{([^}]+)\}\}/g,
};
