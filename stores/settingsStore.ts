/**
 * Settings Store
 *
 * Manages algorithm and parser settings with persistence.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SRSettings, DEFAULT_SETTINGS } from '../services/settings';

interface SettingsState {
  settings: SRSettings;
  setSettings: (settings: Partial<SRSettings>) => void;
  resetSettings: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      settings: DEFAULT_SETTINGS,

      setSettings: (newSettings) =>
        set((state) => ({
          settings: { ...state.settings, ...newSettings },
        })),

      resetSettings: () =>
        set(() => ({
          settings: DEFAULT_SETTINGS,
        })),
    }),
    {
      name: 'flashcard-settings',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
