import React from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Image,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { useTheme } from '@/theme';
import { Text, Button, Spacer } from '@/components/ui';
import { useSettingsStore } from '@/stores/settingsStore';
import {
  ShieldCheck,
  TrendingDown,
  Target,
  Repeat,
  ArrowRight,
  X,
  Sparkles,
} from 'lucide-react-native';

type Props = NativeStackScreenProps<RootStackParamList, 'GetStarted'>;

interface IntroFeature {
  icon: React.ReactNode;
  title: string;
  description: string;
}

export const GetStartedScreen: React.FC<Props> = ({ navigation, route }) => {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { completeOnboarding } = useSettingsStore();
  const fromSettings = route.params?.fromSettings ?? false;

  const handleStart = async () => {
    await completeOnboarding();
    if (fromSettings) {
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.navigate('MainTabs', { screen: 'Settings' });
      }
    } else {
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainTabs' }],
      });
    }
  };

  const features: IntroFeature[] = [
    {
      icon: <TrendingDown size={22} color={theme.colors.expense} />,
      title: 'Fast Expense Logging',
      description: 'Record daily purchases in seconds with categories, accounts, and custom notes.',
    },
    {
      icon: <Target size={22} color={theme.colors.income} />,
      title: 'Monthly Category Budgets',
      description: 'Set spending limits for groceries, bills, or dining and monitor your pace.',
    },
    {
      icon: <Repeat size={22} color={isDark ? '#C084FC' : '#9333EA'} />,
      title: 'Subscriptions & Reminders',
      description: 'Track recurring bills and upcoming payments so you never miss a due date.',
    },
    {
      icon: <ShieldCheck size={22} color={isDark ? '#60A5FA' : '#2563EB'} />,
      title: '100% Offline & Private',
      description: 'Your data never leaves your phone. No sign-up, no analytics, zero cloud sync.',
    },
  ];

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Top Header if opened from Settings */}
      {fromSettings && (
        <View
          style={[
            styles.fromSettingsHeader,
            {
              paddingTop: Math.max(insets.top, 12),
              borderBottomColor: theme.colors.borderSubtle,
              backgroundColor: theme.colors.surface,
            },
          ]}
        >
          <Text variant="captionMedium" weight="700" color="primary">
            App Intro
          </Text>
          <TouchableOpacity
            onPress={() => {
              if (navigation.canGoBack()) navigation.goBack();
              else navigation.navigate('MainTabs', { screen: 'Settings' });
            }}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={[
              styles.closeCircle,
              { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
            ]}
          >
            <X size={18} color={theme.colors.textPrimary} />
          </TouchableOpacity>
        </View>
      )}

      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          {
            paddingTop: fromSettings ? 20 : Math.max(insets.top + 24, 40),
            paddingBottom: Math.max(insets.bottom + 100, 120),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* App Logo & Branding */}
        <View style={styles.brandHero}>
          <View
            style={[
              styles.logoBox,
              {
                backgroundColor: theme.colors.surfaceSubtle,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Image
              source={require('../../assets/elevencraft-logo.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
          <Spacer y="sm" />
          <View style={styles.brandPill}>
            <Sparkles size={13} color={theme.colors.primary} />
            <Text variant="caption" weight="600" color="primary">
              Built by ElevenCraft Inc
            </Text>
          </View>
        </View>

        <Spacer y="lg" />

        {/* Hero Title & Subtitle */}
        <View style={styles.heroTextContainer}>
          <Text variant="h1" weight="800" color="primary" align="center" style={styles.heroTitle}>
            ElevenExpense
          </Text>
          <Spacer y="xs" />
          <Text variant="body" color="muted" align="center" style={styles.heroSubtitle}>
            Simple, private personal finance. Track daily spending, plan budgets, and stay in control of your money.
          </Text>
        </View>

        <Spacer y="xl" />

        {/* 4 Clean Feature Cards */}
        <View style={styles.featureList}>
          {features.map((feature, idx) => (
            <View
              key={idx}
              style={[
                styles.featureCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.featureIconCircle,
                  {
                    backgroundColor: theme.colors.surfaceSubtle,
                    borderColor: theme.colors.borderSubtle,
                  },
                ]}
              >
                {feature.icon}
              </View>
              <View style={styles.featureTextWrap}>
                <Text variant="bodyMedium" weight="700" color="primary">
                  {feature.title}
                </Text>
                <Spacer y="2xs" />
                <Text variant="caption" color="muted" style={styles.featureDesc}>
                  {feature.description}
                </Text>
              </View>
            </View>
          ))}
        </View>

        <Spacer y="xl" />

        {/* Privacy Note */}
        <View
          style={[
            styles.privacyBanner,
            {
              backgroundColor: theme.colors.surfaceSubtle,
              borderColor: theme.colors.borderSubtle,
            },
          ]}
        >
          <ShieldCheck size={18} color={theme.colors.income} />
          <Text variant="caption" color="secondary" style={styles.privacyText}>
            Your financial data is stored securely and exclusively on this phone. No accounts required.
          </Text>
        </View>
      </ScrollView>

      {/* Floating Bottom CTA */}
      <View
        style={[
          styles.bottomCtaBar,
          {
            paddingBottom: Math.max(insets.bottom, 16),
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.colors.border,
            shadowColor: isDark ? '#000000' : '#18181B',
          },
        ]}
      >
        <Button
          title={fromSettings ? 'Done' : 'Get Started'}
          variant="primary"
          size="lg"
          fullWidth
          trailingIcon={<ArrowRight size={18} color={theme.colors.textInverse} />}
          onPress={handleStart}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContainer: {
    paddingHorizontal: 24,
  },
  fromSettingsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    zIndex: 10,
  },
  closeCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandHero: {
    alignItems: 'center',
  },
  logoBox: {
    width: 68,
    height: 68,
    borderRadius: 18,
    borderWidth: 1,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  heroTextContainer: {
    alignItems: 'center',
  },
  heroTitle: {
    fontSize: 30,
    lineHeight: 36,
  },
  heroSubtitle: {
    fontSize: 15,
    lineHeight: 22,
    maxWidth: 320,
  },
  featureList: {
    gap: 12,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 14,
  },
  featureIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTextWrap: {
    flex: 1,
  },
  featureDesc: {
    lineHeight: 18,
  },
  privacyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  privacyText: {
    flex: 1,
    lineHeight: 18,
  },
  bottomCtaBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 12,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 8,
  },
});
