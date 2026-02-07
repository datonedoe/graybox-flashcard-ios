/**
 * Root Layout
 *
 * Sets up React Native Paper with dark theme and navigation.
 */

// Polyfill for crypto.getRandomValues() - must be imported before uuid
import 'react-native-get-random-values';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider, MD3DarkTheme } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';

// Custom dark theme
const theme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#BB86FC',
    secondary: '#03DAC6',
    background: '#121212',
    surface: '#1E1E1E',
    error: '#CF6679',
    onPrimary: '#000000',
    onSecondary: '#000000',
    onBackground: '#FFFFFF',
    onSurface: '#FFFFFF',
    onError: '#000000',
  },
};

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <PaperProvider theme={theme}>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerStyle: {
                backgroundColor: '#121212',
              },
              headerTintColor: '#FFFFFF',
              headerTitleStyle: {
                fontWeight: 'bold',
              },
              contentStyle: {
                backgroundColor: '#121212',
              },
            }}
          >
            <Stack.Screen
              name="index"
              options={{
                title: 'Flashcards',
              }}
            />
            <Stack.Screen
              name="review/all"
              options={{
                title: 'Review',
                presentation: 'modal',
              }}
            />
            <Stack.Screen
              name="review/[deckId]"
              options={{
                title: 'Review',
                presentation: 'modal',
              }}
            />
            <Stack.Screen
              name="stats"
              options={{
                title: 'Statistics',
              }}
            />
            <Stack.Screen
              name="settings"
              options={{
                title: 'Settings',
              }}
            />
          </Stack>
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
});
