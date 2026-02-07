/**
 * Response Buttons Component
 *
 * Displays the four response options: Reset (Again), Hard, Good, Easy
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { ReviewResponse } from '../types/enums';
import { formatInterval } from '../services/srsEngine';
import { Card } from '../types/card';
import { calcUpdatedSchedule, getNewCardSchedule, calculateDelayBeforeReview } from '../services/srsEngine';
import { useSettingsStore } from '../stores/settingsStore';

interface ResponseButtonsProps {
  card: Card;
  onResponse: (response: ReviewResponse) => void;
}

export function ResponseButtons({ card, onResponse }: ResponseButtonsProps) {
  const settings = useSettingsStore((state) => state.settings);

  // Calculate preview intervals for each response
  const getPreviewInterval = (response: ReviewResponse): string => {
    if (card.reviewCount === 0) {
      const result = getNewCardSchedule(response, settings);
      return formatInterval(result.interval);
    } else {
      const delayMs = calculateDelayBeforeReview(card.dueDate);
      const result = calcUpdatedSchedule(
        response,
        card.interval,
        card.ease,
        delayMs,
        settings
      );
      return formatInterval(result.interval);
    }
  };

  const buttons = [
    {
      response: ReviewResponse.Reset,
      label: 'Again',
      color: '#CF6679',
      interval: getPreviewInterval(ReviewResponse.Reset),
    },
    {
      response: ReviewResponse.Hard,
      label: 'Hard',
      color: '#FF9800',
      interval: getPreviewInterval(ReviewResponse.Hard),
    },
    {
      response: ReviewResponse.Good,
      label: 'Good',
      color: '#4CAF50',
      interval: getPreviewInterval(ReviewResponse.Good),
    },
    {
      response: ReviewResponse.Easy,
      label: 'Easy',
      color: '#2196F3',
      interval: getPreviewInterval(ReviewResponse.Easy),
    },
  ];

  return (
    <View style={styles.container}>
      {buttons.map((btn) => (
        <View key={btn.response} style={styles.buttonWrapper}>
          <Button
            mode="contained"
            compact
            onPress={() => onResponse(btn.response)}
            style={[styles.button, { backgroundColor: btn.color }]}
            labelStyle={styles.buttonLabel}
            contentStyle={styles.buttonContent}
          >
            {btn.label}
          </Button>
          <Text variant="bodySmall" style={styles.intervalText}>
            {btn.interval}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  buttonWrapper: {
    flex: 1,
    alignItems: 'center',
  },
  button: {
    width: '100%',
    borderRadius: 8,
  },
  buttonContent: {
    paddingHorizontal: 4,
  },
  buttonLabel: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  intervalText: {
    color: '#888888',
    marginTop: 4,
  },
});
