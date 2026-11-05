import { ColorTokens } from './types';

export const lightColors: ColorTokens = {
  // Backgrounds & Surfaces
  background: '#FAFAFA',       // Architectural neutral canvas
  surface: '#FFFFFF',          // Pure white
  surfaceElevated: '#FFFFFF',  // Elevated card
  surfaceSubtle: '#F4F4F5',    // Zinc 100

  // Borders
  border: '#E4E4E7',           // Zinc 200 hairline border
  borderSubtle: '#F4F4F5',     // Subtler border
  borderFocus: '#18181B',      // Crisp obsidian focus

  // Text Colors
  textPrimary: '#18181B',      // Zinc 900
  textSecondary: '#52525B',    // Zinc 600
  textMuted: '#A1A1AA',        // Zinc 400
  textInverse: '#FFFFFF',      // White

  // Brand Accent (Executive Obsidian / Graphite)
  primary: '#18181B',          // Deep obsidian
  primaryLight: '#27272A',     // Zinc 800
  primaryDark: '#09090B',      // Zinc 950
  primarySubtle: '#F4F4F5',    // Zinc 100

  // Financial Semantics
  // Income (Deep Botanical Emerald)
  income: '#059669',           // Emerald 600
  incomeLight: '#10B981',      // Emerald 500
  incomeDark: '#047857',       // Emerald 700
  incomeSubtle: '#ECFDF5',     // Emerald 50

  // Expense (Crisp Vermilion / Crimson)
  expense: '#DC2626',          // Red 600
  expenseLight: '#EF4444',     // Red 500
  expenseDark: '#B91C1C',      // Red 700
  expenseSubtle: '#FEF2F2',    // Red 50

  // Transfer (Architectural Slate)
  transfer: '#475569',         // Slate 600
  transferLight: '#64748B',    // Slate 500
  transferDark: '#334155',     // Slate 700
  transferSubtle: '#F8FAFC',   // Slate 50

  // Status & Feedback
  success: '#059669',
  successSubtle: '#ECFDF5',
  warning: '#D97706',          // Amber 600
  warningSubtle: '#FFFBEB',    // Amber 50
  danger: '#DC2626',
  dangerSubtle: '#FEF2F2',
  info: '#2563EB',             // Blue 600
  infoSubtle: '#EFF6FF',

  // Overlay
  overlay: 'rgba(9, 10, 15, 0.5)',
  skeleton: '#E4E4E7',

  // Category Palette - Muted, professional executive tones
  categories: {
    food: '#C2410C',           // Terracotta
    shopping: '#0369A1',       // Ocean Navy
    housing: '#475569',        // Architectural Slate
    transportation: '#15803D', // Forest Moss
    entertainment: '#6D28D9',  // Royal Iris
    health: '#0F766E',         // Deep Teal
    salary: '#047857',         // Botanical Green
    investments: '#1E40AF',    // Deep Cobalt
    utilities: '#57534E',      // Warm Stone
    education: '#A16207',      // Deep Bronze
    personal: '#9F1239',       // Deep Cabernet
    other: '#64748B',          // Steel Slate
  },
};

export const darkColors: ColorTokens = {
  // Backgrounds & Surfaces
  background: '#090A0F',       // True obsidian dark canvas
  surface: '#111319',          // Card surface
  surfaceElevated: '#181C26',  // Elevated surface
  surfaceSubtle: '#141822',    // Muted surface

  // Borders
  border: '#1E2330',           // Precise dark border
  borderSubtle: '#151924',     // Subtler border
  borderFocus: '#E4E4E7',      // Zinc 200

  // Text Colors
  textPrimary: '#F4F4F5',      // Zinc 100
  textSecondary: '#A1A1AA',    // Zinc 400
  textMuted: '#71717A',        // Zinc 500
  textInverse: '#090A0F',      // Obsidian

  // Brand Accent (Crisp Platinum)
  primary: '#F4F4F5',          // Pure zinc light accent
  primaryLight: '#FFFFFF',     // Pure white
  primaryDark: '#E4E4E7',      // Zinc 200
  primarySubtle: '#181C26',    // Dark card surface

  // Financial Semantics
  // Income (Luminous Mint)
  income: '#10B981',           // Emerald 500
  incomeLight: '#34D399',      // Emerald 400
  incomeDark: '#059669',       // Emerald 600
  incomeSubtle: 'rgba(16, 185, 129, 0.12)',

  // Expense (Crisp Rose)
  expense: '#F87171',          // Rose 400
  expenseLight: '#FCA5A5',     // Rose 300
  expenseDark: '#EF4444',      // Rose 500
  expenseSubtle: 'rgba(239, 68, 68, 0.12)',

  // Transfer (Slate / Steel)
  transfer: '#94A3B8',         // Slate 400
  transferLight: '#CBD5E1',    // Slate 300
  transferDark: '#64748B',     // Slate 500
  transferSubtle: 'rgba(148, 163, 184, 0.12)',

  // Status & Feedback
  success: '#10B981',
  successSubtle: 'rgba(16, 185, 129, 0.12)',
  warning: '#FBBF24',
  warningSubtle: 'rgba(251, 191, 36, 0.12)',
  danger: '#F87171',
  dangerSubtle: 'rgba(239, 68, 68, 0.12)',
  info: '#60A5FA',
  infoSubtle: 'rgba(96, 165, 250, 0.12)',

  // Overlay
  overlay: 'rgba(0, 0, 0, 0.75)',
  skeleton: '#181C26',

  // Category Palette - Refined dark tones
  categories: {
    food: '#FB923C',
    shopping: '#38BDF8',
    housing: '#94A3B8',
    transportation: '#4ADE80',
    entertainment: '#A78BFA',
    health: '#2DD4BF',
    salary: '#34D399',
    investments: '#60A5FA',
    utilities: '#A8A29E',
    education: '#FBBF24',
    personal: '#F43F5E',
    other: '#94A3B8',
  },
};
