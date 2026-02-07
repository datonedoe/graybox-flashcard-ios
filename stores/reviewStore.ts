/**
 * Review Store
 *
 * Manages the current review session state.
 */

import { create } from 'zustand';
import { Card, SchedulingInfo } from '../types/card';
import { ReviewResponse } from '../types/enums';
import {
  calcUpdatedSchedule,
  getNewCardSchedule,
  calculateDelayBeforeReview,
} from '../services/srsEngine';
import { getGlobalHistogram } from '../services/dueDateHistogram';
import { useDeckStore } from './deckStore';
import { useSettingsStore } from './settingsStore';

interface ReviewState {
  // Session state
  sessionCards: Card[];
  currentIndex: number;
  showingAnswer: boolean;
  reviewedCount: number;

  // Actions
  startSession: (cards: Card[]) => void;
  showAnswer: () => void;
  submitResponse: (response: ReviewResponse) => void;
  endSession: () => void;

  // Getters (computed as functions)
  getCurrentCard: () => Card | null;
  getRemainingCount: () => number;
  getProgress: () => number;
  isSessionComplete: () => boolean;
}

export const useReviewStore = create<ReviewState>((set, get) => ({
  sessionCards: [],
  currentIndex: 0,
  showingAnswer: false,
  reviewedCount: 0,

  startSession: (cards: Card[]) => {
    // Shuffle cards
    const shuffled = [...cards].sort(() => Math.random() - 0.5);

    set({
      sessionCards: shuffled,
      currentIndex: 0,
      showingAnswer: false,
      reviewedCount: 0,
    });
  },

  showAnswer: () => {
    set({ showingAnswer: true });
  },

  submitResponse: (response: ReviewResponse) => {
    const { sessionCards, currentIndex } = get();
    const currentCard = sessionCards[currentIndex];
    if (!currentCard) return;

    const settings = useSettingsStore.getState().settings;
    const histogram = getGlobalHistogram();

    // Calculate new scheduling
    let newScheduling: SchedulingInfo;

    if (currentCard.reviewCount === 0) {
      // New card
      const result = getNewCardSchedule(response, settings, histogram);
      newScheduling = {
        dueDate: result.dueDate,
        interval: result.interval,
        ease: result.ease,
      };
    } else {
      // Existing card
      const delayMs = calculateDelayBeforeReview(currentCard.dueDate);
      const result = calcUpdatedSchedule(
        response,
        currentCard.interval,
        currentCard.ease,
        delayMs,
        settings,
        histogram
      );
      newScheduling = {
        dueDate: result.dueDate,
        interval: result.interval,
        ease: result.ease,
      };
    }

    // Update the card in the deck store
    useDeckStore.getState().updateCardScheduling(currentCard.id, newScheduling);

    // Move to next card
    set((state) => ({
      currentIndex: state.currentIndex + 1,
      showingAnswer: false,
      reviewedCount: state.reviewedCount + 1,
    }));
  },

  endSession: () => {
    set({
      sessionCards: [],
      currentIndex: 0,
      showingAnswer: false,
      reviewedCount: 0,
    });
  },

  getCurrentCard: () => {
    const { sessionCards, currentIndex } = get();
    return sessionCards[currentIndex] ?? null;
  },

  getRemainingCount: () => {
    const { sessionCards, currentIndex } = get();
    return Math.max(0, sessionCards.length - currentIndex);
  },

  getProgress: () => {
    const { sessionCards, reviewedCount } = get();
    if (sessionCards.length === 0) return 1;
    return reviewedCount / sessionCards.length;
  },

  isSessionComplete: () => {
    const { sessionCards, currentIndex } = get();
    return currentIndex >= sessionCards.length;
  },
}));
