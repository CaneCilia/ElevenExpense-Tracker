import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Screen, Text } from '@/components/ui';

export const TransactionDetailScreen: React.FC = () => {
  return (
    <Screen padding="md">
      <View style={styles.container}>
        <Text variant="h1">Transaction Detail</Text>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
  },
});
