import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Screen, Text } from '@/components/ui';

export const HomeScreen: React.FC = () => {
  return (
    <Screen padding="md">
      <View style={styles.container}>
        <Text variant="h1">Dashboard</Text>
        <Text variant="body" color="secondary">
          Financial overview and recent activity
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
