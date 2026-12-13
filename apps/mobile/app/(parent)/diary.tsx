import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/design/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookOpenText, CalendarDays, ChevronLeft, ChevronRight, ClipboardCheck, Clock3, NotebookPen } from 'lucide-react-native';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { useParentHome } from '@/features/home/use-parent-home';
import { addDays, dateFromKey, dateKey, fullDateLabel, monthDays, monthLabel, startOfWeek } from '@/features/home/home-date';
import type { HomeSession } from '@/features/home/home-types';
import { colors, motion, radii, spacing } from '@/design/tokens';
import { useParentLearnerSelection } from '@/providers/ParentLearnerProvider';

const weekdays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export default function DiaryRoute() {
  const { data, isLoading, isError, isRefetching, refetch } = useParentHome();
  const reducedMotion = useReducedMotion();
  const { selectedLearnerId, setSelectedLearnerId } = useParentLearnerSelection();
  const [selectedDay, setSelectedDay] = useState(() => dateKey(new Date()));
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1, 12));
  const [monthOpen, setMonthOpen] = useState(false);
  const learner = data?.learners.find((item) => item.id === selectedLearnerId) ?? data?.learners[0];
  const sessions = useMemo(() => data?.sessions.filter((session) => session.learnerId === learner?.id) ?? [], [data?.sessions, learner?.id]);
  const days = useMemo(() => monthDays(visibleMonth), [visibleMonth]);
  const calendarWeeks = useMemo(() => Array.from({ length: 6 }, (_, index) => days.slice(index * 7, (index + 1) * 7)), [days]);
  const selectedSessions = sessions.filter((session) => session.date === selectedDay && (session.taughtSummary || session.homework));
  const monthSessions = sessions.filter((session) => session.date.startsWith(`${visibleMonth.getFullYear()}-${String(visibleMonth.getMonth() + 1).padStart(2, '0')}`));
  const entrance = (delay: number) => reducedMotion ? undefined : FadeInDown.duration(motion.standard).delay(delay);

  if (isLoading && !data) return <StateScreen title="Loading the class diary…" copy="Gathering the latest lessons and homework." />;
  if (isError && !data) return <StateScreen title="The diary didn’t load" copy="Check your connection and try again." action={() => void refetch()} />;
  if (!data || !learner) return <StateScreen title="No learner linked yet" copy="When your centre links a learner to this account, their published class diary will appear here." />;

  const firstName = learner.preferredName || learner.fullName.split(' ')[0];
  const weekStart = startOfWeek(dateFromKey(selectedDay));
  const week = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const hasDiary = (key: string) => sessions.some((session) => session.date === key && (session.taughtSummary || session.homework));

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.primary} colors={[colors.primary]} />}
      >
        <Animated.View entering={entrance(0)} style={styles.topline}>
          <View style={styles.brand}><View style={styles.brandMark} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><View style={styles.markSquare} /><View style={[styles.markSquare, styles.markAccent]} /><View style={[styles.markSquare, styles.markAccent]} /><View style={styles.markSquare} /></View><Text style={styles.brandText}>sandyboard</Text></View>
          <View style={styles.liveBadge}><View style={styles.liveDot} /><Text style={styles.liveText}>CLASS DIARY</Text></View>
        </Animated.View>

        <Animated.View entering={entrance(45)} style={styles.intro}>
          <Text style={styles.title}>A day in class.</Text>
          <Text style={styles.subtitle}>Lessons and homework, shared as they happen.</Text>
        </Animated.View>

        {data.learners.length > 1 ? (
          <Animated.View entering={entrance(80)} style={styles.learnerRow}>
            {data.learners.map((item) => <Pressable key={item.id} onPress={() => { setSelectedLearnerId(item.id); setSelectedDay(dateKey(new Date())); }} style={[styles.learnerChip, item.id === learner.id && styles.learnerChipActive]} accessibilityRole="button" accessibilityState={{ selected: item.id === learner.id }}><Text style={[styles.learnerChipText, item.id === learner.id && styles.learnerChipTextActive]}>{item.preferredName || item.fullName.split(' ')[0]}</Text></Pressable>)}
          </Animated.View>
        ) : null}

        <Animated.View entering={entrance(90)} style={styles.monthHeading}>
          <View style={styles.monthLabel}><CalendarDays size={17} color={colors.primaryDark} strokeWidth={1.9} /><Text style={styles.monthText}>{monthLabel(visibleMonth)}</Text></View>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: monthOpen }} accessibilityLabel={monthOpen ? 'Hide month calendar' : 'View month calendar'} style={styles.monthToggle} onPress={() => setMonthOpen((open) => !open)}>
            <Text style={styles.monthToggleText}>{monthOpen ? 'Hide month' : 'View month'}</Text>
            {monthOpen ? <ChevronLeft size={15} color={colors.primaryDark} /> : <ChevronRight size={15} color={colors.primaryDark} />}
          </Pressable>
        </Animated.View>

        {monthOpen ? <Animated.View entering={reducedMotion ? undefined : FadeInDown.duration(motion.fast)} style={styles.calendar}>
          <View style={styles.monthControls}>
            <Pressable accessibilityRole="button" accessibilityLabel="Previous month" hitSlop={8} style={styles.monthButton} onPress={() => setVisibleMonth((value) => new Date(value.getFullYear(), value.getMonth() - 1, 1, 12))}><ChevronLeft size={18} color={colors.ink} /></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Next month" hitSlop={8} style={styles.monthButton} onPress={() => setVisibleMonth((value) => new Date(value.getFullYear(), value.getMonth() + 1, 1, 12))}><ChevronRight size={18} color={colors.ink} /></Pressable>
          </View>
          <View style={styles.calendarGrid}>{weekdays.map((day, index) => <Text key={`${day}-${index}`} style={styles.weekday}>{day}</Text>)}</View>
          {calendarWeeks.map((calendarWeek, weekIndex) => <View key={`week-${weekIndex}`} style={styles.calendarGrid}>
            {calendarWeek.map((day) => {
              const key = dateKey(day);
              const inMonth = day.getMonth() === visibleMonth.getMonth();
              const isSelected = key === selectedDay;
              const isToday = key === dateKey(new Date());
              return <Pressable key={key} onPress={() => { setSelectedDay(key); if (!inMonth) setVisibleMonth(new Date(day.getFullYear(), day.getMonth(), 1, 12)); }} style={styles.dayCell} accessibilityRole="button" accessibilityLabel={`${fullDateLabel(key)}${hasDiary(key) ? ', diary posted' : ''}`} accessibilityState={{ selected: isSelected }}>
                <View style={[styles.dayNumberWrap, isSelected && styles.daySelected, isToday && !isSelected && styles.dayToday]}><Text style={[styles.dayNumber, !inMonth && styles.dayOutside, isSelected && styles.dayNumberSelected]}>{day.getDate()}</Text></View>
                <View style={[styles.dayIndicator, hasDiary(key) ? styles.dayHasEntry : null, isSelected && hasDiary(key) && styles.dayHasEntrySelected]} />
              </Pressable>;
            })}
          </View>)}
          <View style={styles.calendarFoot}>
            <View style={styles.legend}><View style={styles.legendDot} /><Text style={styles.legendText}>Diary posted</Text></View>
            <Text style={styles.monthCount}>{monthSessions.filter((item) => item.taughtSummary || item.homework).length} entries this month</Text>
          </View>
        </Animated.View> : null}

        <Animated.View entering={entrance(165)} style={styles.weekHeading}>
          <View><Text style={styles.sectionTitle}>This week</Text><Text style={styles.weekRange}>{dateFromKey(dateKey(week[0])).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – {dateFromKey(dateKey(week[6])).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</Text></View>
          <Pressable accessibilityRole="button" onPress={() => { const today = new Date(); setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1, 12)); setSelectedDay(dateKey(today)); }} style={styles.todayButton}><Text style={styles.todayButtonText}>Today</Text></Pressable>
        </Animated.View>
        <Animated.View entering={entrance(200)} style={styles.weekStrip}>
          {week.map((day) => {
            const key = dateKey(day); const selected = key === selectedDay;
            return <Pressable key={key} onPress={() => { setSelectedDay(key); if (day.getMonth() !== visibleMonth.getMonth()) setVisibleMonth(new Date(day.getFullYear(), day.getMonth(), 1, 12)); }} style={[styles.weekDay, selected && styles.weekDaySelected]} accessibilityRole="button" accessibilityLabel={fullDateLabel(key)} accessibilityState={{ selected }}>
              <Text style={[styles.weekDayName, selected && styles.weekDayNameSelected]}>{day.toLocaleDateString('en-IN', { weekday: 'short' })}</Text><Text style={[styles.weekDayDate, selected && styles.weekDayDateSelected]}>{day.getDate()}</Text><View style={[styles.weekMark, hasDiary(key) && styles.weekMarkHasEntry, selected && hasDiary(key) && styles.weekMarkSelected]} />
            </Pressable>;
          })}
        </Animated.View>

        <Animated.View entering={entrance(235)} style={styles.dayTitleRow}>
          <View><Text style={styles.sectionTitle}>{selectedDay === dateKey(new Date()) ? `${firstName}’s day` : fullDateLabel(selectedDay)}</Text><Text style={styles.daySub}>{selectedSessions.length ? `${selectedSessions.length} class ${selectedSessions.length === 1 ? 'entry' : 'entries'}` : 'Class updates for this day'}</Text></View>
          <Text style={styles.dateNumber}>{dateFromKey(selectedDay).getDate()}</Text>
        </Animated.View>

        {selectedSessions.length ? selectedSessions.map((session, index) => <Animated.View key={session.id} entering={entrance(270 + index * motion.stagger)}><DiaryEntry session={session} /></Animated.View>) : (
          <Animated.View entering={entrance(270)} style={styles.emptyState}>
            <View style={styles.emptyMark}><NotebookPen size={20} color={colors.primaryDark} strokeWidth={1.8} /></View>
            <View style={styles.emptyCopy}><Text style={styles.emptyTitle}>{sessions.some((session) => session.date === selectedDay) ? 'No diary note has been shared yet' : 'A quiet day'}</Text><Text style={styles.emptyText}>{sessions.some((session) => session.date === selectedDay) ? 'Your teacher may still be adding today’s lesson details.' : 'When a class diary is published for this day, the lesson and any homework will show here.'}</Text></View>
          </Animated.View>
        )}
        <Text style={styles.privacy}>Only diary notes shared by the centre are shown here.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function DiaryEntry({ session }: { session: HomeSession }) {
  const subject = subjectKind(session.subjectName);
  return <View style={styles.entry}>
    <View style={styles.entryHeader}><View style={[styles.subjectIcon, { backgroundColor: subject.tint }]}><SubjectMark kind={subject.kind} color={subject.color} /></View><View style={styles.entryHeading}><Text style={styles.subject}>{session.subjectName}</Text><Text style={styles.entryTime}>{session.startsAt ? new Date(`2000-01-01T${session.startsAt}`).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : 'Class session'}</Text></View><View style={styles.published}><ClipboardCheck size={13} color={colors.positive} /><Text style={styles.publishedText}>Shared</Text></View></View>
    {session.taughtSummary ? <View style={styles.entrySection}><View style={styles.entrySectionTitle}><NotebookPen size={15} color={colors.primaryDark} /><Text style={styles.label}>IN CLASS</Text></View><Text style={styles.body}>{session.taughtSummary}</Text></View> : null}
    {session.homework ? <View style={[styles.entrySection, styles.homeworkSection]}><View style={styles.entrySectionTitle}><Clock3 size={15} color={colors.caution} /><Text style={[styles.label, styles.homeworkLabel]}>HOMEWORK</Text></View><Text style={styles.body}>{session.homework}</Text></View> : null}
  </View>;
}

