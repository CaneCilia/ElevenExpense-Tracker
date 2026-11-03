import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Screen, Text } from '@/components/ui';

export const ReportsScreen: React.FC = () => {
  return (
    <Screen padding="md">
      <View style={styles.container}>
        <Text variant="h1">Reports & Insights</Text>
        <Text variant="body" color="secondary">
          Category breakdowns and monthly comparisons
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
