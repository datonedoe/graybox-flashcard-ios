/**
 * Review Deck Screen
 *
 * Reviews due cards from a specific deck.
 */

import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Button, Surface } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { CardView } from '../../components/CardView';
import { ResponseButtons } from '../../components/ResponseButtons';
import { ProgressBar } from '../../components/ProgressBar';
import { useReviewStore } from '../../stores/reviewStore';
import { useDeckStore } from '../../stores/deckStore';
import { ReviewResponse } from '../../types/enums';

export default function ReviewDeckScreen() {
  const router = useRouter();
  const { deckId } = useLocalSearchParams<{ deckId: string }>();
  const getDueCards = useDeckStore((state) => state.getDueCards);
  const decks = useDeckStore((state) => state.decks);
  const {
    startSession,
    showAnswer,
    submitResponse,
    endSession,
    getCurrentCard,
    getRemainingCount,
    getProgress,
    isSessionComplete,
    showingAnswer,
    reviewedCount,
  } = useReviewStore();

  const deck = decks.find((d) => d.id === deckId);

  useEffect(() => {
    if (deckId) {
      const dueCards = getDueCards(deckId);
      if (dueCards.length > 0) {
        startSession(dueCards);
      }
    }

    return () => {
      endSession();
    };
  }, [deckId]);

  const currentCard = getCurrentCard();
  const remainingCount = getRemainingCount();
  const progress = getProgress();
  const sessionComplete = isSessionComplete();

  const handleResponse = (response: ReviewResponse) => {
    submitResponse(response);
  };

  const handleDone = () => {
    endSession();
    router.back();
  };

  // Session complete view
  if (sessionComplete && reviewedCount > 0) {
    return (
      <View style={styles.container}>
        <View style={styles.completeContainer}>
          <Surface style={styles.completeCard} elevation={2}>
            <Text variant="displaySmall" style={styles.completeEmoji}>
              🎉
            </Text>
            <Text variant="headlineMedium" style={styles.completeTitle}>
              Session Complete!
            </Text>
            <Text variant="bodyLarge" style={styles.completeSubtitle}>
              You reviewed {reviewedCount} cards from {deck?.name}
            </Text>
            <Button mode="contained" onPress={handleDone} style={styles.doneButton}>
              Done
            </Button>
          </Surface>
        </View>
      </View>
    );
  }

  // No cards to review
  if (!currentCard) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyContainer}>
          <Text variant="displaySmall" style={styles.completeEmoji}>
            ✅
          </Text>
          <Text variant="headlineSmall" style={styles.emptyText}>
            All Caught Up!
          </Text>
          <Text variant="bodyMedium" style={styles.emptySubtext}>
            No cards due in {deck?.name || 'this deck'}
          </Text>
          <Button mode="contained" onPress={handleDone} style={styles.doneButton}>
            Go Back
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ProgressBar
        progress={progress}
        reviewedCount={reviewedCount}
        remainingCount={remainingCount}
      />

      <CardView card={currentCard} showingAnswer={showingAnswer} />

      {showingAnswer ? (
        <ResponseButtons card={currentCard} onResponse={handleResponse} />
      ) : (
        <View style={styles.showAnswerContainer}>
          <Button
            mode="contained"
            onPress={showAnswer}
            style={styles.showAnswerButton}
            labelStyle={styles.showAnswerLabel}
          >
            Show Answer
          </Button>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  completeContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  completeCard: {
    padding: 32,
    borderRadius: 16,
    backgroundColor: '#1E1E1E',
    alignItems: 'center',
  },
  completeEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  completeTitle: {
    color: '#FFFFFF',
    marginBottom: 8,
  },
  completeSubtitle: {
    color: '#888888',
    marginBottom: 24,
    textAlign: 'center',
  },
  doneButton: {
    minWidth: 120,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    color: '#FFFFFF',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    color: '#888888',
    marginBottom: 24,
  },
  showAnswerContainer: {
    padding: 16,
  },
  showAnswerButton: {
    paddingVertical: 8,
  },
  showAnswerLabel: {
    fontSize: 18,
  },
});