type SubjectKind = 'math' | 'science' | 'english' | 'social' | 'computer' | 'language' | 'generic';
function subjectKind(name: string): { kind: SubjectKind; color: string; tint: string } {
  const normalized = name.toLowerCase();
  if (/math|algebra|geometry|arithmetic/.test(normalized)) return { kind: 'math', color: '#4057C8', tint: '#EEF0FF' };
  if (/science|physics|chemistry|biology/.test(normalized)) return { kind: 'science', color: '#2A805D', tint: '#E8F4ED' };
  if (/english|literature|reading/.test(normalized)) return { kind: 'english', color: '#A75D35', tint: '#F8EEE7' };
  if (/history|geography|social|civics/.test(normalized)) return { kind: 'social', color: '#9A6A19', tint: '#F8F1DF' };
  if (/computer|coding|technology|ict/.test(normalized)) return { kind: 'computer', color: '#6452A8', tint: '#F0ECFA' };
  if (/language|hindi|sanskrit|spanish|french/.test(normalized)) return { kind: 'language', color: '#A34B70', tint: '#F8EAF0' };
  return { kind: 'generic', color: colors.primaryDark, tint: colors.primaryTint };
}

function SubjectMark({ kind, color }: { kind: SubjectKind; color: string }) {
  const common = { stroke: color, strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return <Svg width={23} height={23} viewBox="0 0 24 24">
    {kind === 'math' ? <><Path d="M4 19.5h16M6 18V5M6 18l12-10" {...common} /><Circle cx="6" cy="18" r="1.5" fill={color} /><Circle cx="18" cy="8" r="1.5" fill={color} /><Path d="m10 7 2-2 2 2M15 16l2 2 2-2" {...common} /></> : null}
    {kind === 'science' ? <><Ellipse cx="12" cy="12" rx="9" ry="3.7" {...common} transform="rotate(-35 12 12)" /><Ellipse cx="12" cy="12" rx="9" ry="3.7" {...common} transform="rotate(35 12 12)" /><Circle cx="12" cy="12" r="1.7" fill={color} /></> : null}
    {kind === 'english' ? <><Path d="M12 7c-2.5-2-5.2-2.2-8-1.2v12c2.8-1 5.5-.8 8 1.2 2.5-2 5.2-2.2 8-1.2v-12c-2.8-1-5.5-.8-8 1.2Z" {...common} /><Path d="M12 7v12M6.5 9h2.8M6.5 12h2.8m6.4-3h2.8m-2.8 3h2.8" {...common} /></> : null}
    {kind === 'social' ? <><Circle cx="12" cy="12" r="8.5" {...common} /><Ellipse cx="12" cy="12" rx="4" ry="8.5" {...common} /><Path d="M4 9h16M4 15h16" {...common} /></> : null}
    {kind === 'computer' ? <><Rect x="4" y="5" width="16" height="11" rx="1.8" {...common} /><Path d="M8 20h8m-4-4v4M8 9h3m-3 3h5" {...common} /><Circle cx="17" cy="12" r=".7" fill={color} /></> : null}
    {kind === 'language' ? <><Path d="M4 6.5h10m-5-2v2c0 5-2.2 8-5 10m2-7c1.1 2.6 3.3 4.7 6 6m1-1 3.1-8 3.1 8m-5.1-2h4" {...common} /></> : null}
    {kind === 'generic' ? <><Path d="M5 4.5h9l5 5v10H5zM14 4.5v5h5M8 13h8m-8 3h6" {...common} /></> : null}
  </Svg>;
}

function StateScreen({ title, copy, action }: { title: string; copy: string; action?: () => void }) {
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}><View style={styles.state}><BookOpenText size={24} color={colors.primaryDark} /><Text style={styles.stateTitle}>{title}</Text><Text style={styles.stateCopy}>{copy}</Text>{action ? <Pressable onPress={action} style={styles.retry} accessibilityRole="button"><Text style={styles.retryText}>Try again</Text></Pressable> : null}</View></SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas }, page: { paddingHorizontal: spacing.xl, paddingTop: 12, paddingBottom: 30 },
  topline: { minHeight: 42, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, brand: { flexDirection: 'row', alignItems: 'center', gap: 9 }, brandMark: { width: 21, height: 21, flexDirection: 'row', flexWrap: 'wrap', gap: 2 }, markSquare: { width: 9, height: 9, borderRadius: 2, backgroundColor: colors.primary }, markAccent: { backgroundColor: colors.heroSoft }, brandText: { color: colors.ink, fontSize: 17, fontWeight: '800', letterSpacing: -0.6 },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: radii.pill, backgroundColor: colors.primaryTint, paddingHorizontal: 11, paddingVertical: 7 }, liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary }, liveText: { color: colors.primaryDark, fontSize: 9, fontWeight: '800', letterSpacing: 0.7 },
  intro: { marginTop: 29, marginBottom: 22 }, title: { color: colors.ink, fontSize: 30, lineHeight: 36, letterSpacing: -1, fontWeight: '700' }, subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 6 }, learnerRow: { flexDirection: 'row', gap: 8, marginTop: -7, marginBottom: 16 }, learnerChip: { minHeight: 38, justifyContent: 'center', borderRadius: radii.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: 14 }, learnerChipActive: { borderColor: colors.primary, backgroundColor: colors.primaryTint }, learnerChipText: { color: colors.muted, fontSize: 12, fontWeight: '600' }, learnerChipTextActive: { color: colors.primaryDark, fontWeight: '800' },
  monthHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 9, marginBottom: 11 }, monthLabel: { flexDirection: 'row', alignItems: 'center', gap: 9 }, monthText: { color: colors.ink, fontSize: 17, fontWeight: '700', letterSpacing: -0.3 }, monthToggle: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 13, backgroundColor: colors.primaryTint, paddingHorizontal: 11 }, monthToggleText: { color: colors.primaryDark, fontSize: 12, fontWeight: '700' }, monthControls: { flexDirection: 'row', justifyContent: 'flex-end', gap: 5, marginBottom: 5 }, monthButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  calendar: { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12 }, calendarGrid: { flexDirection: 'row', justifyContent: 'space-around' }, weekday: { width: '14.28%', textAlign: 'center', color: colors.muted, fontSize: 10, fontWeight: '800', paddingVertical: 8 }, dayCell: { width: '14.28%', minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 3 }, dayNumberWrap: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 11 }, daySelected: { backgroundColor: colors.primary }, dayToday: { borderWidth: 1, borderColor: colors.primary }, dayNumber: { color: colors.ink, fontSize: 12, fontWeight: '600' }, dayOutside: { color: '#A4AAA4' }, dayNumberSelected: { color: colors.white, fontWeight: '800' }, dayIndicator: { width: 4, height: 4, borderRadius: 2 }, dayHasEntry: { backgroundColor: colors.positive }, dayHasEntrySelected: { backgroundColor: colors.white }, calendarFoot: { minHeight: 37, borderTopWidth: 1, borderTopColor: '#F0EEE7', marginTop: 8, paddingTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, legend: { flexDirection: 'row', alignItems: 'center', gap: 7 }, legendDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.positive }, legendText: { color: colors.muted, fontSize: 11 }, monthCount: { color: colors.primaryDark, fontSize: 11, fontWeight: '700' },
  weekHeading: { marginTop: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: '700', letterSpacing: -0.25 }, weekRange: { color: colors.muted, fontSize: 11, marginTop: 3 }, todayButton: { minHeight: 40, minWidth: 54, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.primaryTint, paddingHorizontal: 12 }, todayButtonText: { color: colors.primaryDark, fontSize: 12, fontWeight: '800' }, weekStrip: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, marginTop: 12 }, weekDay: { flex: 1, minWidth: 0, minHeight: 69, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, gap: 3 }, weekDaySelected: { backgroundColor: colors.hero, borderColor: colors.hero }, weekDayName: { color: colors.muted, fontSize: 10, fontWeight: '700' }, weekDayNameSelected: { color: '#D6DEF5' }, weekDayDate: { color: colors.ink, fontSize: 15, fontWeight: '700' }, weekDayDateSelected: { color: colors.white }, weekMark: { width: 4, height: 4, borderRadius: 2 }, weekMarkHasEntry: { backgroundColor: colors.positive }, weekMarkSelected: { backgroundColor: '#AFC1FF' },
  dayTitleRow: { marginTop: 25, marginBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, daySub: { color: colors.muted, fontSize: 11, marginTop: 4 }, dateNumber: { color: colors.primaryDark, fontSize: 25, lineHeight: 32, fontWeight: '700' }, entry: { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.line, padding: 15, marginBottom: 11 }, entryHeader: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 44 }, subjectIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }, entryHeading: { flex: 1 }, subject: { color: colors.ink, fontSize: 15, fontWeight: '700' }, entryTime: { color: colors.muted, fontSize: 11, marginTop: 3 }, published: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 99, backgroundColor: colors.positiveTint, paddingHorizontal: 8, paddingVertical: 6 }, publishedText: { color: colors.positive, fontSize: 10, fontWeight: '700' }, entrySection: { marginTop: 15 }, entrySectionTitle: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 6 }, label: { color: colors.primaryDark, fontSize: 9, letterSpacing: 0.8, fontWeight: '800' }, body: { color: colors.ink, fontSize: 13, lineHeight: 20, paddingLeft: 22 }, homeworkSection: { borderTopWidth: 1, borderTopColor: '#F0EEE7', paddingTop: 13 }, homeworkLabel: { color: colors.caution },
  emptyState: { minHeight: 126, flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, padding: 16 }, emptyMark: { width: 39, height: 39, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryTint }, emptyCopy: { flex: 1, paddingTop: 2 }, emptyTitle: { color: colors.ink, fontSize: 14, lineHeight: 19, fontWeight: '700' }, emptyText: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 }, privacy: { color: colors.muted, textAlign: 'center', fontSize: 10, lineHeight: 15, marginTop: 21, marginBottom: 6 }, state: { flex: 1, padding: 28, justifyContent: 'center', alignItems: 'center' }, stateTitle: { color: colors.ink, fontSize: 19, fontWeight: '700', textAlign: 'center', marginTop: 15 }, stateCopy: { color: colors.muted, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8 }, retry: { marginTop: 18, minHeight: 44, justifyContent: 'center', borderRadius: 14, backgroundColor: colors.primary, paddingHorizontal: 22 }, retryText: { color: colors.white, fontWeight: '700' },
});

