import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/design/AppText';
import { BookOpenCheck, CalendarDays, X } from 'lucide-react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { colors } from '@/design/tokens';
import { dateKey, shortDateLabel, startOfWeek } from './home-date';
import { getSyllabusPercent, summarizeSyllabusProgress } from './syllabus-math';
import type { ParentLearner, ParentSyllabusProgress } from './home-types';

type Period = 'Today' | 'This week' | 'This month';
type Props = { visible: boolean; onClose: () => void; learner: ParentLearner; subjects: ParentSyllabusProgress[] };

const periods: Period[] = ['Today', 'This week', 'This month'];

export function SyllabusDetailSheet({ visible, onClose, learner, subjects }: Props) {
  const reducedMotion = useReducedMotion();
  const [period, setPeriod] = useState<Period>('This week');
  const now = new Date();
  const today = dateKey(now);
  const start = period === 'Today'
    ? today
    : period === 'This week'
      ? dateKey(startOfWeek(now))
      : dateKey(new Date(now.getFullYear(), now.getMonth(), 1, 12));
  const totals = summarizeSyllabusProgress(subjects);
  const totalUnits = totals.totalUnits;
  const completedUnits = totals.completedUnits;
  const coveredPercent = totals.percent;
  const activity = useMemo(() => subjects.map((subject) => ({
    subject,
    count: subject.completedUnitDates.filter((date) => date >= start && date <= today).length,
  })), [subjects, start, today]);
  const activityTotal = activity.reduce((sum, item) => sum + item.count, 0);
  const maxCount = Math.max(0, ...activity.map((item) => item.count));
  const periodLabel = period === 'Today'
    ? shortDateLabel(today, { weekday: 'long', day: 'numeric', month: 'long' })
    : `${shortDateLabel(start)} – ${shortDateLabel(today)}`;
  const firstName = learner.preferredName || learner.fullName.split(' ')[0];

  return (
    <Modal visible={visible} transparent animationType={reducedMotion ? 'none' : 'slide'} onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close syllabus coverage" />
        <View style={styles.sheet} accessibilityRole="dialog" accessibilityLabel="Syllabus coverage">
          <View style={styles.grabber} />
          <View style={styles.header}>
            <View style={styles.headerIcon}><BookOpenCheck size={19} color={colors.primaryDark} /></View>
            <View style={styles.headerCopy}>
              <Text style={styles.eyebrow}>SYLLABUS PROGRESS</Text>
              <Text style={styles.title}>{firstName}’s syllabus</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeButton} accessibilityRole="button" accessibilityLabel="Close syllabus details"><X size={19} color={colors.ink} /></Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.coverageCard}>
              <View style={styles.coverageText}>
                <Text style={styles.coverageLabel}>COVERED SO FAR</Text>
                <Text style={styles.coverageCount}>{completedUnits}<Text style={styles.coverageTotal}> / {totalUnits} units</Text></Text>
                <Text style={styles.coverageHint}>Across {subjects.length} {subjects.length === 1 ? 'subject' : 'subjects'}</Text>
              </View>
              <View style={styles.percentBadge}><Text style={styles.percentValue}>{coveredPercent === null ? '—' : `${coveredPercent}%`}</Text><Text style={styles.percentLabel}>complete</Text></View>
            </View>

            <View style={styles.activityHeading}>
              <View style={styles.activityIcon}><CalendarDays size={16} color={colors.primaryDark} /></View>
              <View style={styles.activityHeadingCopy}>
                <Text style={styles.sectionTitle}>Units completed</Text>
                <Text style={styles.periodCaption}>{periodLabel}</Text>
              </View>
              <Text style={styles.activityTotal}>{activityTotal}</Text>
            </View>

            <View style={styles.periodRow} accessibilityRole="tablist" accessibilityLabel="Syllabus activity period">
              {periods.map((item) => {
                const selected = item === period;
                return <Pressable key={item} onPress={() => setPeriod(item)} style={[styles.periodTab, selected && styles.periodTabActive]} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={selected ? `${item}, selected` : item}>
                  <Text style={[styles.periodText, selected && styles.periodTextActive]}>{item}</Text>
                </Pressable>;
              })}
            </View>

            {subjects.length ? <View style={styles.subjectList}>
              {activity.map(({ subject, count }, index) => {
                const percent = getSyllabusPercent(count, subject.totalUnits) ?? 0;
                const barWidth = `${percent}%` as `${number}%`;
                return <View key={subject.id} style={[styles.subjectRow, index === activity.length - 1 && styles.subjectRowLast]}>
                  <View style={styles.subjectHeader}>
                    <View style={styles.subjectCopy}>
                      <Text style={styles.subjectName}>{subject.subjectName}</Text>
                      <Text style={styles.subjectMeta}>{subject.completedUnits} of {subject.totalUnits} covered overall</Text>
                    </View>
                    <View style={styles.activityValue}><Text style={styles.subjectActivity}>{count} {count === 1 ? 'unit' : 'units'}</Text><Text style={styles.activityPercent}>{percent}%</Text></View>
                  </View>
                  <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: Math.max(subject.totalUnits, 1), now: Math.min(count, subject.totalUnits) }} accessibilityLabel={`${subject.subjectName}: ${count} of ${subject.totalUnits} total units completed ${period.toLowerCase()}, ${percent}%`}>
                    <View style={[styles.fill, { width: barWidth }]} />
                  </View>
                  {subject.currentUnit ? <Text style={styles.currentUnit}>Now: {subject.currentUnit}</Text> : null}
                </View>;
              })}
            </View> : <View style={styles.emptyState}><BookOpenCheck size={20} color={colors.primaryDark} /><Text style={styles.emptyTitle}>No subject plan has been shared</Text><Text style={styles.emptyCopy}>Completed units will appear here when the centre publishes its syllabus.</Text></View>}

            {subjects.length && activityTotal === 0 ? <View style={styles.noActivity}><Text style={styles.noActivityTitle}>No units marked complete {period.toLowerCase()}</Text><Text style={styles.noActivityCopy}>The overall coverage above still includes units completed earlier.</Text></View> : null}
            <Text style={styles.sourceNote}>Each bar shows units completed in this period as a share of that subject’s total units. Overall coverage includes units completed earlier.</Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(24, 34, 30, 0.42)' },
  sheet: { maxHeight: '93%', backgroundColor: colors.canvas, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 10, paddingHorizontal: 20, paddingBottom: 18 },
  grabber: { width: 38, height: 4, borderRadius: 4, backgroundColor: '#C7C9C2', alignSelf: 'center', marginBottom: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: colors.line },
  headerIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#E3EBFF', alignItems: 'center', justifyContent: 'center' },
  headerCopy: { flex: 1 }, eyebrow: { color: colors.primaryDark, fontSize: 10, letterSpacing: 0.9, fontWeight: '800' },
  title: { color: colors.ink, fontSize: 20, letterSpacing: -0.45, fontWeight: '800', marginTop: 3 },
  closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  scrollContent: { paddingTop: 15, paddingBottom: 12 },
  coverageCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 20, padding: 17, backgroundColor: colors.hero, overflow: 'hidden' },
  coverageText: { flex: 1 }, coverageLabel: { color: '#C6D3F4', fontSize: 10, letterSpacing: 0.8, fontWeight: '800' },
  coverageCount: { color: colors.white, fontSize: 29, letterSpacing: -0.8, fontWeight: '800', marginTop: 6 }, coverageTotal: { color: '#D4DDF2', fontSize: 15, fontWeight: '600' },
  coverageHint: { color: '#D4DDF2', fontSize: 12, marginTop: 2 },
  percentBadge: { width: 73, height: 73, borderRadius: 24, backgroundColor: '#304D9C', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  percentValue: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' }, percentLabel: { color: '#D9E3FF', fontSize: 9, marginTop: 1 },
  activityHeading: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 22, marginBottom: 13 },
  activityIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#E3EBFF', alignItems: 'center', justifyContent: 'center' }, activityHeadingCopy: { flex: 1 },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: '800', letterSpacing: -0.2 }, periodCaption: { color: colors.muted, fontSize: 11, marginTop: 3 },
  activityTotal: { color: colors.primaryDark, fontSize: 20, fontWeight: '800' },
  periodRow: { flexDirection: 'row', gap: 6, padding: 4, borderRadius: 14, backgroundColor: '#E9ECF5', marginBottom: 9 },
  periodTab: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderRadius: 11 }, periodTabActive: { backgroundColor: colors.surface, shadowColor: '#23376E', shadowOpacity: 0.08, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  periodText: { color: colors.muted, fontSize: 11, fontWeight: '700' }, periodTextActive: { color: colors.primaryDark, fontWeight: '800' },
  subjectList: { backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14 },
  subjectRow: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#E9EAF0' }, subjectRowLast: { borderBottomWidth: 0 },
  subjectHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 }, subjectCopy: { flex: 1 }, subjectName: { color: colors.ink, fontSize: 14, fontWeight: '800' }, subjectMeta: { color: colors.muted, fontSize: 11, marginTop: 3 },
  activityValue: { alignItems: 'flex-end' }, subjectActivity: { color: colors.primaryDark, fontSize: 12, fontWeight: '800' }, activityPercent: { color: colors.muted, fontSize: 9, fontWeight: '700', marginTop: 2 }, track: { height: 8, borderRadius: 99, backgroundColor: '#E5EAF5', overflow: 'hidden', marginTop: 10 }, fill: { height: '100%', borderRadius: 99, backgroundColor: '#3975E8' },
  currentUnit: { color: colors.primaryDark, fontSize: 11, marginTop: 7 },
  noActivity: { borderRadius: 15, borderWidth: 1, borderColor: '#DCE4F4', backgroundColor: '#EEF3FF', padding: 13, marginTop: 10 }, noActivityTitle: { color: colors.ink, fontSize: 12, fontWeight: '800' }, noActivityCopy: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  emptyState: { alignItems: 'center', padding: 22, borderRadius: 17, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }, emptyTitle: { color: colors.ink, fontSize: 14, fontWeight: '800', marginTop: 10 }, emptyCopy: { color: colors.muted, fontSize: 12, lineHeight: 17, textAlign: 'center', marginTop: 5 },
  sourceNote: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 12, textAlign: 'center' },
});
