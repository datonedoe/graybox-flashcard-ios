/**
 * Statistics Screen
 *
 * Displays review statistics and card distribution.
 */

import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Surface } from 'react-native-paper';
import { useDeckStore } from '../stores/deckStore';

export default function StatsScreen() {
  const { cards, decks } = useDeckStore();

  // Calculate statistics
  const totalCards = cards.length;
  const newCards = cards.filter((c) => c.reviewCount === 0).length;
  const learningCards = cards.filter((c) => c.reviewCount > 0 && c.interval < 21).length;
  const matureCards = cards.filter((c) => c.interval >= 21).length;

  const now = new Date();
  const dueToday = cards.filter((c) => {
    if (!c.dueDate) return true; // New cards
    return c.dueDate <= now;
  }).length;

  const averageEase =
    cards.length > 0
      ? Math.round(cards.reduce((sum, c) => sum + c.ease, 0) / cards.length)
      : 0;

  const averageInterval =
    cards.filter((c) => c.reviewCount > 0).length > 0
      ? Math.round(
          cards
            .filter((c) => c.reviewCount > 0)
            .reduce((sum, c) => sum + c.interval, 0) /
            cards.filter((c) => c.reviewCount > 0).length
        )
      : 0;

  return (
    <ScrollView style={styles.container}>
      {/* Overview */}
      <Text variant="titleMedium" style={styles.sectionTitle}>
        Overview
      </Text>
      <Surface style={styles.card} elevation={1}>
        <StatRow label="Total Cards" value={totalCards.toString()} />
        <StatRow label="Due Today" value={dueToday.toString()} highlight />
        <StatRow label="Average Ease" value={averageEase.toString()} />
        <StatRow label="Average Interval" value={`${averageInterval} days`} />
      </Surface>

      {/* Card Distribution */}
      <Text variant="titleMedium" style={styles.sectionTitle}>
        Card Distribution
      </Text>
      <Surface style={styles.card} elevation={1}>
        <StatRow label="New" value={newCards.toString()} color="#2196F3" />
        <StatRow label="Learning" value={learningCards.toString()} color="#FF9800" />
        <StatRow label="Mature (21+ days)" value={matureCards.toString()} color="#4CAF50" />
      </Surface>

      {/* Decks */}
      <Text variant="titleMedium" style={styles.sectionTitle}>
        Decks
      </Text>
      <Surface style={styles.card} elevation={1}>
        {decks.map((deck) => {
          const deckCards = cards.filter((c) => c.sourceFile.startsWith(deck.folderPath));
          const deckDue = deckCards.filter((c) => {
            if (!c.dueDate) return true;
            return c.dueDate <= now;
          }).length;

          return (
            <StatRow
              key={deck.id}
              label={deck.name}
              value={`${deckDue} / ${deckCards.length}`}
            />
          );
        })}
        {decks.length === 0 && (
          <Text style={styles.emptyText}>No decks added yet</Text>
        )}
      </Surface>
    </ScrollView>
  );
}

function StatRow({
  label,
  value,
  highlight,
  color,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  color?: string;
}) {
  return (
    <View style={styles.statRow}>
      <Text variant="bodyLarge" style={styles.statLabel}>
        {label}
      </Text>
      <Text
        variant="bodyLarge"
        style={[
          styles.statValue,
          highlight && styles.statValueHighlight,
          color ? { color } : null,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  sectionTitle: {
    color: '#888888',
    marginHorizontal: 16,
    marginTop: 24,
    marginBottom: 8,
  },
  card: {
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#1E1E1E',
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  statLabel: {
    color: '#FFFFFF',
  },
  statValue: {
    color: '#888888',
  },
  statValueHighlight: {
    color: '#2196F3',
    fontWeight: 'bold',
  },
  emptyText: {
    color: '#888888',
    textAlign: 'center',
    paddingVertical: 8,
  },
});
