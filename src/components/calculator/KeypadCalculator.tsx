import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { Delete, Check } from 'lucide-react-native';
import { Text } from '@/components/ui';
import { useTheme } from '@/theme';

export interface KeypadCalculatorProps {
  initialValue?: string;
  onConfirm: (finalAmountString: string) => void;
  onChangeAmount?: (amountString: string) => void;
  style?: ViewStyle;
}

export const KeypadCalculator: React.FC<KeypadCalculatorProps> = ({
  initialValue = '',
  onConfirm,
  onChangeAmount,
  style,
}) => {
  const { theme } = useTheme();
  const [expression, setExpression] = useState<string>(initialValue || '0');

  const evaluateExpression = (expr: string): string => {
    try {
      // Replace arithmetic symbols with JS operators
      const sanitized = expr.replace(/×/g, '*').replace(/÷/g, '/');
      // Only evaluate if it contains an operator and ends with a number
      if (!/[+\-*/]/.test(sanitized)) return expr;
      if (/[+\-*/.]$/.test(sanitized)) return expr; // incomplete expression

      // Safe arithmetic evaluator
      // eslint-disable-next-line no-new-func
      const result = Function(`'use strict'; return (${sanitized})`)();
      if (typeof result === 'number' && !isNaN(result) && isFinite(result)) {
        return String(Math.round(result * 100) / 100);
      }
      return expr;
    } catch {
      return expr;
    }
  };

  const handleKeyPress = (key: string) => {
    let nextExpr = expression;

    if (key === 'C') {
      nextExpr = '0';
    } else if (key === 'BACK') {
      if (nextExpr.length <= 1 || nextExpr === '0') {
        nextExpr = '0';
      } else {
        nextExpr = nextExpr.slice(0, -1);
      }
    } else if (key === '=') {
      nextExpr = evaluateExpression(nextExpr);
    } else if (['+', '-', '×', '÷'].includes(key)) {
      // If last char is already an operator, replace it
      if (/[+\-×÷]$/.test(nextExpr)) {
        nextExpr = nextExpr.slice(0, -1) + key;
      } else {
        // If there's an existing calculation, evaluate it first
        const evaluated = evaluateExpression(nextExpr);
        nextExpr = evaluated + key;
      }
    } else if (key === '.') {
      // Ensure only one dot per number segment
      const segments = nextExpr.split(/[+\-×÷]/);
      const currentSegment = segments[segments.length - 1];
      if (!currentSegment.includes('.')) {
        nextExpr = nextExpr + '.';
      }
    } else {
      // Digits 0-9, 00
      if (nextExpr === '0' && key !== '.') {
        nextExpr = key;
      } else {
        // Limit decimal places to 2
        const segments = nextExpr.split(/[+\-×÷]/);
        const currentSegment = segments[segments.length - 1];
        if (currentSegment.includes('.')) {
          const decimals = currentSegment.split('.')[1];
          if (decimals && decimals.length >= 2) {
            return; // Don't append more than 2 decimals
          }
        }
        nextExpr = nextExpr + key;
      }
    }

    setExpression(nextExpr);
    if (onChangeAmount) {
      const evaluated = evaluateExpression(nextExpr);
      onChangeAmount(evaluated);
    }
  };

  const handleDone = () => {
    const finalVal = evaluateExpression(expression);
    setExpression(finalVal);
    onConfirm(finalVal);
  };

  const renderKey = (key: string, label?: React.ReactNode, isAction?: boolean, isOperator?: boolean) => {
    const isConfirmKey = key === 'DONE';

    return (
      <TouchableOpacity
        key={key}
        activeOpacity={0.7}
        onPress={() => (isConfirmKey ? handleDone() : handleKeyPress(key))}
        style={[
          styles.key,
          {
            backgroundColor: isConfirmKey
              ? theme.colors.primary
              : isOperator
              ? theme.colors.surfaceSubtle
              : theme.colors.surface,
            borderColor: theme.colors.borderSubtle,
          },
        ]}
      >
        {label ? (
          isConfirmKey && React.isValidElement(label)
            ? React.cloneElement(label as React.ReactElement<{ color?: string }>, {
                color: theme.colors.textInverse,
              })
            : label
        ) : (
          <Text
            variant="h2"
            weight={isOperator ? '600' : '500'}
            color={
              isConfirmKey
                ? 'inverse'
                : isOperator
                ? 'primary'
                : 'primary'
            }
          >
            {key}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surfaceSubtle }, style]}>
      {/* Keypad Grid */}
      <View style={styles.row}>
        {renderKey('C', undefined, true, true)}
        {renderKey('÷', undefined, true, true)}
        {renderKey('×', undefined, true, true)}
        {renderKey('BACK', <Delete size={22} color={theme.colors.expense} />, true, true)}
      </View>

      <View style={styles.row}>
        {renderKey('7')}
        {renderKey('8')}
        {renderKey('9')}
        {renderKey('-', undefined, true, true)}
      </View>

      <View style={styles.row}>
        {renderKey('4')}
        {renderKey('5')}
        {renderKey('6')}
        {renderKey('+', undefined, true, true)}
      </View>

      <View style={styles.row}>
        {renderKey('1')}
        {renderKey('2')}
        {renderKey('3')}
        {renderKey('=', undefined, true, true)}
      </View>

      <View style={styles.row}>
        {renderKey('00')}
        {renderKey('0')}
        {renderKey('.')}
        {renderKey('DONE', <Check size={26} color={theme.colors.textInverse} strokeWidth={2.5} />, true, false)}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 8,
    borderRadius: 20,
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 6,
  },
  key: {
    flex: 1,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
  },
});
