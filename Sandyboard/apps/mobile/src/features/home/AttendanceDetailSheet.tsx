import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { AppText as Text } from '@/design/AppText';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { colors, radii } from '@/design/tokens';
import { dateFromKey, dateKey, fullDateLabel, monthDays, monthLabel } from './home-date';
import { countAttendance, statusLabel, statusForDay } from './attendance-utils';
import { getAttendanceForMonth } from './home-service';
import type { HomeSession, ParentLearner } from './home-types';

type Props = {
  visible: boolean;
  onClose: () => void;
  learner: ParentLearner;
  recentSessions: HomeSession[];
  demo: boolean;
};

const weekLabels = [
  { short: 'M', full: 'Monday' },
  { short: 'T', full: 'Tuesday' },
  { short: 'W', full: 'Wednesday' },
  { short: 'T', full: 'Thursday' },
  { short: 'F', full: 'Friday' },
  { short: 'S', full: 'Saturday' },
  { short: 'S', full: 'Sunday' },
];

export function AttendanceDetailSheet({ visible, onClose, learner, recentSessions, demo }: Props) {
  const reducedMotion = useReducedMotion();
  const [month, setMonth] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(() => dateKey(new Date()));
  const monthKey = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;

  useEffect(() => {
    if (!visible) return;
    const today = new Date();
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1, 12));
    setSelectedDay(dateKey(today));
  }, [visible]);

  const attendanceQuery = useQuery({
    queryKey: ['attendance-month', demo ? 'sample' : learner.id, monthKey],
    enabled: visible,
    queryFn: async () => {
      if (demo) {
        const first = dateKey(new Date(month.getFullYear(), month.getMonth(), 1, 12));
        const next = dateKey(new Date(month.getFullYear(), month.getMonth() + 1, 1, 12));
        return recentSessions.filter((session) => session.date >= first && session.date < next);
      }
      return getAttendanceForMonth(learner, month);
    },
  });

  const sessions = attendanceQuery.data ?? [];
  const days = monthDays(month);
  const selectedSessions = sessions.filter((session) => session.date === selectedDay);
  const counts = useMemo(() => countAttendance(sessions), [sessions]);
  const recordedDays = {
    present: [...new Set(sessions.filter((session) => session.status === 'present').map((session) => session.date))],
    absent: [...new Set(sessions.filter((session) => session.status === 'absent').map((session) => session.date))],
    late: [...new Set(sessions.filter((session) => session.status === 'late').map((session) => session.date))],
  };

  function changeMonth(delta: number) {
    const next = new Date(month.getFullYear(), month.getMonth() + delta, 1, 12);
    setMonth(next);
    setSelectedDay(dateKey(next));
  }

  const greetingName = learner.preferredName || learner.fullName.split(' ')[0];

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reducedMotion ? 'none' : 'slide'}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close attendance details" />
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <View style={styles.sheetHeader}>
            <View style={styles.headerIcon}><CalendarDays size={19} color={colors.primaryDark} /></View>
            <View style={styles.headerText}>
              <Text style={styles.kicker}>ATTENDANCE</Text>
              <Text style={styles.sheetTitle}>{greetingName}’s month</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeButton} accessibilityRole="button" accessibilityLabel="Close details">
              <X size={19} color={colors.ink} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.monthHeading}>
              <Pressable onPress={() => changeMonth(-1)} style={styles.monthButton} accessibilityRole="button" accessibilityLabel="Previous month">
                <ChevronLeft size={21} color={colors.ink} />
              </Pressable>
              <Text style={styles.monthLabel} accessibilityRole="header">{monthLabel(month)}</Text>
              <Pressable onPress={() => changeMonth(1)} style={styles.monthButton} accessibilityRole="button" accessibilityLabel="Next month">
                <ChevronRight size={21} color={colors.ink} />
              </Pressable>
            </View>

            <View style={styles.calendarCard}>
              <View style={styles.weekdayRow}>
                {weekLabels.map((weekday, index) => (
                  <Text key={`${weekday.full}-${index}`} style={styles.weekday} accessibilityLabel={weekday.full}>
                    {weekday.short}
                  </Text>
                ))}
              </View>
              <View style={styles.calendarGrid}>
                {days.map((day) => {
                  const key = dateKey(day);
                  const inMonth = day.getMonth() === month.getMonth();
                  const daySessions = sessions.filter((session) => session.date === key);
                  const dayStatus = statusForDay(daySessions);
                  const selected = key === selectedDay;
                  const dots = [...new Set(daySessions.map((session) => session.status))].slice(0, 3);
                  return (
                    <Pressable
                      key={key}
                      onPress={() => setSelectedDay(key)}
                      style={styles.dayCell}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`${fullDateLabel(key)}. ${statusLabel(dayStatus)}`}
                    >
                      <View style={[styles.dayNumberWrap, selected && styles.dayNumberSelected]}>
                        <Text style={[
                          styles.dayNumber,
                          !inMonth && styles.dayOutsideMonth,
                          selected && styles.dayNumberSelectedText,
                        ]}>
                          {day.getDate()}
                        </Text>
                      </View>
                      <View style={styles.dayDots}>
                        {dots.map((status, index) => (
                          <View key={`${key}-${status}-${index}`} style={[styles.dot, { backgroundColor: colorForStatus(status) }]} />
                        ))}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.legend}>
                <LegendDot color={colors.positive} label="Present" />
                <LegendDot color={colors.absent} label="Absent" />
                <LegendDot color={colors.caution} label="Late" />
                <LegendDot color={colors.pending} label="Not posted" />
              </View>
            </View>

            <View style={styles.selectedDayCard}>
              <View style={styles.selectedDayTop}>
                <Text style={styles.selectedDate}>{fullDateLabel(selectedDay)}</Text>
                <Text style={styles.selectedStatus}>{statusLabel(dayStatusFor(selectedSessions))}</Text>
              </View>
              {selectedSessions.length > 0 ? selectedSessions.map((session) => (
                <View key={session.id} style={styles.selectedSessionRow}>
                  <View style={[styles.sessionMarker, { backgroundColor: colorForStatus(session.status) }]} />
                  <Text style={styles.sessionName}>{session.subjectName}</Text>
                  <Text style={styles.sessionStatus}>{statusLabel(session.status)}</Text>
                </View>
              )) : (
                <Text style={styles.noClassCopy}>No class updates are recorded for this day.</Text>
              )}
            </View>

            {attendanceQuery.isLoading ? (
              <View style={styles.loadingRow}><ActivityIndicator color={colors.primary} /><Text style={styles.mutedText}>Loading this month…</Text></View>
            ) : attendanceQuery.isError ? (
              <View style={styles.errorCard}>
                <Text style={styles.errorTitle}>Attendance could not be loaded</Text>
                <Text style={styles.mutedText}>Your month view is still open. Try again when the connection is back.</Text>
                <Pressable onPress={() => void attendanceQuery.refetch()} style={styles.retryButton} accessibilityRole="button">
                  <Text style={styles.retryText}>Try again</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <View style={styles.summaryCard}>
                  <Text style={styles.sectionTitle}>Recorded this month</Text>
                  <View style={styles.countRow}>
                    <CountPill label="Present" count={counts.present} color={colors.positive} />
                    <CountPill label="Absent" count={counts.absent} color={colors.absent} />
                    <CountPill label="Late" count={counts.late} color={colors.caution} />
                    <CountPill label="Excused" count={counts.excused} color={colors.primaryDark} />
                  </View>
                  {counts.notRecorded ? (
                    <Text style={styles.helperCopy}>{counts.notRecorded} class {counts.notRecorded === 1 ? 'day has' : 'days have'} no attendance update yet.</Text>
                  ) : null}
                </View>

                <View style={styles.datesCard}>
                  <Text style={styles.sectionTitle}>Days at a glance</Text>
                  <DateGroup color={colors.positive} title="Present" dates={recordedDays.present} />
                  <DateGroup color={colors.absent} title="Absent" dates={recordedDays.absent} />
                  {recordedDays.late.length ? <DateGroup color={colors.caution} title="Arrived late" dates={recordedDays.late} /> : null}
                  {sessions.length === 0 ? (
                    <Text style={styles.noClassCopy}>No class updates have been posted for this month yet.</Text>
                  ) : null}
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function dayStatusFor(sessions: HomeSession[]) {
  if (sessions.length === 0) return 'none' as const;
  const statuses = [...new Set(sessions.map((session) => session.status))];
  if (statuses.length > 1) return 'mixed' as const;
  return statuses[0];
}

function colorForStatus(status: string) {
  if (status === 'present') return colors.positive;
  if (status === 'absent') return colors.absent;
  if (status === 'late') return colors.caution;
  if (status === 'excused') return colors.primary;
  if (status === 'mixed') return colors.heroSoft;
  return colors.pending;
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: color }]} /><Text style={styles.legendLabel}>{label}</Text></View>;
}

function CountPill({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <View style={styles.countPill}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <View><Text style={styles.countValue}>{count}</Text><Text style={styles.countLabel}>{label}</Text></View>
    </View>
  );
}

function DateGroup({ color, title, dates }: { color: string; title: string; dates: string[] }) {
  return (
    <View style={styles.dateGroup}>
      <View style={[styles.legendDot, styles.dateGroupDot, { backgroundColor: color }]} />
      <Text style={styles.dateGroupTitle}>{title}</Text>
      <Text style={styles.dateGroupDates}>
        {dates.length ? dates.map((date) => new Intl.DateTimeFormat('en-IN', { day: 'numeric' }).format(dateFromKey(date))).join(', ') : '—'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(24, 34, 30, 0.42)' },
  sheet: { maxHeight: '94%', backgroundColor: colors.canvas, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 10, paddingHorizontal: 20, paddingBottom: 20 },
  grabber: { alignSelf: 'center', width: 38, height: 4, borderRadius: 4, backgroundColor: '#C7C9C2', marginBottom: 16 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 17, borderBottomWidth: 1, borderBottomColor: colors.line },
  headerIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1 },
  kicker: { color: colors.primaryDark, fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: 3 },
  sheetTitle: { color: colors.ink, fontSize: 20, fontWeight: '700', letterSpacing: -0.4 },
  closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: colors.surface },
  scrollContent: { paddingBottom: 16 },
  monthHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, marginBottom: 12 },
  monthButton: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  monthLabel: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  calendarCard: { backgroundColor: colors.surface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 10, paddingTop: 12, paddingBottom: 11 },
  weekdayRow: { flexDirection: 'row', marginBottom: 4 },
  weekday: { width: '14.285%', textAlign: 'center', color: colors.muted, fontSize: 11, fontWeight: '700', paddingVertical: 5 },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.285%', height: 51, alignItems: 'center', justifyContent: 'center' },
  dayNumberWrap: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  dayNumberSelected: { backgroundColor: colors.primaryDark },
  dayNumber: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  dayOutsideMonth: { color: '#B7BBB5' },
  dayNumberSelectedText: { color: colors.white, fontWeight: '700' },
  dayDots: { position: 'absolute', bottom: 1, height: 5, flexDirection: 'row', alignItems: 'center', gap: 3 },
  dot: { width: 4, height: 4, borderRadius: 2 },
  legend: { flexDirection: 'row', justifyContent: 'space-around', flexWrap: 'wrap', gap: 10, borderTopWidth: 1, borderTopColor: '#F0EEE7', marginTop: 8, paddingTop: 11 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { color: colors.muted, fontSize: 11 },
  selectedDayCard: { marginTop: 14, backgroundColor: colors.primaryTint, borderRadius: radii.md, paddingHorizontal: 15, paddingVertical: 13 },
  selectedDayTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 },
  selectedDate: { flex: 1, color: colors.ink, fontSize: 14, fontWeight: '700' },
  selectedStatus: { color: colors.primaryDark, fontSize: 11, fontWeight: '700' },
  selectedSessionRow: { flexDirection: 'row', alignItems: 'center', minHeight: 28, gap: 8 },
  sessionMarker: { width: 7, height: 7, borderRadius: 4 },
  sessionName: { color: colors.ink, fontSize: 13, fontWeight: '600', flex: 1 },
  sessionStatus: { color: colors.muted, fontSize: 12 },
  noClassCopy: { color: colors.muted, fontSize: 13, lineHeight: 19, paddingVertical: 5 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 18 },
  mutedText: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  errorCard: { marginTop: 14, borderRadius: radii.md, padding: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  errorTitle: { color: colors.ink, fontSize: 15, fontWeight: '700', marginBottom: 5 },
  retryButton: { alignSelf: 'flex-start', marginTop: 11, minHeight: 40, paddingHorizontal: 13, borderRadius: 12, justifyContent: 'center', backgroundColor: colors.primaryTint },
  retryText: { color: colors.primaryDark, fontSize: 13, fontWeight: '700' },
  summaryCard: { marginTop: 14, backgroundColor: colors.surface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, padding: 15 },
  sectionTitle: { color: colors.ink, fontSize: 15, fontWeight: '700', marginBottom: 12 },
  countRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  countPill: { minWidth: '47%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F7F6F0', borderRadius: 13, paddingHorizontal: 11, paddingVertical: 9 },
  countValue: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  countLabel: { color: colors.muted, fontSize: 11, marginTop: 1 },
  helperCopy: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 12 },
  datesCard: { marginTop: 14, backgroundColor: colors.surface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, padding: 15 },
  dateGroup: { flexDirection: 'row', alignItems: 'center', minHeight: 36, gap: 9 },
  dateGroupDot: { width: 7, height: 7 },
  dateGroupTitle: { color: colors.ink, fontSize: 12, fontWeight: '600', minWidth: 78 },
  dateGroupDates: { flex: 1, color: colors.muted, fontSize: 12, textAlign: 'right' },
});
