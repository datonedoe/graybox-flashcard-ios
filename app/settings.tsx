/**
 * Settings Screen
 *
 * Allows configuring algorithm parameters.
 */

import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Surface, Switch, Button, Divider } from 'react-native-paper';
import { useSettingsStore } from '../stores/settingsStore';
import Slider from '@react-native-community/slider';

export default function SettingsScreen() {
  const { settings, setSettings, resetSettings } = useSettingsStore();

  return (
    <ScrollView style={styles.container}>
      {/* Algorithm Settings */}
      <Text variant="titleMedium" style={styles.sectionTitle}>
        Algorithm
      </Text>
      <Surface style={styles.card} elevation={1}>
        <SettingRow
          label="Base Ease"
          value={settings.baseEase.toString()}
          description="Starting ease factor for new cards"
        >
          <Slider
            style={styles.slider}
            minimumValue={200}
            maximumValue={300}
            step={10}
            value={settings.baseEase}
            onValueChange={(value) => setSettings({ baseEase: value })}
            minimumTrackTintColor="#BB86FC"
            maximumTrackTintColor="#333333"
            thumbTintColor="#BB86FC"
          />
        </SettingRow>

        <Divider style={styles.divider} />

        <SettingRow
          label="Easy Bonus"
          value={`${settings.easyBonus}x`}
          description="Multiplier for Easy response"
        >
          <Slider
            style={styles.slider}
            minimumValue={1.0}
            maximumValue={2.0}
            step={0.1}
            value={settings.easyBonus}
            onValueChange={(value) =>
              setSettings({ easyBonus: Math.round(value * 10) / 10 })
            }
            minimumTrackTintColor="#BB86FC"
            maximumTrackTintColor="#333333"
            thumbTintColor="#BB86FC"
          />
        </SettingRow>

        <Divider style={styles.divider} />

        <SettingRow
          label="Hard Interval"
          value={`${settings.lapsesIntervalChange}x`}
          description="Multiplier for Hard response"
        >
          <Slider
            style={styles.slider}
            minimumValue={0.1}
            maximumValue={1.0}
            step={0.1}
            value={settings.lapsesIntervalChange}
            onValueChange={(value) =>
              setSettings({ lapsesIntervalChange: Math.round(value * 10) / 10 })
            }
            minimumTrackTintColor="#BB86FC"
            maximumTrackTintColor="#333333"
            thumbTintColor="#BB86FC"
          />
        </SettingRow>

        <Divider style={styles.divider} />

        <View style={styles.switchRow}>
          <View style={styles.switchLabel}>
            <Text variant="bodyLarge" style={styles.labelText}>
              Load Balancing
            </Text>
            <Text variant="bodySmall" style={styles.description}>
              Distribute reviews evenly across days
            </Text>
          </View>
          <Switch
            value={settings.loadBalance}
            onValueChange={(value) => setSettings({ loadBalance: value })}
            color="#BB86FC"
          />
        </View>
      </Surface>

      {/* Parser Settings */}
      <Text variant="titleMedium" style={styles.sectionTitle}>
        Card Formats
      </Text>
      <Surface style={styles.card} elevation={1}>
        <View style={styles.switchRow}>
          <View style={styles.switchLabel}>
            <Text variant="bodyLarge" style={styles.labelText}>
              Highlight Clozes
            </Text>
            <Text variant="bodySmall" style={styles.description}>
              Convert ==highlighted== text to cloze deletions
            </Text>
          </View>
          <Switch
            value={settings.convertHighlightsToClozes}
            onValueChange={(value) =>
              setSettings({ convertHighlightsToClozes: value })
            }
            color="#BB86FC"
          />
        </View>

        <Divider style={styles.divider} />

        <View style={styles.switchRow}>
          <View style={styles.switchLabel}>
            <Text variant="bodyLarge" style={styles.labelText}>
              Curly Brace Clozes
            </Text>
            <Text variant="bodySmall" style={styles.description}>
              {'Convert {{curly}} braces to cloze deletions'}
            </Text>
          </View>
          <Switch
            value={settings.convertCurlyBracketsToClozes}
            onValueChange={(value) =>
              setSettings({ convertCurlyBracketsToClozes: value })
            }
            color="#BB86FC"
          />
        </View>
      </Surface>

      {/* About */}
      <Text variant="titleMedium" style={styles.sectionTitle}>
        About
      </Text>
      <Surface style={styles.card} elevation={1}>
        <View style={styles.aboutRow}>
          <Text variant="bodyLarge" style={styles.labelText}>
            Version
          </Text>
          <Text variant="bodyMedium" style={styles.aboutValue}>
            1.0.0
          </Text>
        </View>
        <Divider style={styles.divider} />
        <View style={styles.aboutRow}>
          <Text variant="bodyLarge" style={styles.labelText}>
            Algorithm
          </Text>
          <Text variant="bodyMedium" style={styles.aboutValue}>
            SM-2-OSR
          </Text>
        </View>
        <Divider style={styles.divider} />
        <Text variant="bodySmall" style={styles.aboutText}>
          Based on Obsidian Spaced Repetition plugin
        </Text>
      </Surface>

      {/* Reset Button */}
      <View style={styles.resetContainer}>
        <Button
          mode="outlined"
          onPress={resetSettings}
          textColor="#CF6679"
          style={styles.resetButton}
        >
          Reset to Defaults
        </Button>
      </View>
    </ScrollView>
  );
}

function SettingRow({
  label,
  value,
  description,
  children,
}: {
  label: string;
  value: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingHeader}>
        <Text variant="bodyLarge" style={styles.labelText}>
          {label}
        </Text>
        <Text variant="bodyMedium" style={styles.valueText}>
          {value}
        </Text>
      </View>
      <Text variant="bodySmall" style={styles.description}>
        {description}
      </Text>
      {children}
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
  settingRow: {
    marginBottom: 8,
  },
  settingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  labelText: {
    color: '#FFFFFF',
  },
  valueText: {
    color: '#BB86FC',
    fontWeight: 'bold',
  },
  description: {
    color: '#888888',
    marginTop: 4,
    marginBottom: 8,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  divider: {
    backgroundColor: '#333333',
    marginVertical: 12,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    flex: 1,
    marginRight: 16,
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  aboutValue: {
    color: '#888888',
  },
  aboutText: {
    color: '#888888',
    textAlign: 'center',
    marginTop: 8,
  },
  resetContainer: {
    padding: 24,
    alignItems: 'center',
  },
  resetButton: {
    borderColor: '#CF6679',
  },
});
