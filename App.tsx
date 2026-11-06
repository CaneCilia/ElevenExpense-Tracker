import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '@/theme';
import { RootNavigator } from '@/navigation';
import { initDatabase } from '@/db';
import { useSettingsStore } from '@/stores/settingsStore';
import { Text } from '@/components/ui';

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const themeMode = useSettingsStore((state) => state.themeMode);
  const setThemeMode = useSettingsStore((state) => state.setThemeMode);

  useEffect(() => {
    async function prepare() {
      try {
        await initDatabase();
        await useSettingsStore.getState().loadSettings();
        setIsReady(true);
      } catch (err: any) {
        console.error('Database initialization error:', err);
        setDbError(err?.message || 'Database initialization failed');
      }
    }
    prepare();
  }, []);

  if (!isReady) {
    return (
      <SafeAreaProvider>
        <ThemeProvider initialMode="system">
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4F46E5" />
            {dbError ? (
              <View style={styles.errorContainer}>
                <Text variant="h3" color="expense">
                  Initialization Error
                </Text>
                <Text variant="caption" color="muted">
                  {dbError}
                </Text>
              </View>
            ) : (
              <Text variant="callout" color="muted" style={styles.loadingText}>
                Loading Expense Tracker...
              </Text>
            )}
          </View>
        </ThemeProvider>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider initialMode={themeMode} onModeChange={setThemeMode}>
        <RootNavigator />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  loadingText: {
    marginTop: 16,
  },
  errorContainer: {
    marginTop: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
});
