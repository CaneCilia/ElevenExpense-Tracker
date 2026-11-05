import React from 'react';
import {
  Utensils,
  ShoppingCart,
  Car,
  ShoppingBag,
  Receipt,
  Film,
  HeartPulse,
  GraduationCap,
  Sparkles,
  MoreHorizontal,
  Briefcase,
  Laptop,
  TrendingUp,
  Gift,
  PlusCircle,
  HelpCircle,
  Tag,
  LucideProps,
} from 'lucide-react-native';

const ICON_MAP: Record<string, React.FC<LucideProps>> = {
  Utensils,
  ShoppingCart,
  Car,
  ShoppingBag,
  Receipt,
  Film,
  HeartPulse,
  GraduationCap,
  Sparkles,
  Tag,
  MoreHorizontal,
  Briefcase,
  Laptop,
  TrendingUp,
  Gift,
  PlusCircle,
};

export interface CategoryIconProps {
  iconKey: string;
  size?: number;
  color?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  iconKey,
  size = 20,
  color = '#FFFFFF',
}) => {
  const IconComponent = ICON_MAP[iconKey] || HelpCircle;
  return <IconComponent size={size} color={color} />;
};
