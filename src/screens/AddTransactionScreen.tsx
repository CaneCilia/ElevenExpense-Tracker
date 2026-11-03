import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Screen, Text } from '@/components/ui';

export const AddTransactionScreen: React.FC = () => {
  return (
    <Screen padding="md">
      <View style={styles.container}>
        <Text variant="h1">Add Transaction</Text>
        <Text variant="body" color="secondary">
          Record expense or income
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
