import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { useTheme } from '@/theme';
import { Text, Button, Spacer } from '@/components/ui';
import { ChevronLeft, ChevronRight, X, Calendar as CalendarIcon } from 'lucide-react-native';

interface DatePickerModalProps {
  visible: boolean;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  onClose: () => void;
  title?: string;
  maxDate?: Date;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const DatePickerModal: React.FC<DatePickerModalProps> = ({
  visible,
  selectedDate,
  onSelectDate,
  onClose,
  title = 'Select Date',
  maxDate,
}) => {
  const { theme, isDark } = useTheme();

  // Internal state for the month/year currently displayed
  const [viewDate, setViewDate] = useState<Date>(() => new Date(selectedDate || new Date()));
  const [tempDate, setTempDate] = useState<Date>(() => new Date(selectedDate || new Date()));

  useEffect(() => {
    if (visible) {
      const initial = selectedDate ? new Date(selectedDate) : new Date();
      setTempDate(initial);
      setViewDate(new Date(initial.getFullYear(), initial.getMonth(), 1));
    }
  }, [visible, selectedDate]);

  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();

  const handlePrevMonth = () => {
    setViewDate(new Date(viewYear, viewMonth - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(new Date(viewYear, viewMonth + 1, 1));
  };

  const handleJumpToToday = () => {
    const today = new Date();
    setTempDate(today);
    setViewDate(new Date(today.getFullYear(), today.getMonth(), 1));
  };

  const handleConfirm = () => {
    onSelectDate(tempDate);
    onClose();
  };

  // Month navigation calculation
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay();

  // Generate days grid
  const days: (number | null)[] = [];
  for (let i = 0; i < firstDayIndex; i++) {
    days.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    days.push(d);
  }

  const monthName = viewDate.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const today = new Date();

  const isSameDay = (d1: Date, d2: Date) => {
    return (
      d1.getDate() === d2.getDate() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getFullYear() === d2.getFullYear()
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
                theme.shadows.lg,
              ]}
            >
              {/* Header */}
              <View style={styles.headerRow}>
                <View style={styles.titleWithIcon}>
                  <CalendarIcon size={18} color={theme.colors.primary} />
                  <Text variant="h3" weight="700" style={{ marginLeft: 8 }}>
                    {title}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={onClose}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={[styles.closeBtn, { backgroundColor: theme.colors.surfaceSubtle }]}
                >
                  <X size={16} color={theme.colors.textMuted} />
                </TouchableOpacity>
              </View>

              <Spacer y="sm" />

              {/* Month Navigation */}
              <View
                style={[
                  styles.monthNav,
                  { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.borderSubtle },
                ]}
              >
                <TouchableOpacity
                  onPress={handlePrevMonth}
                  style={styles.navArrowBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.7}
                >
                  <ChevronLeft size={20} color={theme.colors.textPrimary} />
                </TouchableOpacity>

                <Text variant="bodyMedium" weight="700" color="primary">
                  {monthName}
                </Text>

                <TouchableOpacity
                  onPress={handleNextMonth}
                  style={styles.navArrowBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.7}
                >
                  <ChevronRight size={20} color={theme.colors.textPrimary} />
                </TouchableOpacity>
              </View>

              <Spacer y="sm" />

              {/* Weekday Names */}
              <View style={styles.weekdaysRow}>
                {WEEKDAYS.map((w, idx) => (
                  <View key={w} style={styles.weekdayCol}>
                    <Text
                      variant="caption"
                      weight="600"
                      color={idx === 0 || idx === 6 ? 'muted' : 'secondary'}
                      align="center"
                    >
                      {w}
                    </Text>
                  </View>
                ))}
              </View>

              <Spacer y="xs" />

              {/* Days Grid */}
              <View style={styles.daysGrid}>
                {days.map((dayNum, index) => {
                  if (dayNum === null) {
                    return <View key={`empty-${index}`} style={styles.dayCell} />;
                  }

                  const thisDate = new Date(viewYear, viewMonth, dayNum);
                  const isSelected = isSameDay(thisDate, tempDate);
                  const isTodayDate = isSameDay(thisDate, today);
                  const isFutureDate = maxDate ? thisDate > maxDate : false;

                  return (
                    <TouchableOpacity
                      key={`day-${dayNum}`}
                      style={styles.dayCell}
                      disabled={isFutureDate}
                      onPress={() => setTempDate(thisDate)}
                      activeOpacity={0.7}
                    >
                      <View
                        style={[
                          styles.dayCircle,
                          isSelected && {
                            backgroundColor: theme.colors.primary,
                          },
                          isTodayDate && !isSelected && {
                            borderWidth: 1.5,
                            borderColor: theme.colors.primary,
                          },
                        ]}
                      >
                        <Text
                          variant="captionMedium"
                          weight={isSelected || isTodayDate ? '700' : '500'}
                          color={
                            isSelected
                              ? 'inverse'
                              : isFutureDate
                              ? 'muted'
                              : isTodayDate
                              ? 'primary'
                              : 'primary'
                          }
                        >
                          {dayNum}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Spacer y="md" />

              {/* Bottom Actions */}
              <View style={styles.bottomActionsRow}>
                <TouchableOpacity
                  onPress={handleJumpToToday}
                  style={[styles.todayQuickBtn, { borderColor: theme.colors.border }]}
                  activeOpacity={0.7}
                >
                  <Text variant="captionMedium" weight="600" color="primary">
                    Jump to Today
                  </Text>
                </TouchableOpacity>

                <View style={styles.confirmButtons}>
                  <Button
                    title="Cancel"
                    variant="outline"
                    size="sm"
                    onPress={onClose}
                  />
                  <Button
                    title="Confirm"
                    variant="primary"
                    size="sm"
                    onPress={handleConfirm}
                  />
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  navArrowBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdaysRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  weekdayCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  todayQuickBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  confirmButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
