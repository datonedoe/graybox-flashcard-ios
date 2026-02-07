/**
 * Deck Card Component
 *
 * Displays a deck summary with card count and due count.
 * Supports swipe left to delete.
 */

import React, { useRef } from 'react';
import { StyleSheet, Pressable, View, Animated } from 'react-native';
import { Surface, Text, IconButton } from 'react-native-paper';
import { Swipeable } from 'react-native-gesture-handler';
import { Deck } from '../types/card';
import { useDeckStore } from '../stores/deckStore';

interface DeckCardProps {
  deck: Deck;
  onPress: () => void;
  onLongPress?: () => void;
  onDelete?: () => void;
}

export function DeckCard({ deck, onPress, onLongPress, onDelete }: DeckCardProps) {
  const getDeckCards = useDeckStore((state) => state.getDeckCards);
  const getDueCards = useDeckStore((state) => state.getDueCards);
  const swipeableRef = useRef<Swipeable>(null);

  const cards = getDeckCards(deck.id);
  const dueCards = getDueCards(deck.id);

  const renderRightActions = (
    progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>
  ) => {
    const scale = dragX.interpolate({
      inputRange: [-100, 0],
      outputRange: [1, 0.5],
      extrapolate: 'clamp',
    });

    return (
      <View style={styles.deleteContainer}>
        <Animated.View style={[styles.deleteButton, { transform: [{ scale }] }]}>
          <IconButton
            icon="delete"
            iconColor="#FFFFFF"
            size={28}
            onPress={() => {
              swipeableRef.current?.close();
              onDelete?.();
            }}
          />
        </Animated.View>
      </View>
    );
  };

  return (
    <Swipeable
      ref={swipeableRef}
      renderRightActions={renderRightActions}
      overshootRight={false}
      friction={2}
    >
      <Pressable onPress={onPress} onLongPress={onLongPress}>
        <Surface style={styles.card} elevation={1}>
          <Text variant="titleMedium" style={styles.name}>
            {deck.name}
          </Text>
          <Text variant="bodySmall" style={styles.count}>
            {cards.length} cards
          </Text>
          {dueCards.length > 0 && (
            <Surface style={styles.badge} elevation={0}>
              <Text variant="labelMedium" style={styles.badgeText}>
                {dueCards.length}
              </Text>
            </Surface>
          )}
        </Surface>
      </Pressable>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 6,
    borderRadius: 12,
    backgroundColor: '#1E1E1E',
  },
  name: {
    flex: 1,
    color: '#FFFFFF',
  },
  count: {
    color: '#888888',
    marginRight: 12,
  },
  badge: {
    backgroundColor: '#2196F3',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    minWidth: 32,
    alignItems: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  deleteContainer: {
    backgroundColor: '#CF6679',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginVertical: 6,
    marginRight: 16,
    borderRadius: 12,
    width: 80,
  },
  deleteButton: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    height: '100%',
  },
});
