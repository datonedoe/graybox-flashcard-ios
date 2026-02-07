/**
 * Progress Bar Component
 *
 * Shows review session progress.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, ProgressBar as PaperProgressBar } from 'react-native-paper';

interface ProgressBarProps {
  progress: number;
  reviewedCount: number;
  remainingCount: number;
}

export function ProgressBar({ progress, reviewedCount, remainingCount }: ProgressBarProps) {
  return (
    <View style={styles.container}>
      <PaperProgressBar
        progress={progress}
        color="#2196F3"
        style={styles.bar}
      />
      <View style={styles.stats}>
        <Text variant="bodySmall" style={styles.text}>
          {reviewedCount} reviewed
        </Text>
        <Text variant="bodySmall" style={styles.text}>
          {remainingCount} remaining
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  bar: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#333333',
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  text: {
    color: '#888888',
  },
});
