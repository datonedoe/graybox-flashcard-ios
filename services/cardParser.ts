/**
 * Card Parser - Extracts flashcards from markdown
 *
 * Exact replication of Obsidian SR plugin parser
 * Source: src/parser.ts
 */

import { parse as parseDate } from 'date-fns';
import { CardType } from '../types/enums';
import { ParsedCard, SchedulingInfo } from '../types/card';
import { SRSettings, DEFAULT_SETTINGS } from './settings';
import { DUMMY_DATE_STR, SCHEDULING_REGEX, SCHEDULE_ENTRY_REGEX } from '../utils/constants';

export interface ParserOptions {
  singleLineCardSeparator: string;
  singleLineReversedCardSeparator: string;
  multilineCardSeparator: string;
  multilineReversedCardSeparator: string;
  multilineCardEndMarker: string;
  convertHighlightsToClozes: boolean;
  convertCurlyBracketsToClozes: boolean;
}

export function getParserOptions(settings: SRSettings = DEFAULT_SETTINGS): ParserOptions {
  return {
    singleLineCardSeparator: settings.singleLineCardSeparator,
    singleLineReversedCardSeparator: settings.singleLineReversedCardSeparator,
    multilineCardSeparator: settings.multilineCardSeparator,
    multilineReversedCardSeparator: settings.multilineReversedCardSeparator,
    multilineCardEndMarker: settings.multilineCardEndMarker,
    convertHighlightsToClozes: settings.convertHighlightsToClozes,
    convertCurlyBracketsToClozes: settings.convertCurlyBracketsToClozes,
  };
}

/**
 * Check if a marker is inside an inline code block
 */
function markerInsideCodeBlock(text: string, marker: string, markerIndex: number): boolean {
  let goingBack = markerIndex - 1;
  let goingForward = markerIndex + marker.length;
  let backTicksBefore = 0;
  let backTicksAfter = 0;

  while (goingBack >= 0) {
    if (text[goingBack] === '`') backTicksBefore++;
    goingBack--;
  }

  while (goingForward < text.length) {
    if (text[goingForward] === '`') backTicksAfter++;
    goingForward++;
  }

  // If there's an odd number of backticks before and after,
  // the marker is inside an inline code block
  return backTicksBefore % 2 === 1 && backTicksAfter % 2 === 1;
}

/**
 * Check if a line contains an inline card marker (not inside code)
 */
function hasInlineMarker(text: string, marker: string): boolean {
  if (marker.length === 0) return false;

  const markerIdx = text.indexOf(marker);
  if (markerIdx === -1) return false;

  return !markerInsideCodeBlock(text, marker, markerIdx);
}

/**
 * Parse scheduling metadata from HTML comment
 * Format: <!--SR:!YYYY-MM-DD,interval,ease-->
 * Or multiple: <!--SR:!date1,int1,ease1!date2,int2,ease2-->
 */
export function parseSchedulingComment(text: string): SchedulingInfo[] {
  const match = text.match(SCHEDULING_REGEX);
  if (!match) return [];

  const results: SchedulingInfo[] = [];
  const content = match[1]; // The content between <!--SR: and -->

  // Reset regex lastIndex
  const entryRegex = new RegExp(SCHEDULE_ENTRY_REGEX.source, 'g');
  let entryMatch;

  while ((entryMatch = entryRegex.exec(content)) !== null) {
    const dateStr = entryMatch[1];
    const intervalStr = entryMatch[2];
    const easeStr = entryMatch[3];

    const isNew = dateStr === DUMMY_DATE_STR;
    const dueDate = isNew ? null : parseDate(dateStr, 'yyyy-MM-dd', new Date());
    const interval = parseFloat(intervalStr);
    const ease = parseInt(easeStr, 10);

    results.push({ dueDate, interval, ease });
  }

  return results;
}

/**
 * Format scheduling info as HTML comment
 */
export function formatSchedulingComment(cards: SchedulingInfo[]): string {
  const entries = cards.map((card) => {
    const dateStr =
      card.dueDate === null
        ? DUMMY_DATE_STR
        : `${card.dueDate.getFullYear()}-${String(card.dueDate.getMonth() + 1).padStart(2, '0')}-${String(card.dueDate.getDate()).padStart(2, '0')}`;
    return `!${dateStr},${Math.round(card.interval)},${card.ease}`;
  });
  return `<!--SR:${entries.join('')}-->`;
}

/**
 * Check if a line is a cloze deletion
 */
