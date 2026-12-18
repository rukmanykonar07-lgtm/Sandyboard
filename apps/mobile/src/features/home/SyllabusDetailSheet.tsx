import { useMemo, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/design/AppText';
import { BookOpenCheck, CalendarDays, Check, ChevronDown, CircleDashed, Clock3, X } from 'lucide-react-native';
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
  const [selectedTerm, setSelectedTerm] = useState<number | null>(null);
  const [termPickerOpen, setTermPickerOpen] = useState(false);
  const [expandedSubjectId, setExpandedSubjectId] = useState<string | null>(null);
  const now = new Date();
  const today = dateKey(now);
  const start = period === 'Today'
    ? today
    : period === 'This week'
      ? dateKey(startOfWeek(now))
      : dateKey(new Date(now.getFullYear(), now.getMonth(), 1, 12));
  const availableTerms = [...new Set(subjects.map((subject) => subject.termNumber).filter((term): term is 1 | 2 | 3 | 4 => term !== null))].sort();
  const activeTerm = selectedTerm ?? availableTerms[0] ?? null;
  const visibleSubjects = activeTerm === null ? subjects : subjects.filter((subject) => subject.termNumber === activeTerm);
  const totals = summarizeSyllabusProgress(visibleSubjects);
  const totalUnits = totals.totalUnits;
  const completedUnits = totals.completedUnits;
  const coveredPercent = totals.percent;
  const activity = useMemo(() => visibleSubjects.map((subject) => ({
    subject,
    count: subject.completedUnitDates.filter((date) => date >= start && date <= today).length,
  })), [visibleSubjects, start, today]);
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
                <Text style={styles.coverageCount}>{completedUnits}<Text style={styles.coverageTotal}> / {totalUnits} topics</Text></Text>
                <Text style={styles.coverageHint}>{activeTerm ? `Term ${activeTerm} · ` : ''}Across {visibleSubjects.length} {visibleSubjects.length === 1 ? 'subject' : 'subjects'}</Text>
              </View>
              <View style={styles.percentBadge}><Text style={styles.percentValue}>{coveredPercent === null ? '—' : `${coveredPercent}%`}</Text><Text style={styles.percentLabel}>complete</Text></View>
            </View>

            {availableTerms.length > 0 ? <View style={styles.termPickerWrap}>
              <Pressable onPress={() => setTermPickerOpen((open) => !open)} style={styles.termPickerButton} accessibilityRole="button" accessibilityState={{ expanded: termPickerOpen }} accessibilityLabel={`Syllabus term: ${activeTerm ? `Term ${activeTerm}` : 'All terms'}`}>
                <View><Text style={styles.termPickerEyebrow}>SHOW TERM SYLLABUS</Text><Text style={styles.termPickerLabel}>{activeTerm ? `Term ${activeTerm}` : 'All terms'}</Text></View><ChevronDown size={17} color={colors.primaryDark} />
              </Pressable>
              {termPickerOpen ? <View style={styles.termPickerOptions}>{availableTerms.map((term) => <Pressable key={term} onPress={() => { setSelectedTerm(term); setTermPickerOpen(false); setExpandedSubjectId(null); }} style={styles.termPickerOption} accessibilityRole="button" accessibilityState={{ selected: term === activeTerm }}><Text style={styles.termPickerOptionText}>Term {term}</Text>{term === activeTerm ? <Check size={16} color={colors.primaryDark} /> : null}</Pressable>)}</View> : null}
            </View> : null}

            <View style={styles.activityHeading}>
              <View style={styles.activityIcon}><CalendarDays size={16} color={colors.primaryDark} /></View>
              <View style={styles.activityHeadingCopy}>
                <Text style={styles.sectionTitle}>Recent coverage</Text>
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

            {visibleSubjects.length ? <View style={styles.subjectList}>
              {activity.map(({ subject, count }, index) => {
                const percent = getSyllabusPercent(subject.completedUnits, subject.totalUnits) ?? 0;
                const barWidth = `${percent}%` as `${number}%`;
                const expanded = expandedSubjectId === subject.id;
                return <View key={subject.id} style={[styles.subjectRow, index === activity.length - 1 && styles.subjectRowLast]}>
                  <Pressable onPress={() => setExpandedSubjectId(expanded ? null : subject.id)} style={styles.subjectHeader} accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={`${subject.subjectName}: ${subject.completedUnits} of ${subject.totalUnits} topics covered. ${expanded ? 'Hide' : 'View'} topics`}>
                    <View style={styles.subjectCopy}>
                      <Text style={styles.subjectName}>{subject.subjectName}</Text>
                      <Text style={styles.subjectMeta}>{subject.completedUnits} of {subject.totalUnits} topics covered</Text>
                    </View>
                    <View style={styles.activityValue}><Text style={styles.subjectActivity}>{percent}%</Text><Text style={styles.activityPercent}>{count} recent</Text></View>
                  </Pressable>
                  <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: Math.max(subject.totalUnits, 1), now: Math.min(subject.completedUnits, subject.totalUnits) }} accessibilityLabel={`${subject.subjectName}: ${subject.completedUnits} of ${subject.totalUnits} topics covered overall, ${percent}%`}>
                    <View style={[styles.fill, { width: barWidth }]} />
                  </View>
                  {subject.currentUnit ? <Text style={styles.currentUnit}>In progress · {subject.currentUnit}</Text> : null}
                  {expanded ? <View style={styles.topicGroups}>
                    <TopicGroup title="Covered" icon={<Check size={13} color="#087B57" />} topics={subject.topics.filter((topic) => topic.status === 'completed')} tone="covered" />
                    <TopicGroup title="In progress" icon={<Clock3 size={13} color={colors.primaryDark} />} topics={subject.topics.filter((topic) => topic.status === 'in_progress')} tone="active" />
                    <TopicGroup title="To be covered" icon={<CircleDashed size={13} color={colors.muted} />} topics={subject.topics.filter((topic) => topic.status === 'planned')} tone="planned" />
                  </View> : null}
                </View>;
              })}
            </View> : <View style={styles.emptyState}><BookOpenCheck size={20} color={colors.primaryDark} /><Text style={styles.emptyTitle}>No subject plan has been shared</Text><Text style={styles.emptyCopy}>Covered topics will appear here when teachers publish a term syllabus.</Text></View>}

            {visibleSubjects.length && activityTotal === 0 ? <View style={styles.noActivity}><Text style={styles.noActivityTitle}>No new topics marked complete {period.toLowerCase()}</Text><Text style={styles.noActivityCopy}>The bars show overall syllabus coverage and include topics covered earlier.</Text></View> : null}
            <Text style={styles.sourceNote}>Coverage = distinct completed topics ÷ topics selected for this term. “Recent” counts topics completed during the selected period.</Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function TopicGroup({ title, icon, topics, tone }: { title: string; icon: ReactNode; topics: ParentSyllabusProgress['topics']; tone: 'covered' | 'active' | 'planned' }) {
  return <View style={styles.topicGroup}>
    <View style={styles.topicGroupHeading}>{icon}<Text style={styles.topicGroupTitle}>{title} · {topics.length}</Text></View>
    {topics.length ? topics.map((topic) => <View key={topic.id} style={styles.topicRow}><Text style={styles.topicCode}>{topic.code ?? '•'}</Text><View style={styles.topicCopy}><Text style={styles.topicTitle}>{topic.title}</Text>{topic.completedOn && tone === 'covered' ? <Text style={styles.topicDate}>Completed {shortDateLabel(topic.completedOn)}</Text> : null}</View></View>) : <Text style={styles.topicEmpty}>No topics in this group yet</Text>}
  </View>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(24, 34, 30, 0.42)' },
  sheet: { maxHeight: '93%', backgroundColor: colors.canvas, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 10, paddingHorizontal: 20, paddingBottom: 18 },
  grabber: { width: 38, height: 4, borderRadius: 4, backgroundColor: '#C7C9C2', alignSelf: 'center', marginBottom: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: colors.line },
  headerIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#E3EBFF', alignItems: 'center', justifyContent: 'center' },
  headerCopy: { flex: 1 }, eyebrow: { color: colors.primaryDark, fontSize: 11, letterSpacing: 0.9, fontWeight: '800' },
  title: { color: colors.ink, fontSize: 20, letterSpacing: -0.45, fontWeight: '800', marginTop: 3 },
  closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  scrollContent: { paddingTop: 15, paddingBottom: 12 },
  coverageCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 20, padding: 17, backgroundColor: colors.hero, overflow: 'hidden' },
  coverageText: { flex: 1 }, coverageLabel: { color: '#C6D3F4', fontSize: 11, letterSpacing: 0.8, fontWeight: '800' },
  coverageCount: { color: colors.white, fontSize: 29, letterSpacing: -0.8, fontWeight: '800', marginTop: 6 }, coverageTotal: { color: '#D4DDF2', fontSize: 15, fontWeight: '600' },
  coverageHint: { color: '#D4DDF2', fontSize: 12, marginTop: 2 },
  percentBadge: { width: 73, height: 73, borderRadius: 24, backgroundColor: '#304D9C', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  percentValue: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' }, percentLabel: { color: '#D9E3FF', fontSize: 11, marginTop: 1 },
  activityHeading: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 22, marginBottom: 13 },
  activityIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#E3EBFF', alignItems: 'center', justifyContent: 'center' }, activityHeadingCopy: { flex: 1 },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: '800', letterSpacing: -0.2 }, periodCaption: { color: colors.muted, fontSize: 11, marginTop: 3 },
  activityTotal: { color: colors.primaryDark, fontSize: 20, fontWeight: '800' },
  periodRow: { flexDirection: 'row', gap: 6, padding: 4, borderRadius: 14, backgroundColor: '#E9ECF5', marginBottom: 9 },
  periodTab: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderRadius: 11 }, periodTabActive: { backgroundColor: colors.surface, shadowColor: '#23376E', shadowOpacity: 0.08, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  periodText: { color: colors.muted, fontSize: 11, fontWeight: '700' }, periodTextActive: { color: colors.primaryDark, fontWeight: '800' },
  subjectList: { backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14 },
  subjectRow: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#E9EAF0' }, subjectRowLast: { borderBottomWidth: 0 },
  termPickerWrap: { marginBottom: 10 }, termPickerButton: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 13, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }, termPickerEyebrow: { color: colors.muted, fontSize: 11, letterSpacing: 0.7, fontWeight: '800' }, termPickerLabel: { color: colors.ink, fontSize: 12, fontWeight: '800', marginTop: 3 }, termPickerOptions: { marginTop: 5, padding: 5, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }, termPickerOption: { minHeight: 39, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10 }, termPickerOptionText: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  topicGroups: { marginTop: 12, gap: 12 }, topicGroup: { padding: 10, borderRadius: 13, backgroundColor: '#F7F8FC' }, topicGroupHeading: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }, topicGroupTitle: { color: colors.ink, fontSize: 11, fontWeight: '800' }, topicRow: { minHeight: 35, flexDirection: 'row', alignItems: 'flex-start', gap: 9, paddingVertical: 5, borderTopWidth: 1, borderTopColor: '#EAECF2' }, topicCode: { width: 25, color: colors.primaryDark, fontSize: 11, fontWeight: '800' }, topicCopy: { flex: 1 }, topicTitle: { color: colors.ink, fontSize: 11, lineHeight: 14, fontWeight: '600' }, topicDate: { color: colors.muted, fontSize: 11, marginTop: 2 }, topicEmpty: { color: colors.muted, fontSize: 11, paddingTop: 5 },
  subjectHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 }, subjectCopy: { flex: 1 }, subjectName: { color: colors.ink, fontSize: 14, fontWeight: '800' }, subjectMeta: { color: colors.muted, fontSize: 11, marginTop: 3 },
  activityValue: { alignItems: 'flex-end' }, subjectActivity: { color: colors.primaryDark, fontSize: 12, fontWeight: '800' }, activityPercent: { color: colors.muted, fontSize: 11, fontWeight: '700', marginTop: 2 }, track: { height: 8, borderRadius: 99, backgroundColor: '#E5EAF5', overflow: 'hidden', marginTop: 10 }, fill: { height: '100%', borderRadius: 99, backgroundColor: '#3975E8' },
  currentUnit: { color: colors.primaryDark, fontSize: 11, marginTop: 7 },
  noActivity: { borderRadius: 15, borderWidth: 1, borderColor: '#DCE4F4', backgroundColor: '#EEF3FF', padding: 13, marginTop: 10 }, noActivityTitle: { color: colors.ink, fontSize: 12, fontWeight: '800' }, noActivityCopy: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  emptyState: { alignItems: 'center', padding: 22, borderRadius: 17, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }, emptyTitle: { color: colors.ink, fontSize: 14, fontWeight: '800', marginTop: 10 }, emptyCopy: { color: colors.muted, fontSize: 12, lineHeight: 17, textAlign: 'center', marginTop: 5 },
  sourceNote: { color: colors.muted, fontSize: 11, lineHeight: 15, marginTop: 12, textAlign: 'center' },
});
