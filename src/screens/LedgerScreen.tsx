import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Screen, Text } from '@/components/ui';

export const LedgerScreen: React.FC = () => {
  return (
    <Screen padding="md">
      <View style={styles.container}>
        <Text variant="h1">Transactions Ledger</Text>
        <Text variant="body" color="secondary">
          Track, search, and filter all income and expenses
        </Text>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
  },
});
