/**
 * Card View Component
 *
 * Displays a flashcard with question and answer.
 */

import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Surface, Text } from 'react-native-paper';
import Markdown from 'react-native-markdown-display';
import { Card } from '../types/card';

interface CardViewProps {
  card: Card;
  showingAnswer: boolean;
}

const markdownStyles = StyleSheet.create({
  body: {
    color: '#E0E0E0',
    fontSize: 18,
    lineHeight: 28,
  },
  heading1: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
  heading2: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  code_inline: {
    backgroundColor: '#2D2D2D',
    color: '#CE9178',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  code_block: {
    backgroundColor: '#1E1E1E',
    color: '#D4D4D4',
    padding: 12,
    borderRadius: 8,
  },
  blockquote: {
    backgroundColor: '#2D2D2D',
    borderLeftColor: '#BB86FC',
    borderLeftWidth: 4,
    paddingLeft: 12,
    paddingVertical: 8,
    marginVertical: 8,
  },
  link: {
    color: '#BB86FC',
  },
  list_item: {
    color: '#E0E0E0',
  },
});

export function CardView({ card, showingAnswer }: CardViewProps) {
  return (
    <Surface style={styles.card} elevation={2}>
      <View style={styles.section}>
        <Text variant="labelMedium" style={styles.label}>
          QUESTION
        </Text>
        <ScrollView style={styles.scrollView}>
          <Markdown style={markdownStyles}>{card.question}</Markdown>
        </ScrollView>
      </View>

      {showingAnswer && (
        <>
          <View style={styles.divider} />
          <View style={styles.section}>
            <Text variant="labelMedium" style={styles.label}>
              ANSWER
            </Text>
            <ScrollView style={styles.scrollView}>
              <Markdown style={markdownStyles}>{card.answer}</Markdown>
            </ScrollView>
          </View>
        </>
      )}
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 16,
    backgroundColor: '#1E1E1E',
    padding: 20,
  },
  section: {
    flex: 1,
  },
  label: {
    color: '#888888',
    marginBottom: 12,
    letterSpacing: 1,
  },
  scrollView: {
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: '#333333',
    marginVertical: 16,
  },
});
