/**
 * Deck Store
 *
 * Manages decks and cards with persistence.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';
import { Card, Deck, ParsedCard, SchedulingInfo } from '../types/card';
import { CardType, SyncStatus } from '../types/enums';
import { parseCards, getParserOptions } from '../services/cardParser';
import { getFileProvider } from '../services/fileProvider/iCloudProvider';
import { getGlobalHistogram } from '../services/dueDateHistogram';
import { DEFAULT_SETTINGS } from '../services/settings';

interface DeckState {
  decks: Deck[];
  cards: Card[];
  isLoading: boolean;
  error: string | null;

  // Actions
  addDeck: (name: string, folderPath: string) => Promise<Deck>;
  removeDeck: (deckId: string) => void;
  scanDeck: (deckId: string) => Promise<void>;
  getDeckCards: (deckId: string) => Card[];
  getDueCards: (deckId?: string) => Card[];
  updateCard: (cardId: string, updates: Partial<Card>) => void;
  updateCardScheduling: (cardId: string, scheduling: SchedulingInfo) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useDeckStore = create<DeckState>()(
  persist(
    (set, get) => ({
      decks: [],
      cards: [],
      isLoading: false,
      error: null,

      addDeck: async (name: string, folderPath: string) => {
        const newDeck: Deck = {
          id: uuidv4(),
          name,
          folderPath,
          lastScanned: new Date(),
        };

        set((state) => ({
          decks: [...state.decks, newDeck],
        }));

        // Scan for cards
        await get().scanDeck(newDeck.id);

        return newDeck;
      },

      removeDeck: (deckId: string) => {
        set((state) => ({
          decks: state.decks.filter((d) => d.id !== deckId),
          cards: state.cards.filter((c) => {
            const deck = state.decks.find((d) => d.id === deckId);
            return !deck || !c.sourceFile.startsWith(deck.folderPath);
          }),
        }));
      },

      scanDeck: async (deckId: string) => {
        const { decks } = get();
        const deck = decks.find((d) => d.id === deckId);
        if (!deck) return;

        set({ isLoading: true, error: null });

        try {
          console.log('[ScanDeck] Scanning folder:', deck.folderPath);
          const fileProvider = getFileProvider();
          const markdownFiles = await fileProvider.listMarkdownFiles(deck.folderPath);
          console.log('[ScanDeck] Found markdown files:', markdownFiles.length);
          console.log('[ScanDeck] Files:', markdownFiles.map(f => f.name));
          const parserOptions = getParserOptions(DEFAULT_SETTINGS);

          const newCards: Card[] = [];
          const histogram = getGlobalHistogram();

          for (const file of markdownFiles) {
            try {
              const content = await fileProvider.readFile(file.path);
              console.log('[ScanDeck] Reading file:', file.name, 'length:', content.length);
              const parsedCards = parseCards(content, parserOptions);
              console.log('[ScanDeck] Parsed cards from', file.name, ':', parsedCards.length);

              for (const parsed of parsedCards) {
                const card = parsedCardToCard(parsed, file.path);
                console.log('[ScanDeck] Card:', card.question.substring(0, 50), 'due:', card.dueDate);
                newCards.push(card);

                // Update histogram
                if (card.dueDate) {
                  histogram.increment(card.dueDate);
                }
              }
            } catch (err) {
              console.warn(`Failed to parse ${file.path}:`, err);
            }
          }

          // Update cards (remove old cards from this deck, add new ones)
          console.log('[ScanDeck] Total new cards parsed:', newCards.length);
          set((state) => {
            const otherCards = state.cards.filter(
              (c) => !c.sourceFile.startsWith(deck.folderPath)
            );
            console.log('[ScanDeck] Other cards kept:', otherCards.length, 'New cards:', newCards.length);
            return {
              cards: [...otherCards, ...newCards],
              isLoading: false,
            };
          });

          // Update deck's lastScanned
          set((state) => ({
            decks: state.decks.map((d) =>
              d.id === deckId ? { ...d, lastScanned: new Date() } : d
            ),
          }));
        } catch (err) {
          set({
            isLoading: false,
            error: err instanceof Error ? err.message : 'Failed to scan deck',
          });
        }
      },

      getDeckCards: (deckId: string) => {
        const { decks, cards } = get();
        const deck = decks.find((d) => d.id === deckId);
        if (!deck) return [];

        return cards.filter((c) => c.sourceFile.startsWith(deck.folderPath));
      },

      getDueCards: (deckId?: string) => {
        const { cards, decks } = get();
        const now = new Date();
        console.log('[GetDueCards] Total cards in store:', cards.length, 'now:', now.toISOString());

        let filteredCards = cards;
        if (deckId) {
          const deck = decks.find((d) => d.id === deckId);
          if (deck) {
            filteredCards = cards.filter((c) => c.sourceFile.startsWith(deck.folderPath));
          }
        }

        const dueCards = filteredCards.filter((c) => {
          if (!c.dueDate) return true; // New cards are due
          return c.dueDate <= now;
        });
        console.log('[GetDueCards] Due cards:', dueCards.length);
        return dueCards;
      },

      updateCard: (cardId: string, updates: Partial<Card>) => {
        set((state) => ({
          cards: state.cards.map((c) =>
            c.id === cardId ? { ...c, ...updates, lastModified: new Date() } : c
          ),
        }));
      },

      updateCardScheduling: (cardId: string, scheduling: SchedulingInfo) => {
        const histogram = getGlobalHistogram();

        set((state) => {
          const card = state.cards.find((c) => c.id === cardId);
          if (card && card.dueDate) {
            histogram.decrement(card.dueDate);
          }
          if (scheduling.dueDate) {
            histogram.increment(scheduling.dueDate);
          }

          return {
            cards: state.cards.map((c) =>
              c.id === cardId
                ? {
                    ...c,
                    dueDate: scheduling.dueDate,
                    interval: scheduling.interval,
                    ease: scheduling.ease,
                    reviewCount: c.reviewCount + 1,
                    syncStatus: SyncStatus.Pending,
                    lastModified: new Date(),
                  }
                : c
            ),
          };
        });
      },

      setLoading: (loading: boolean) => set({ isLoading: loading }),
      setError: (error: string | null) => set({ error }),
    }),
    {
      name: 'flashcard-decks',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        decks: state.decks,
        cards: state.cards.map((c) => ({
          ...c,
          dueDate: c.dueDate?.toISOString(),
          lastModified: c.lastModified?.toISOString(),
        })),
      }),
      onRehydrateStorage: () => (state) => {
        // Rehydrate dates
        if (state?.cards) {
          state.cards = state.cards.map((c: any) => ({
            ...c,
            dueDate: c.dueDate ? new Date(c.dueDate) : null,
            lastModified: c.lastModified ? new Date(c.lastModified) : new Date(),
          }));

          // Rebuild histogram
          const histogram = getGlobalHistogram();
          histogram.clear();
          for (const card of state.cards) {
            if (card.dueDate) {
              histogram.increment(card.dueDate);
            }
          }
        }
      },
    }
  )
);

/**
 * Convert a parsed card to a full Card object
 */
function parsedCardToCard(parsed: ParsedCard, sourceFile: string): Card {
  return {
    id: uuidv4(),
    question: parsed.question,
    answer: parsed.answer,
    sourceFile,
    lineStart: parsed.firstLineNum,
    lineEnd: parsed.lastLineNum,
    dueDate: parsed.scheduling?.dueDate ?? null,
    interval: parsed.scheduling?.interval ?? 0,
    ease: parsed.scheduling?.ease ?? DEFAULT_SETTINGS.baseEase,
    delayedBeforeReviewMs: 0,
    cardType: parsed.cardType,
    siblingIdx: parsed.siblingIdx,
    reviewCount: parsed.scheduling ? 1 : 0,
    syncStatus: SyncStatus.Synced,
    lastModified: new Date(),
  };
}