function isCloze(line: string, options: ParserOptions): boolean {
  if (options.convertHighlightsToClozes && /==[^=]+==/g.test(line)) {
    return true;
  }
  if (options.convertCurlyBracketsToClozes && /\{\{[^}]+\}\}/g.test(line)) {
    return true;
  }
  return false;
}

/**
 * Extract cloze deletions from a line
 */
function extractClozes(line: string, options: ParserOptions): string[] {
  const clozes: string[] = [];

  if (options.convertHighlightsToClozes) {
    const highlightMatches = line.matchAll(/==([^=]+)==/g);
    for (const match of highlightMatches) {
      clozes.push(match[1]);
    }
  }

  if (options.convertCurlyBracketsToClozes) {
    const curlyMatches = line.matchAll(/\{\{([^}]+)\}\}/g);
    for (const match of curlyMatches) {
      clozes.push(match[1]);
    }
  }

  return clozes;
}

/**
 * Parse cards from markdown text
 *
 * @param text - Markdown content
 * @param options - Parser options
 * @returns Array of parsed cards
 */
export function parseCards(
  text: string,
  options: ParserOptions = getParserOptions()
): ParsedCard[] {
  const cards: ParsedCard[] = [];

  // Sort inline separators by length (longest first to match ::: before ::)
  const inlineSeparators = [
    { separator: options.singleLineReversedCardSeparator, type: CardType.SingleLineReversed },
    { separator: options.singleLineCardSeparator, type: CardType.SingleLineBasic },
  ].filter((s) => s.separator.length > 0);

  let cardText = '';
  let cardType: CardType | null = null;
  let firstLineNo = 0;
  let lastLineNo = 0;

  const lines = text.replace(/\r\n/g, '\n').split('\n');

  for (let i = 0; i < lines.length; i++) {
    const currentLine = lines[i];
    const currentTrimmed = currentLine.trim();

    // Skip HTML comments (except scheduling comments)
    if (currentLine.startsWith('<!--') && !currentLine.startsWith('<!--SR:')) {
      while (i + 1 < lines.length && !currentLine.includes('-->')) {
        i++;
      }
      continue;
    }

    // Check for end of card
    const isEmptyLine = currentTrimmed.length === 0;
    const hasMultilineEndMarker =
      options.multilineCardEndMarker && currentTrimmed === options.multilineCardEndMarker;

    if (
      (isEmptyLine && !options.multilineCardEndMarker) ||
      (isEmptyLine && cardType === null) ||
      hasMultilineEndMarker
    ) {
      if (cardType) {
        // Save the card
        lastLineNo = i - 1;
        const parsed = processCard(cardType, cardText.trimEnd(), firstLineNo, lastLineNo, options);
        cards.push(...parsed);
        cardType = null;
      }

      cardText = '';
      firstLineNo = i + 1;
      continue;
    }

    // Update card text
    if (cardText.length > 0) {
      cardText += '\n';
    }
    cardText += currentLine.trimEnd();

    // Check for inline card separators
    for (const { separator, type } of inlineSeparators) {
      if (hasInlineMarker(currentLine, separator)) {
        cardType = type;
        break;
      }
    }

    // Handle inline cards immediately
    if (cardType === CardType.SingleLineBasic || cardType === CardType.SingleLineReversed) {
      cardText = currentLine;
      firstLineNo = i;

      // Check for scheduling comment on next line
      if (i + 1 < lines.length && lines[i + 1].startsWith('<!--SR:')) {
        cardText += '\n' + lines[i + 1];
        i++;
      }

      lastLineNo = i;
      const parsed = processCard(cardType, cardText, firstLineNo, lastLineNo, options);
      cards.push(...parsed);

      cardType = null;
      cardText = '';
    } else if (currentTrimmed === options.multilineCardSeparator) {
      // Multi-line basic card
      if (cardText.length > 1) {
        cardType = CardType.MultiLineBasic;
      }
    } else if (currentTrimmed === options.multilineReversedCardSeparator) {
      // Multi-line reversed card
      if (cardText.length > 1) {
        cardType = CardType.MultiLineReversed;
      }
    } else if (currentLine.startsWith('```') || currentLine.startsWith('~~~')) {
      // Handle code blocks
      const codeBlockClose = currentLine.match(/`+|~+/)?.[0] || '```';
      while (i + 1 < lines.length && !lines[i + 1].startsWith(codeBlockClose)) {
        i++;
        cardText += '\n' + lines[i];
      }
      if (i + 1 < lines.length) {
        cardText += '\n' + codeBlockClose;
        i++;
      }
    } else if (cardType === null && isCloze(currentLine, options)) {
      // Cloze card
      cardType = CardType.Cloze;
    }
  }

  // Handle remaining card at end of file
  if (cardType && cardText) {
    lastLineNo = lines.length - 1;
    const parsed = processCard(cardType, cardText.trimEnd(), firstLineNo, lastLineNo, options);
    cards.push(...parsed);
  }

  return cards;
}

/**
 * Process a card and extract question/answer
 */
function processCard(
  cardType: CardType,
  text: string,
  firstLineNo: number,
  lastLineNo: number,
  options: ParserOptions
): ParsedCard[] {
  const results: ParsedCard[] = [];
  const scheduling = parseSchedulingComment(text);

  // Remove scheduling comment from text for Q/A extraction
  const cleanText = text.replace(SCHEDULING_REGEX, '').trim();

  switch (cardType) {
    case CardType.SingleLineBasic: {
      const parts = splitBySeparator(cleanText, options.singleLineCardSeparator);
      if (parts.length >= 2) {
        results.push({
          cardType,
          text,
          question: parts[0].trim(),
          answer: parts.slice(1).join(options.singleLineCardSeparator).trim(),
          firstLineNum: firstLineNo,
          lastLineNum: lastLineNo,
          siblingIdx: 0,
          scheduling: scheduling[0] || null,
        });
      }
      break;
    }

    case CardType.SingleLineReversed: {
      const parts = splitBySeparator(cleanText, options.singleLineReversedCardSeparator);
      if (parts.length >= 2) {
        const q = parts[0].trim();
        const a = parts.slice(1).join(options.singleLineReversedCardSeparator).trim();

        // Forward card
        results.push({
          cardType,
          text,
          question: q,
          answer: a,
          firstLineNum: firstLineNo,
          lastLineNum: lastLineNo,
          siblingIdx: 0,
          scheduling: scheduling[0] || null,
        });

        // Reverse card
        results.push({
          cardType,
          text,
          question: a,
          answer: q,
          firstLineNum: firstLineNo,
          lastLineNum: lastLineNo,
          siblingIdx: 1,
          scheduling: scheduling[1] || null,
        });
      }
      break;
    }

    case CardType.MultiLineBasic: {
      const parts = cleanText.split('\n' + options.multilineCardSeparator + '\n');
      if (parts.length >= 2) {
        results.push({
          cardType,
          text,
          question: parts[0].trim(),
          answer: parts.slice(1).join('\n' + options.multilineCardSeparator + '\n').trim(),
          firstLineNum: firstLineNo,
          lastLineNum: lastLineNo,
          siblingIdx: 0,
          scheduling: scheduling[0] || null,
        });
      }
      break;
    }

    case CardType.MultiLineReversed: {
      const parts = cleanText.split('\n' + options.multilineReversedCardSeparator + '\n');
      if (parts.length >= 2) {
        const q = parts[0].trim();
        const a = parts.slice(1).join('\n' + options.multilineReversedCardSeparator + '\n').trim();

        results.push({
          cardType,
          text,
          question: q,
          answer: a,
          firstLineNum: firstLineNo,
          lastLineNum: lastLineNo,
          siblingIdx: 0,
          scheduling: scheduling[0] || null,
        });

        results.push({
          cardType,
          text,
          question: a,
          answer: q,
          firstLineNum: firstLineNo,
          lastLineNum: lastLineNo,
          siblingIdx: 1,
          scheduling: scheduling[1] || null,
        });
      }
      break;
    }

    case CardType.Cloze: {
      const clozes = extractClozes(cleanText, options);
      clozes.forEach((cloze, idx) => {
        // Create question by replacing this cloze with [...]
        let question = cleanText;
        if (options.convertHighlightsToClozes) {
          question = question.replace(`==${cloze}==`, '[...]');
        }
        if (options.convertCurlyBracketsToClozes) {
          question = question.replace(`{{${cloze}}}`, '[...]');
        }

        results.push({
          cardType,
          text,
          question: question.trim(),
          answer: cloze,
          firstLineNum: firstLineNo,
          lastLineNum: lastLineNo,
          siblingIdx: idx,
          scheduling: scheduling[idx] || null,
        });
      });
      break;
    }
  }

  return results;
}

/**
 * Split text by separator (only first occurrence for basic cards)
 */
function splitBySeparator(text: string, separator: string): string[] {
  const idx = text.indexOf(separator);
  if (idx === -1) return [text];
  return [text.substring(0, idx), text.substring(idx + separator.length)];
}
