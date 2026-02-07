/**
 * Home Screen - Deck List
 *
 * Displays all decks and allows adding new folders.
 */

import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import { FAB, Text, ActivityIndicator, Button, Surface, Portal, Dialog } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { pickDirectory } from 'react-native-document-picker';
import { DeckCard } from '../components/DeckCard';
import { useDeckStore } from '../stores/deckStore';

export default function HomeScreen() {
  const router = useRouter();
  const { decks, isLoading, error, addDeck, removeDeck, getDueCards } = useDeckStore();
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);

  const allDueCards = getDueCards();

  const handleAddDeck = async () => {
    try {
      const result = await pickDirectory();

      if (result) {
        const folderPath = result.uri;
        console.log('[AddDeck] Selected folder URI:', folderPath);
        const folderName = decodeURIComponent(folderPath.split('/').pop() || 'Untitled');

        await addDeck(folderName, folderPath);
      }
    } catch (err) {
      console.error('[AddDeck] Error:', err);
      if ((err as any)?.code !== 'DOCUMENT_PICKER_CANCELED') {
        Alert.alert('Error', `Failed to add folder: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  };

  const handleDeckPress = (deckId: string) => {
    router.push(`/review/${deckId}`);
  };

  const handleDeckLongPress = (deckId: string) => {
    setSelectedDeckId(deckId);
    setDeleteDialogVisible(true);
  };

  const handleDeleteDeck = () => {
    if (selectedDeckId) {
      removeDeck(selectedDeckId);
    }
    setDeleteDialogVisible(false);
    setSelectedDeckId(null);
  };

  const handleReviewAll = () => {
    router.push('/review/all');
  };

  return (
    <View style={styles.container}>
      {/* Due cards summary */}
      {allDueCards.length > 0 && (
        <Surface style={styles.summaryCard} elevation={1}>
          <View style={styles.summaryContent}>
            <Text variant="titleMedium" style={styles.summaryText}>
              {allDueCards.length} cards due
            </Text>
            <Button mode="contained" onPress={handleReviewAll}>
              Review All
            </Button>
          </View>
        </Surface>
      )}

      {/* Loading indicator */}
      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
        </View>
      )}

      {/* Error message */}
      {error && (
        <Surface style={styles.errorCard} elevation={1}>
          <Text style={styles.errorText}>{error}</Text>
        </Surface>
      )}

      {/* Deck list */}
      {decks.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text variant="bodyLarge" style={styles.emptyText}>
            No decks yet
          </Text>
          <Text variant="bodyMedium" style={styles.emptySubtext}>
            Tap the + button to add a folder with flashcards
          </Text>
        </View>
      ) : (
        <FlatList
          data={decks}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <DeckCard
              deck={item}
              onPress={() => handleDeckPress(item.id)}
              onLongPress={() => handleDeckLongPress(item.id)}
              onDelete={() => removeDeck(item.id)}
            />
          )}
          contentContainerStyle={styles.listContent}
        />
      )}

      {/* Bottom navigation */}
      <View style={styles.bottomNav}>
        <Button
          icon="chart-bar"
          mode="text"
          onPress={() => router.push('/stats')}
          textColor="#FFFFFF"
        >
          Stats
        </Button>
        <Button
          icon="cog"
          mode="text"
          onPress={() => router.push('/settings')}
          textColor="#FFFFFF"
        >
          Settings
        </Button>
      </View>

      {/* FAB */}
      <FAB
        icon="folder-plus"
        style={styles.fab}
        onPress={handleAddDeck}
      />

      {/* Delete dialog */}
      <Portal>
        <Dialog visible={deleteDialogVisible} onDismiss={() => setDeleteDialogVisible(false)}>
          <Dialog.Title>Delete Deck</Dialog.Title>
          <Dialog.Content>
            <Text>Are you sure you want to remove this deck? This will not delete your files.</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteDialogVisible(false)}>Cancel</Button>
            <Button onPress={handleDeleteDeck} textColor="#CF6679">Delete</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  summaryCard: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#1E1E1E',
  },
  summaryContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryText: {
    color: '#FFFFFF',
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  errorCard: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#CF6679',
  },
  errorText: {
    color: '#000000',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    color: '#FFFFFF',
    marginBottom: 8,
  },
  emptySubtext: {
    color: '#888888',
    textAlign: 'center',
  },
  listContent: {
    paddingVertical: 8,
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#333333',
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 80,
    backgroundColor: '#BB86FC',
  },
});
