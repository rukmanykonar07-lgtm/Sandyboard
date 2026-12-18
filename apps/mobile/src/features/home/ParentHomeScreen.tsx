import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { AppText as Text } from '@/design/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Bell,
  BookOpenCheck,
  BookOpenText,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleUserRound,
  Clock3,
  GraduationCap,
  Info,
  LogOut,
  RefreshCw,
  X,
} from 'lucide-react-native';
import Svg, { Circle, G } from 'react-native-svg';
import Animated, { cancelAnimation, FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { AttendanceDetailSheet } from './AttendanceDetailSheet';
import { SyllabusDetailSheet } from './SyllabusDetailSheet';
import { countAttendance, statusForDay, statusLabel } from './attendance-utils';
import { dateKey, greetingFor, shortDateLabel, weekDays } from './home-date';
import type { DayStatus, HomeSession, ParentAnnouncement, ParentLearner, ParentRemark, ParentSyllabusProgress } from './home-types';
import { getSyllabusPercent } from './syllabus-math';
import { useParentHome } from './use-parent-home';
import { markAnnouncementRead } from './home-service';
import { colors, motion, radii, spacing } from '@/design/tokens';
import { useSession } from '@/providers/SessionProvider';
import { useParentLearnerSelection } from '@/providers/ParentLearnerProvider';

export function ParentHomeScreen() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { state: sessionState, signOut } = useSession();
  const { data, isLoading, isError, isRefetching, refetch } = useParentHome();
  const { selectedLearnerId, setSelectedLearnerId } = useParentLearnerSelection();
  const [selectedDay, setSelectedDay] = useState(() => dateKey(new Date()));
  const [attendanceOpen, setAttendanceOpen] = useState(false);
  const [syllabusOpen, setSyllabusOpen] = useState(false);
  const [learnerPickerOpen, setLearnerPickerOpen] = useState(false);
  const [announcementsOpen, setAnnouncementsOpen] = useState(false);
  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>([]);
  const [accountOpen, setAccountOpen] = useState(false);

  const learner = useMemo(() => {
    if (!data?.learners.length) return null;
    return data.learners.find((item) => item.id === selectedLearnerId) ?? data.learners[0];
  }, [data?.learners, selectedLearnerId]);
  const readReceiptOwner = sessionState.status === 'signed-in' ? sessionState.session.user.id : sessionState.status;
  useEffect(() => { setReadAnnouncementIds([]); }, [readReceiptOwner]);
  const learnerAnnouncementsForBell = data?.announcements.filter((item) => item.organizationId === learner?.organizationId) ?? [];
  useEffect(() => {
    if (!data) return;
    setReadAnnouncementIds((current) => {
      const serverRead = data.announcements.filter((item) => item.readAt !== null).map((item) => item.id);
      return [...new Set([...serverRead, ...current])];
    });
  }, [data?.announcements]);
  const hasUnreadAnnouncements = learnerAnnouncementsForBell.some((item) => !readAnnouncementIds.includes(item.id) && item.readAt === null);
  const bellRotation = useSharedValue(0);
  const bellMotionStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${bellRotation.value}deg` }] }));
  useEffect(() => {
    if (!hasUnreadAnnouncements || reducedMotion) { cancelAnimation(bellRotation); bellRotation.value = 0; return; }
    bellRotation.value = withRepeat(withSequence(withTiming(-14, { duration: 90 }), withTiming(14, { duration: 90 }), withTiming(-10, { duration: 80 }), withTiming(0, { duration: 80 }), withDelay(1300, withTiming(0, { duration: 1 }))), 30, false);
    const stop = setTimeout(() => { cancelAnimation(bellRotation); bellRotation.value = 0; }, 90_000);
    return () => { clearTimeout(stop); cancelAnimation(bellRotation); };
  }, [hasUnreadAnnouncements, reducedMotion, bellRotation]);

  if (isLoading && !data) {
    return <LoadingHome />;
  }

  if (isError && !data) {
    return <LoadError onRetry={() => void refetch()} />;
  }

  if (!data || !learner) {
    return <NoLearnerState onRetry={() => void refetch()} onSignOut={() => void signOut()} />;
  }

  const now = new Date();
  const today = dateKey(now);
  const firstName = learner.preferredName || learner.fullName.split(' ')[0];
  const greeting = greetingFor(now.getHours());
  const allLearnerSessions = data.sessions.filter((session) => session.learnerId === learner.id);
  const datesThisWeek = weekDays(now);
  const weekStart = dateKey(datesThisWeek[0]);
  const weekEnd = dateKey(datesThisWeek[6]);
  const thisWeek = allLearnerSessions.filter((session) => session.date >= weekStart && session.date <= weekEnd);
  const todaySessions = allLearnerSessions.filter((session) => session.date === today);
  const latestLessons = [...allLearnerSessions]
    .filter((session) => session.taughtSummary && session.status !== 'upcoming')
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 2);
  const learnerRemarks = data.remarks.filter((remark) => remark.learnerId === learner.id).slice(0, 2);
  const learnerSyllabus = data.syllabus.filter((subject) => subject.id.startsWith(`${learner.id}:`));
  const learnerAnnouncements = data.announcements.filter((item) => item.organizationId === learner.organizationId);
  const headline = weeklyHeadline(firstName, todaySessions, thisWeek);
  const dailyHeadline = dailyHomeHeadline(firstName, today, todaySessions, thisWeek, learnerRemarks);
  const entrance = (delay: number) => reducedMotion ? undefined : FadeInDown.duration(motion.standard).delay(delay);
  const sample = sessionState.status === 'demo';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
            title="Refreshing class updates"
          />
        }
      >
        {sample ? (
          <Animated.View entering={entrance(0)} style={styles.sampleBanner}>
            <View style={styles.sampleMark}><Info size={15} color={colors.primaryDark} /></View>
            <View style={styles.sampleTextWrap}>
              <Text style={styles.sampleTitle}>Sample parent view</Text>
              <Text style={styles.sampleCopy}>These records are for preview only.</Text>
            </View>
            <Pressable onPress={() => setAccountOpen(true)} style={styles.sampleExit} accessibilityRole="button" accessibilityLabel="Exit sample view">
              <Text style={styles.sampleExitText}>Exit</Text>
            </Pressable>
          </Animated.View>
        ) : null}

        <Animated.View entering={entrance(25)} style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <View style={styles.markSquare} /><View style={[styles.markSquare, styles.markAccent]} />
              <View style={[styles.markSquare, styles.markAccent]} /><View style={styles.markSquare} />
            </View>
            <Text style={styles.brandName}>sandyboard</Text>
          </View>
          <View style={styles.topActions}>
            <Pressable
              onPress={() => setAnnouncementsOpen(true)}
              style={styles.iconButton}
              accessibilityRole="button"
              accessibilityLabel={`Centre updates, ${hasUnreadAnnouncements ? 'unread updates' : 'no unread updates'}, ${learnerAnnouncements.length} available`}
            >
              <Animated.View style={bellMotionStyle}><Bell size={20} color={hasUnreadAnnouncements ? colors.absent : colors.ink} strokeWidth={1.9} /></Animated.View>
              {hasUnreadAnnouncements ? <View style={styles.notificationDot} /> : null}
            </Pressable>
            <Pressable onPress={() => setAccountOpen(true)} style={styles.avatarButton} accessibilityRole="button" accessibilityLabel="Open account options">
              <CircleUserRound size={21} color={colors.primaryDark} strokeWidth={1.8} />
            </Pressable>
          </View>
        </Animated.View>

        <Animated.View entering={entrance(70)} style={styles.greetingBlock}>
          <Text style={styles.pageTitle}>{dailyHeadline}</Text>
          <Text style={styles.greeting}>{greeting} · {firstName}’s family account</Text>
          <Text style={styles.subtitle}>Attendance, class notes and learning progress, in one place.</Text>
        </Animated.View>

        <Animated.View entering={entrance(110)}>
          <LearnerSwitcher
            learner={learner}
            count={data.learners.length}
            onPress={() => setLearnerPickerOpen(true)}
          />
        </Animated.View>

        {isRefetching && data ? (
          <View style={styles.refreshBanner}>
            <RefreshCw size={14} color={colors.primaryDark} />
            <Text style={styles.refreshText}>Checking for new class updates…</Text>
          </View>
        ) : null}

        {isError && data ? (
          <InlineNotice
            title="Couldn’t refresh just now"
            copy="Showing the last updates already loaded on this screen."
            onPress={() => void refetch()}
            action="Try again"
          />
        ) : null}

        {data.unavailable.sessions ? (
          <InlineNotice
            title="Attendance updates didn’t load"
            copy="Your other sections are still available. Try refreshing the attendance feed."
            onPress={() => void refetch()}
            action="Retry"
          />
        ) : null}

        <Animated.View entering={entrance(150)}>
          <AttendanceHero
            firstName={firstName}
            headline={headline}
            sessions={thisWeek}
            days={datesThisWeek}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            onViewDetails={() => setAttendanceOpen(true)}
          />
        </Animated.View>

        <Animated.View entering={entrance(205)} style={styles.todayBar}>
          <View style={styles.todayBarIcon}><BookOpenText size={18} color={colors.white} /></View>
          <View style={styles.todayBarCopy}>
            <Text style={styles.todayBarTitle}>A day in class</Text>
            <Text style={styles.todayBarSubtitle}>TODAY · {shortDateLabel(today, { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase()}</Text>
          </View>
          <Pressable onPress={() => router.push('/(parent)/diary')} style={styles.todayBarLink} accessibilityRole="button" accessibilityLabel="Open today’s class diary">
            <Text style={styles.todayBarLinkText}>Diary</Text><ChevronRight size={16} color={colors.primaryDark} />
          </Pressable>
        </Animated.View>

        <Animated.View entering={entrance(240)}>
          <TodaySessions sessions={todaySessions} unavailable={data.unavailable.sessions} onRetry={() => void refetch()} />
        </Animated.View>

        <Animated.View entering={entrance(285)} style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>What’s been covered</Text>
            <Text style={styles.sectionEyebrow}>RECENT CLASS NOTES</Text>
          </View>
          <Pressable onPress={() => router.push('/(parent)/diary')} style={styles.textLink} accessibilityRole="button">
            <Text style={styles.textLinkLabel}>View all</Text><ChevronRight size={16} color={colors.primaryDark} />
          </Pressable>
        </Animated.View>

        {data.unavailable.sessions ? (
          <FeedUnavailable onRetry={() => void refetch()} />
        ) : latestLessons.length > 0 ? (
          latestLessons.map((lesson, index) => (
            <Animated.View key={lesson.id} entering={entrance(320 + index * motion.stagger)}>
              <LessonCard session={lesson} />
            </Animated.View>
          ))
        ) : (
          <EmptyCard
            icon={<BookOpenText size={18} color={colors.primaryDark} />}
            title="No class notes have been posted yet"
            copy="When your centre publishes a diary entry, the lesson and any homework will show here."
          />
        )}

        <Animated.View entering={entrance(345)} style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Syllabus progress</Text>
            <Text style={styles.sectionEyebrow}>SYLLABUS CHECK-IN</Text>
          </View>
          <Pressable onPress={() => setSyllabusOpen(true)} style={styles.textLink} accessibilityRole="button" accessibilityLabel="View syllabus coverage details">
            <Text style={styles.textLinkLabel}>View all</Text><ChevronRight size={16} color={colors.primaryDark} />
          </Pressable>
        </Animated.View>

        {data.unavailable.syllabus ? (
          <FeedUnavailable onRetry={() => void refetch()} />
        ) : learnerSyllabus.length > 0 ? (
          learnerSyllabus.slice(0, 3).map((subject, index) => (
            <Animated.View key={subject.id} entering={entrance(370 + index * motion.stagger)}>
              <SyllabusProgressCard subject={subject} />
            </Animated.View>
          ))
        ) : (
          <EmptyCard
            icon={<BookOpenText size={18} color={colors.primaryDark} />}
            title="Syllabus progress is not available yet"
            copy="When teachers publish the term plan, completed topics will appear here."
          />
        )}

        <Animated.View entering={entrance(450)} style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Recent remarks</Text>
            <Text style={styles.sectionEyebrow}>A NOTE FROM THE TEACHER</Text>
          </View>
          <Pressable onPress={() => router.push({ pathname: '/(parent)/reports', params: { open: 'remarks' } })} style={styles.textLink} accessibilityRole="button" accessibilityLabel="Open full teacher remarks list">
            <Text style={styles.textLinkLabel}>All notes</Text><ChevronRight size={16} color={colors.primaryDark} />
          </Pressable>
        </Animated.View>

        {data.unavailable.remarks ? (
          <FeedUnavailable onRetry={() => void refetch()} />
        ) : learnerRemarks.length > 0 ? (
          learnerRemarks.map((remark) => <RemarkCard key={remark.id} remark={remark} />)
        ) : (
          <EmptyCard
            icon={<GraduationCap size={18} color={colors.primaryDark} />}
            title="No recent remarks"
            copy="Parent-visible teacher notes will appear here when they’re shared."
          />
        )}

        {learnerAnnouncements.length > 0 ? (
        <Animated.View entering={entrance(500)} style={styles.announcementCard}>
            <View style={styles.announcementTop}>
              <View style={styles.announcementLabel}><Bell size={13} color={colors.primaryDark} /><Text style={styles.announcementEyebrow}>FROM YOUR CENTRE</Text></View>
              <Text style={styles.announcementDate}>{shortDateLabel(learnerAnnouncements[0].publishedAt.slice(0, 10))}</Text>
            </View>
            <Text style={styles.announcementTitle}>{learnerAnnouncements[0].title}</Text>
            <Text style={styles.announcementCopy} numberOfLines={2}>{learnerAnnouncements[0].body}</Text>
            <Pressable onPress={() => setAnnouncementsOpen(true)} style={styles.announcementLink} accessibilityRole="button">
              <Text style={styles.textLinkLabel}>Read announcement</Text><ArrowRight size={16} color={colors.primaryDark} />
            </Pressable>
          </Animated.View>
        ) : data.unavailable.announcements ? (
          <InlineNotice
            title="Centre updates didn’t load"
            copy="Pull down to refresh the latest announcements."
            onPress={() => void refetch()}
            action="Retry"
          />
        ) : null}

        <Text style={styles.privacyFootnote}>Only updates shared with your family appear here.</Text>
      </ScrollView>

      <AttendanceDetailSheet
        visible={attendanceOpen}
        onClose={() => setAttendanceOpen(false)}
        learner={learner}
        recentSessions={allLearnerSessions}
        demo={sample}
      />

      <SyllabusDetailSheet
        visible={syllabusOpen}
        onClose={() => setSyllabusOpen(false)}
        learner={learner}
        subjects={learnerSyllabus}
      />

      <LearnerPicker
        visible={learnerPickerOpen}
        learners={data.learners}
        selectedId={learner.id}
        onClose={() => setLearnerPickerOpen(false)}
        onSelect={(id) => {
          setSelectedLearnerId(id);
          setLearnerPickerOpen(false);
          setSelectedDay(dateKey(new Date()));
        }}
      />

      <AnnouncementsSheet
        visible={announcementsOpen}
        announcements={learnerAnnouncements}
        readIds={readAnnouncementIds}
        onRead={(id) => {
          setReadAnnouncementIds((current) => current.includes(id) ? current : [...current, id]);
          const announcement = learnerAnnouncements.find((item) => item.id === id);
          if (announcement && sessionState.status === 'signed-in') {
            void markAnnouncementRead(id, announcement.organizationId, sessionState.session.user.id).catch((error) => {
              if (__DEV__) console.warn('[Sandyboard] announcement read receipt was not saved', error);
            });
          }
        }}
        unavailable={data.unavailable.announcements}
        onClose={() => setAnnouncementsOpen(false)}
        onRetry={() => void refetch()}
      />

      <AccountSheet
        visible={accountOpen}
        email={sessionState.status === 'signed-in' ? sessionState.session.user.email ?? null : null}
        demo={sample}
        onClose={() => setAccountOpen(false)}
        onTeacherDemo={() => { setAccountOpen(false); router.push('/teacher/syllabus'); }}
        onSignOut={() => {
          setAccountOpen(false);
          void signOut();
        }}
      />
    </SafeAreaView>
  );
}

function weeklyHeadline(firstName: string, todaySessions: HomeSession[], week: HomeSession[]) {
  const todayStatus = statusForDay(todaySessions);
  if (todayStatus === 'present') return `${firstName} was marked present today.`;
  if (todayStatus === 'absent') return `An absence was recorded for ${firstName} today.`;
  if (todayStatus === 'late') return `A late arrival was recorded today.`;
  if (todayStatus === 'excused') return `Today’s absence is marked excused.`;
  if (todayStatus === 'not-recorded') return `Today’s attendance hasn’t been posted yet.`;
  if (todayStatus === 'upcoming') return `A class is on the timetable today.`;
  if (todayStatus === 'mixed') return `Today’s classes have different attendance updates.`;
  if (todayStatus === 'no-class') return `No class today. Here’s the week so far.`;
  if (week.length === 0) return 'Attendance updates will appear here as they’re posted.';
  return `${firstName}’s week, at a glance.`;
}

function dailyHomeHeadline(firstName: string, today: string, todaySessions: HomeSession[], week: HomeSession[], remarks: ParentRemark[]) {
  if (remarks.some((remark) => remark.tone === 'positive' && remark.createdAt.slice(0, 10) === today)) {
    return `A bright moment from ${firstName}’s class.`;
  }
  if (todaySessions.some((session) => session.taughtSummary)) {
    return `Today’s class notes are ready for ${firstName}.`;
  }
  if (todaySessions.some((session) => session.status === 'present' || session.status === 'late')) {
    return `A good day to keep ${firstName}’s learning rhythm going.`;
  }
  if (todaySessions.some((session) => session.status === 'absent')) {
    return `A new class day is always a fresh start.`;
  }
  if (todaySessions.some((session) => session.status === 'not-recorded')) {
    return `The week is taking shape. Here’s ${firstName}’s attendance.`;
  }
  if (todaySessions.some((session) => session.status === 'upcoming')) {
    return `A new lesson is on the calendar today.`;
  }
  if (week.some((session) => session.status === 'present' || session.status === 'late')) {
    return `${firstName}’s week, one class at a time.`;
  }
  return `Every class brings a new chance to grow.`;
}

function LearnerSwitcher({ learner, count, onPress }: { learner: ParentLearner; count: number; onPress: () => void }) {
  const nameParts = learner.fullName.split(' ');
  const initials = `${nameParts[0]?.[0] ?? ''}${nameParts[1]?.[0] ?? ''}`.toUpperCase();
  return (
    <Pressable
      onPress={onPress}
      disabled={count < 2}
      style={({ pressed }) => [styles.learnerSwitcher, pressed && count > 1 && styles.pressed]}
      accessibilityRole={count > 1 ? 'button' : undefined}
      accessibilityLabel={count > 1 ? `Choose a child. Currently showing ${learner.fullName}` : `Selected learner ${learner.fullName}`}
      accessibilityHint={count > 1 ? 'Opens the list of learners linked to this account' : undefined}
    >
      <View style={styles.learnerAvatar}><Text style={styles.learnerInitials}>{initials}</Text></View>
      <View style={styles.learnerText}>
        <Text style={styles.learnerName}>{learner.fullName}</Text>
        <Text style={styles.learnerMeta}>
          {[learner.gradeLabel, learner.batchName].filter(Boolean).join(' · ') || 'Class details not added yet'}
        </Text>
      </View>
      {count > 1 ? <View style={styles.switchChildButton}><Text style={styles.switchChildText}>Change child</Text><ChevronDown size={15} color={colors.primaryDark} /></View> : null}
    </Pressable>
  );
}

function AttendanceHero({
  firstName,
  headline,
  sessions,
  days,
  selectedDay,
  onSelectDay,
  onViewDetails,
}: {
  firstName: string;
  headline: string;
  sessions: HomeSession[];
  days: Date[];
  selectedDay: string;
  onSelectDay: (day: string) => void;
  onViewDetails: () => void;
}) {
  const weekStart = days[0];
  const weekEnd = days[6];
  const counts = countAttendance(sessions);
  const validSessions = sessions.filter((session) => session.status !== 'no-class');
  const todayLabel = new Intl.DateTimeFormat('en-IN', { month: 'short' });
  const weekTitle = weekStart.getMonth() === weekEnd.getMonth()
    ? `${weekStart.getDate()}–${weekEnd.getDate()} ${todayLabel.format(weekEnd)}`
    : `${shortDateLabel(dateKey(weekStart))} – ${shortDateLabel(dateKey(weekEnd))}`;
  const summary = [
    counts.present ? `${counts.present} present` : null,
    counts.absent ? `${counts.absent} absent` : null,
    counts.late ? `${counts.late} late` : null,
    counts.excused ? `${counts.excused} excused` : null,
    counts.notRecorded ? `${counts.notRecorded} not posted` : null,
    counts.upcoming ? `${counts.upcoming} upcoming` : null,
  ].filter(Boolean);
  const ringSegments = [
    { status: 'present', count: counts.present, color: '#82B9F5' },
    { status: 'absent', count: counts.absent, color: '#EF9A92' },
    { status: 'late', count: counts.late, color: '#E9C875' },
    { status: 'excused', count: counts.excused, color: '#B5B8F2' },
    { status: 'not-recorded', count: counts.notRecorded, color: '#AAB8D5' },
    { status: 'upcoming', count: counts.upcoming, color: '#93C4E8' },
  ].filter((segment) => segment.count > 0);

  return (
    <View style={styles.attendanceHero}>
      <View style={styles.heroTopLine}>
        <View><Text style={styles.heroWeek}>{weekTitle}</Text><Text style={styles.heroEyebrow}>WEEKLY ATTENDANCE</Text></View>
        <AttendanceRing total={validSessions.length} segments={ringSegments} />
      </View>
      <Text style={styles.heroHeadline}>{headline}</Text>
      <Text style={styles.heroBody}>
        {sessions.length ? 'A quick look at the class days recorded this week.' : `${firstName}’s attendance appears here once the centre posts it.`}
      </Text>

      <View style={styles.weekStrip}>
        {days.map((day) => {
          const key = dateKey(day);
          const daySessions = sessions.filter((session) => session.date === key);
          const status = statusForDay(daySessions);
          const active = selectedDay === key;
          return (
            <Pressable
              key={key}
              onPress={() => onSelectDay(key)}
              style={[styles.weekDay, active && styles.weekDayActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${new Intl.DateTimeFormat('en-IN', { weekday: 'long' }).format(day)}, ${day.getDate()} ${new Intl.DateTimeFormat('en-IN', { month: 'long' }).format(day)}. ${statusLabel(status)}`}
            >
              <Text style={[styles.weekDayLabel, active && styles.weekDayLabelActive]}>
                {new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(day).slice(0, 1)}
              </Text>
              <Text style={[styles.weekDayDate, active && styles.weekDayDateActive]}>{day.getDate()}</Text>
              <View style={styles.weekDayDots}>
                {[...new Set(daySessions.map((session) => session.status))].slice(0, 2).map((item, index) => (
                  <View key={`${key}-${item}-${index}`} style={[styles.weekDot, { backgroundColor: attendanceColor(item), borderColor: active ? colors.hero : colors.hero }]} />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.selectedDaySummary}>
        <View style={[styles.statusMarker, { backgroundColor: attendanceColor(statusForDay(sessions.filter((session) => session.date === selectedDay))) }]} />
        <Text style={styles.selectedDayCopy}>
          {shortDateLabel(selectedDay, { weekday: 'long' })} · {statusLabel(statusForDay(sessions.filter((session) => session.date === selectedDay)))}
        </Text>
        <Text style={styles.classesCount}>{validSessions.length} {validSessions.length === 1 ? 'class' : 'classes'}</Text>
      </View>

      {summary.length > 0 ? <Text style={styles.heroSummary}>{summary.join('  ·  ')}</Text> : null}

      <Pressable onPress={onViewDetails} style={({ pressed }) => [styles.heroDetailsButton, pressed && styles.heroButtonPressed]} accessibilityRole="button">
        <CalendarDays size={16} color={colors.white} strokeWidth={2} />
        <Text style={styles.heroDetailsText}>View monthly details</Text>
        <ArrowRight size={16} color={colors.white} strokeWidth={2} />
      </Pressable>
    </View>
  );
}

function AttendanceRing({ total, segments }: { total: number; segments: Array<{ status: string; count: number; color: string }> }) {
  const radius = 27;
  const circumference = 2 * Math.PI * radius;
  const gap = 2.4;
  let offset = 0;
  return (
    <View style={styles.ringWrap} accessibilityLabel={`${total} classes scheduled or recorded this week`}>
      <Svg width={72} height={72} viewBox="0 0 72 72">
        <Circle cx={36} cy={36} r={radius} fill="none" stroke="#4059A1" strokeWidth={5} />
        {total > 0 ? (
          <G transform="rotate(-90 36 36)">
            {segments.map((segment) => {
              const span = (segment.count / total) * circumference;
              const dash = Math.max(span - gap, 0.8);
              const currentOffset = offset;
              offset += span;
              return (
                <Circle
                  key={segment.status}
                  cx={36}
                  cy={36}
                  r={radius}
                  fill="none"
                  stroke={segment.color}
                  strokeWidth={5}
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={-currentOffset}
                />
              );
            })}
          </G>
        ) : null}
      </Svg>
      <View style={styles.ringCenter}>
        <Text style={styles.ringNumber}>{total}</Text>
        <Text style={styles.ringLabel}>CLASSES</Text>
      </View>
    </View>
  );
}

function TodaySessions({ sessions, unavailable, onRetry }: { sessions: HomeSession[]; unavailable: boolean; onRetry: () => void }) {
  if (unavailable) return <FeedUnavailable onRetry={onRetry} />;
  const activeSessions = sessions.filter((session) => session.status !== 'no-class');
  if (activeSessions.length === 0 && sessions.some((session) => session.status === 'no-class')) {
    return <EmptyCard icon={<CalendarDays size={18} color={colors.primaryDark} />} title="Today’s class was cancelled" copy="The centre has marked today’s session as cancelled." />;
  }
  if (activeSessions.length === 0) {
    return <EmptyCard icon={<CalendarDays size={18} color={colors.primaryDark} />} title="No class is scheduled today" copy="If a class is added later, it will appear here." />;
  }
  return (
    <View style={styles.todayList}>
      {activeSessions.map((session) => <TodaySessionCard key={session.id} session={session} />)}
    </View>
  );
}

function TodaySessionCard({ session }: { session: HomeSession }) {
  const [expanded, setExpanded] = useState(true);
  return (
    <Pressable
      onPress={() => setExpanded((value) => !value)}
      style={({ pressed }) => [styles.todayCard, pressed && styles.cardPressed]}
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      accessibilityLabel={`${session.subjectName}, ${statusLabel(session.status)}. ${expanded ? 'Collapse details' : 'Show details'}`}
    >
      <View style={styles.todayCardTop}>
        <View style={styles.subjectIcon}><BookOpenText size={18} color={colors.primaryDark} strokeWidth={1.8} /></View>
        <View style={styles.subjectDetails}>
          <View style={styles.subjectMetaRow}>
            <Text style={styles.subjectTime}>{session.startsAt ? timeLabel(session.startsAt) : 'TODAY'}</Text>
            <StatusPill status={session.status} />
          </View>
          <Text style={styles.subjectName}>{session.subjectName}</Text>
        </View>
        <ChevronDown size={18} color={colors.muted} style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }} />
      </View>
      {expanded ? (
        <View style={styles.todayDetails}>
          <View style={styles.detailRule} />
          {session.taughtSummary ? (
            <Text style={styles.lessonSummary}>{session.taughtSummary}</Text>
          ) : (
            <Text style={styles.lessonPending}>Lesson note not posted yet.</Text>
          )}
          {session.homework ? (
            <View style={styles.homeworkRow}>
              <Text style={styles.homeworkLabel}>HOMEWORK</Text>
              <Text style={styles.homeworkText}>{session.homework}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

function SyllabusProgressCard({ subject }: { subject: ParentSyllabusProgress }) {
  const percent = getSyllabusPercent(subject.completedUnits, subject.totalUnits);
  return (
    <View style={styles.syllabusCard}>
      <View style={styles.syllabusHeader}>
        <View style={styles.syllabusSubjectIcon}><BookOpenText size={16} color={colors.primaryDark} strokeWidth={1.8} /></View>
        <Text style={styles.syllabusSubject} numberOfLines={1}>{subject.subjectName}</Text>
        <Text style={styles.syllabusPercent}>{percent === null ? '—' : `${percent}%`}</Text>
      </View>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={`${subject.subjectName} syllabus coverage`}
        accessibilityValue={{ min: 0, max: 100, now: percent ?? 0, text: percent === null ? 'Progress unavailable' : `${percent}% complete` }}
        style={styles.syllabusTrack}
      >
        <View style={[styles.syllabusFill, { width: `${percent ?? 0}%` }]} />
      </View>
      <View style={styles.syllabusDetails}>
        <Text style={styles.syllabusCount}>{subject.completedUnits} of {subject.totalUnits} topics covered</Text>
        {subject.currentUnit ? <Text style={styles.syllabusCurrent} numberOfLines={1}>Now: {subject.currentUnit}</Text> : null}
      </View>
    </View>
  );
}

function LessonCard({ session }: { session: HomeSession }) {
  return (
    <View style={styles.lessonCard}>
      <View style={styles.lessonAccent} />
      <View style={styles.lessonCardContent}>
        <View style={styles.lessonCardTop}>
          <Text style={styles.lessonSubject}>{session.subjectName}</Text>
          <Text style={styles.lessonDate}>{shortDateLabel(session.date)}</Text>
        </View>
        <Text style={styles.lessonTopic}>{session.taughtSummary}</Text>
        {session.homework ? (
          <View style={styles.homeworkChip}><BookOpenText size={13} color={colors.caution} /><Text style={styles.homeworkChipText}>{session.homework}</Text></View>
        ) : null}
      </View>
    </View>
  );
}

function RemarkCard({ remark }: { remark: ParentRemark }) {
  const toneColor = remark.tone === 'positive' ? colors.positive : remark.tone === 'constructive' ? colors.caution : colors.primaryDark;
  const toneLabel = remark.tone === 'positive' ? 'A bright moment' : remark.tone === 'constructive' ? 'A gentle nudge' : 'Teacher note';
  return (
    <View style={styles.remarkCard}>
      <View style={[styles.remarkPip, { backgroundColor: toneColor }]} />
      <View style={styles.remarkContent}>
        <View style={styles.remarkTop}><Text style={[styles.remarkTone, { color: toneColor }]}>{toneLabel}</Text><Text style={styles.remarkDate}>{shortDateLabel(remark.createdAt.slice(0, 10))}</Text></View>
        <Text style={styles.remarkMessage}>{remark.message}</Text>
      </View>
    </View>
  );
}

function StatusPill({ status }: { status: DayStatus }) {
  const { label, color, background } = statusTone(status);
  return <View style={[styles.statusPill, { backgroundColor: background }]}><View style={[styles.statusPip, { backgroundColor: color }]} /><Text style={[styles.statusPillText, { color }]}>{label}</Text></View>;
}

function statusTone(status: DayStatus) {
  if (status === 'present') return { label: 'Present', color: colors.positive, background: colors.positiveTint };
  if (status === 'absent') return { label: 'Absent', color: colors.absent, background: colors.absentTint };
  if (status === 'late') return { label: 'Arrived late', color: colors.caution, background: colors.cautionTint };
  if (status === 'excused') return { label: 'Excused', color: colors.primaryDark, background: colors.primaryTint };
  if (status === 'upcoming') return { label: 'Scheduled', color: '#5F6E9E', background: '#EEF0F7' };
  if (status === 'not-recorded') return { label: 'Not posted yet', color: colors.muted, background: '#F0F0EA' };
  return { label: 'Cancelled', color: colors.muted, background: '#F0F0EA' };
}

function attendanceColor(status: DayStatus | 'mixed' | 'none') {
  if (status === 'present') return '#82B9F5';
  if (status === 'absent') return '#EF9A92';
  if (status === 'late') return '#E9C875';
  if (status === 'excused') return '#B5B8F2';
  if (status === 'mixed') return '#C5B6E5';
  if (status === 'upcoming') return '#93C4E8';
  if (status === 'no-class') return '#8F9EBE';
  return '#AAB8D5';
}

function EmptyCard({ icon, title, copy }: { icon: React.ReactNode; title: string; copy: string }) {
  return (
    <View style={styles.emptyCard}>
      <View style={styles.emptyIcon}>{icon}</View>
      <View style={styles.emptyContent}><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyCopy}>{copy}</Text></View>
    </View>
  );
}

function FeedUnavailable({ onRetry }: { onRetry: () => void }) {
  return (
    <Pressable onPress={onRetry} style={({ pressed }) => [styles.feedUnavailable, pressed && styles.cardPressed]} accessibilityRole="button">
      <Info size={17} color={colors.caution} />
      <Text style={styles.feedUnavailableText}>This update couldn’t load. Tap to try again.</Text>
      <RefreshCw size={15} color={colors.primaryDark} />
    </Pressable>
  );
}

function InlineNotice({ title, copy, onPress, action }: { title: string; copy: string; onPress: () => void; action: string }) {
  return (
    <View style={styles.inlineNotice}>
      <View style={styles.noticeIcon}><Info size={16} color={colors.caution} /></View>
      <View style={styles.noticeText}><Text style={styles.noticeTitle}>{title}</Text><Text style={styles.noticeCopy}>{copy}</Text></View>
      <Pressable onPress={onPress} style={styles.noticeAction} accessibilityRole="button"><Text style={styles.noticeActionText}>{action}</Text></Pressable>
    </View>
  );
}

function LoadingHome() {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.loadingScreen}>
        <View style={styles.brandMark}><View style={styles.markSquare} /><View style={[styles.markSquare, styles.markAccent]} /><View style={[styles.markSquare, styles.markAccent]} /><View style={styles.markSquare} /></View>
        <ActivityIndicator color={colors.primary} style={{ marginTop: 16 }} />
        <Text style={styles.loadingText}>Getting today’s class updates…</Text>
      </View>
    </SafeAreaView>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.errorScreen}>
        <View style={styles.emptyIcon}><RefreshCw size={20} color={colors.primaryDark} /></View>
        <Text style={styles.errorTitle}>Your updates couldn’t load</Text>
        <Text style={styles.errorCopy}>Check your connection, then try again. Your account and class records are still safe.</Text>
        <Pressable onPress={onRetry} style={styles.retryButton} accessibilityRole="button"><Text style={styles.retryButtonText}>Try again</Text></Pressable>
      </View>
    </SafeAreaView>
  );
}

function NoLearnerState({ onRetry, onSignOut }: { onRetry: () => void; onSignOut: () => void }) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.errorScreen}>
        <View style={styles.emptyIcon}><GraduationCap size={22} color={colors.primaryDark} /></View>
        <Text style={styles.errorTitle}>Your account isn’t linked yet</Text>
        <Text style={styles.errorCopy}>Ask your centre admin to connect this invited account to your child. You’ll see their class updates once the link is in place.</Text>
        <Pressable onPress={onRetry} style={styles.retryButton} accessibilityRole="button"><Text style={styles.retryButtonText}>Check again</Text></Pressable>
        <Pressable onPress={onSignOut} style={styles.signOutTextButton} accessibilityRole="button"><Text style={styles.signOutText}>Sign out</Text></Pressable>
      </View>
    </SafeAreaView>
  );
}

function LearnerPicker({
  visible,
  learners,
  selectedId,
  onClose,
  onSelect,
}: {
  visible: boolean;
  learners: ParentLearner[];
  selectedId: string;
  onClose: () => void;
  onSelect: (id: string) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close learner list" />
        <View style={styles.smallSheet}>
          <View style={styles.sheetHeader}>
            <View><Text style={styles.sheetEyebrow}>YOUR FAMILY</Text><Text style={styles.sheetTitle}>Choose a child</Text></View>
            <Pressable onPress={onClose} style={styles.sheetClose} accessibilityRole="button" accessibilityLabel="Close learner list"><X size={19} color={colors.ink} /></Pressable>
          </View>
          {learners.map((learner) => {
            const selected = learner.id === selectedId;
            const secondary = [learner.gradeLabel, learner.batchName].filter(Boolean).join(' · ') || 'Class details not added yet';
            return (
              <Pressable key={learner.id} onPress={() => onSelect(learner.id)} style={[styles.learnerOption, selected && styles.learnerOptionSelected]} accessibilityRole="button" accessibilityState={{ selected }}>
                <View style={styles.learnerAvatar}><Text style={styles.learnerInitials}>{learner.fullName.slice(0, 1).toUpperCase()}</Text></View>
                <View style={styles.learnerText}><Text style={styles.learnerName}>{learner.fullName}</Text><Text style={styles.learnerMeta}>{secondary}</Text></View>
                {selected ? <Check size={18} color={colors.primaryDark} /> : null}
              </Pressable>
            );
          })}
        </View>
      </View>
    </Modal>
  );
}

function AnnouncementsSheet({
  visible,
  announcements,
  readIds,
  onRead,
  unavailable,
  onClose,
  onRetry,
}: {
  visible: boolean;
  announcements: ParentAnnouncement[];
  readIds: string[];
  onRead: (id: string) => void;
  unavailable: boolean;
  onClose: () => void;
  onRetry: () => void;
}) {
  const reducedMotion = useReducedMotion();
  return (
    <Modal visible={visible} transparent animationType={reducedMotion ? 'none' : 'slide'} onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close centre updates" />
        <View style={styles.smallSheet}>
          <View style={styles.sheetHeader}>
            <View style={styles.sheetTitleRow}><View style={styles.sheetTitleIcon}><Bell size={17} color={colors.primaryDark} /></View><View><Text style={styles.sheetEyebrow}>CENTRE UPDATES</Text><Text style={styles.sheetTitle}>Announcements</Text></View></View>
            <Pressable onPress={onClose} style={styles.sheetClose} accessibilityRole="button" accessibilityLabel="Close announcements"><X size={19} color={colors.ink} /></Pressable>
          </View>
          {unavailable ? (
            <FeedUnavailable onRetry={onRetry} />
          ) : announcements.length ? (
            announcements.map((announcement) => (
              <Pressable key={announcement.id} onPress={() => onRead(announcement.id)} style={[styles.announcementListItem, !readIds.includes(announcement.id) && styles.announcementUnread]} accessibilityRole="button" accessibilityState={{ selected: readIds.includes(announcement.id) }} accessibilityLabel={`${announcement.title}. ${readIds.includes(announcement.id) ? 'Read' : 'Unread; tap to mark read'}`}>
                <View style={styles.announcementReadHeader}><Text style={styles.announcementDate}>{shortDateLabel(announcement.publishedAt.slice(0, 10))}</Text>{readIds.includes(announcement.id) ? <Text style={styles.announcementReadLabel}>READ</Text> : <Text style={styles.announcementUnreadLabel}>NEW · TAP WHEN READ</Text>}</View>
                <Text style={styles.announcementTitle}>{announcement.title}</Text>
                <Text style={styles.announcementCopy}>{announcement.body}</Text>
              </Pressable>
            ))
          ) : (
            <EmptyCard icon={<Bell size={18} color={colors.primaryDark} />} title="No new announcements" copy="Updates from your centre will stay here until you’ve seen them." />
          )}
        </View>
      </View>
    </Modal>
  );
}

function AccountSheet({
  visible,
  email,
  demo,
  onClose,
  onTeacherDemo,
  onSignOut,
}: {
  visible: boolean;
  email: string | null;
  demo: boolean;
  onClose: () => void;
  onTeacherDemo: () => void;
  onSignOut: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close account options" />
        <View style={styles.smallSheet}>
          <View style={styles.sheetHeader}>
            <View><Text style={styles.sheetEyebrow}>ACCOUNT</Text><Text style={styles.sheetTitle}>{demo ? 'Sample parent' : 'Your account'}</Text></View>
            <Pressable onPress={onClose} style={styles.sheetClose} accessibilityRole="button" accessibilityLabel="Close account options"><X size={19} color={colors.ink} /></Pressable>
          </View>
          {email ? <Text style={styles.accountEmail}>{email}</Text> : <Text style={styles.accountEmail}>Previewing sample records on this development build.</Text>}
          {demo ? <Pressable onPress={onTeacherDemo} style={styles.signOutButton} accessibilityRole="button"><BookOpenCheck size={17} color={colors.primaryDark} /><Text style={[styles.signOutButtonText, { color: colors.primaryDark }]}>Open teacher sample</Text></Pressable> : null}
          <Pressable onPress={onSignOut} style={({ pressed }) => [styles.signOutButton, pressed && styles.cardPressed]} accessibilityRole="button">
            <LogOut size={17} color={colors.absent} /><Text style={styles.signOutButtonText}>{demo ? 'Exit sample view' : 'Sign out'}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function timeLabel(time: string) {
  const [hour, minute] = time.split(':').map(Number);
  return new Date(2000, 0, 1, hour, minute).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  page: { paddingHorizontal: 20, paddingTop: 9, paddingBottom: 30, maxWidth: 620, width: '100%', alignSelf: 'center' },
  topBar: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandMark: { width: 29, height: 29, borderRadius: 10, backgroundColor: colors.hero, padding: 6, flexDirection: 'row', flexWrap: 'wrap', gap: 3, alignContent: 'center', justifyContent: 'center' },
  markSquare: { width: 6, height: 6, borderRadius: 2, backgroundColor: '#F7F4E9' },
  markAccent: { backgroundColor: '#AFC0FF' },
  brandName: { color: colors.ink, fontSize: 17, fontWeight: '700', letterSpacing: -0.5 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  avatarButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryTint },
  notificationDot: { position: 'absolute', right: 9, top: 8, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.absent, borderWidth: 1, borderColor: colors.surface },
  greetingBlock: { marginTop: 22, marginBottom: 16 },
  greeting: { color: colors.primaryDark, fontSize: 13, lineHeight: 18, fontWeight: '600', marginTop: 7 },
  pageTitle: { color: colors.ink, fontSize: 29, lineHeight: 35, letterSpacing: -1.1, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 6 },
  learnerSwitcher: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 13, paddingVertical: 10, backgroundColor: colors.surface, borderRadius: 17, borderWidth: 1, borderColor: colors.line, marginBottom: 16 },
  learnerAvatar: { width: 41, height: 41, borderRadius: 15, backgroundColor: '#E8EBF8', alignItems: 'center', justifyContent: 'center' },
  learnerInitials: { color: colors.primaryDark, fontSize: 14, fontWeight: '800' },
  learnerText: { flex: 1 },
  switchChildButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: 12, backgroundColor: '#EAF0FF', paddingHorizontal: 10 },
  switchChildText: { color: colors.primaryDark, fontSize: 11, fontWeight: '700' },
  learnerName: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  learnerMeta: { color: colors.muted, fontSize: 12, marginTop: 3 },
  attendanceHero: { overflow: 'hidden', backgroundColor: colors.hero, borderRadius: 25, padding: 19, shadowColor: colors.hero, shadowOpacity: 0.16, shadowRadius: 18, shadowOffset: { width: 0, height: 9 }, elevation: 3 },
  heroTopLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroEyebrow: { color: '#C9D2F1', fontSize: 11, letterSpacing: 1, fontWeight: '700', marginTop: 3 },
  heroWeek: { color: '#F7F7FB', fontSize: 16, lineHeight: 21, fontWeight: '800' },
  ringWrap: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center' },
  ringCenter: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  ringNumber: { color: colors.white, fontSize: 20, lineHeight: 22, fontWeight: '700' },
  ringLabel: { color: '#C9D2F1', fontSize: 11, fontWeight: '800', letterSpacing: 0.4, marginTop: 1 },
  heroHeadline: { color: colors.white, fontSize: 20, lineHeight: 26, fontWeight: '700', letterSpacing: -0.4, marginTop: 10, maxWidth: 360 },
  heroBody: { color: '#DFE5F8', fontSize: 13, lineHeight: 19, marginTop: 4 },
  weekStrip: { flexDirection: 'row', justifyContent: 'space-between', gap: 4, marginTop: 17 },
  weekDay: { flex: 1, minWidth: 0, minHeight: 66, alignItems: 'center', justifyContent: 'center', borderRadius: 14, paddingVertical: 6 },
  weekDayActive: { backgroundColor: '#4059A1' },
  weekDayLabel: { color: '#C9D2F1', fontSize: 11, fontWeight: '700' },
  weekDayLabelActive: { color: colors.white },
  weekDayDate: { color: colors.white, fontSize: 14, fontWeight: '700', marginTop: 2 },
  weekDayDateActive: { color: colors.white },
  weekDayDots: { height: 5, flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4 },
  weekDot: { width: 5, height: 5, borderRadius: 3, borderWidth: 0 },
  selectedDaySummary: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32, marginTop: 11 },
  statusMarker: { width: 7, height: 7, borderRadius: 4 },
  selectedDayCopy: { flex: 1, color: '#F4F6FC', fontSize: 12, fontWeight: '600' },
  classesCount: { color: '#C9D2F1', fontSize: 11 },
  heroSummary: { color: '#D8DFF5', fontSize: 11, lineHeight: 16, marginTop: 1 },
  heroDetailsButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, minHeight: 46, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)', backgroundColor: 'rgba(255,255,255,0.08)', marginTop: 14 },
  heroDetailsText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  heroButtonPressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 25, marginBottom: 12 },
  sectionEyebrow: { color: colors.muted, fontSize: 11, lineHeight: 14, letterSpacing: 0.7, fontWeight: '600', marginTop: 3 },
  sectionTitle: { color: colors.ink, fontSize: 19, lineHeight: 24, letterSpacing: -0.4, fontWeight: '800' },
  todayBar: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 13, paddingVertical: 10, borderRadius: 18, backgroundColor: colors.primaryDark, marginTop: 24, marginBottom: 12 },
  todayBarIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' },
  todayBarCopy: { flex: 1 }, todayBarTitle: { color: colors.white, fontSize: 17, lineHeight: 21, fontWeight: '800' },
  todayBarSubtitle: { color: '#D9E1FF', fontSize: 11, fontWeight: '700', letterSpacing: 0.5, marginTop: 3 },
  todayBarLink: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 12, backgroundColor: '#F4F6FF', paddingHorizontal: 9 },
  todayBarLinkText: { color: colors.primaryDark, fontSize: 11, fontWeight: '800' },
  textLink: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 2, paddingLeft: 8 },
  textLinkLabel: { color: colors.primaryDark, fontSize: 12, fontWeight: '700' },
  todayList: { gap: 10 },
  todayCard: { backgroundColor: colors.surface, borderRadius: 19, borderWidth: 1, borderColor: colors.line, padding: 14 },
  cardPressed: { opacity: 0.9 },
  todayCardTop: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 47 },
  subjectIcon: { width: 41, height: 41, borderRadius: 14, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  subjectDetails: { flex: 1 },
  subjectMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  subjectTime: { color: colors.muted, fontSize: 11, letterSpacing: 0.5, fontWeight: '700' },
  subjectName: { color: colors.ink, fontSize: 16, fontWeight: '700', marginTop: 4 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 4 },
  statusPip: { width: 5, height: 5, borderRadius: 3 },
  statusPillText: { fontSize: 11, fontWeight: '700' },
  todayDetails: { marginLeft: 52, paddingBottom: 1 },
  detailRule: { height: 1, backgroundColor: '#F0EEE7', marginTop: 10, marginBottom: 10 },
  lessonSummary: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  lessonPending: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  homeworkRow: { borderTopWidth: 1, borderTopColor: '#F0EEE7', paddingTop: 10, marginTop: 10 },
  homeworkLabel: { color: colors.caution, fontSize: 11, letterSpacing: 0.8, fontWeight: '800', marginBottom: 4 },
  homeworkText: { color: colors.ink, fontSize: 13, lineHeight: 19, fontWeight: '600' },
  emptyCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 15 },
  emptyIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  emptyContent: { flex: 1, paddingTop: 1 },
  emptyTitle: { color: colors.ink, fontSize: 14, lineHeight: 20, fontWeight: '700' },
  emptyCopy: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  syllabusCard: { backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 14, marginBottom: 9 },
  syllabusHeader: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  syllabusSubjectIcon: { width: 32, height: 32, borderRadius: 11, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  syllabusSubject: { flex: 1, color: colors.ink, fontSize: 14, fontWeight: '700' },
  syllabusPercent: { color: colors.primaryDark, fontSize: 14, fontWeight: '800' },
  syllabusTrack: { height: 7, borderRadius: 4, overflow: 'hidden', backgroundColor: '#E8EAF2', marginTop: 12 },
  syllabusFill: { height: '100%', borderRadius: 4, backgroundColor: colors.primary },
  syllabusDetails: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 8 },
  syllabusCount: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  syllabusCurrent: { flex: 1, color: colors.primaryDark, fontSize: 11, textAlign: 'right' },
  lessonCard: { backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.line, flexDirection: 'row', overflow: 'hidden', marginBottom: 9 },
  lessonAccent: { width: 4, backgroundColor: colors.primary },
  lessonCardContent: { flex: 1, paddingHorizontal: 14, paddingVertical: 13 },
  lessonCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  lessonSubject: { color: colors.primaryDark, fontSize: 11, fontWeight: '800', letterSpacing: 0.2 },
  lessonDate: { color: colors.muted, fontSize: 11 },
  lessonTopic: { color: colors.ink, fontSize: 14, lineHeight: 20, fontWeight: '600', marginTop: 5 },
  homeworkChip: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 10, backgroundColor: colors.cautionTint, paddingHorizontal: 9, paddingVertical: 6, marginTop: 9 },
  homeworkChipText: { color: colors.caution, fontSize: 11, fontWeight: '600', flexShrink: 1 },
  remarkCard: { flexDirection: 'row', gap: 11, backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 15, marginBottom: 9 },
  remarkPip: { width: 6, borderRadius: 4, alignSelf: 'stretch' },
  remarkContent: { flex: 1 },
  remarkTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  remarkTone: { fontSize: 11, fontWeight: '800' },
  remarkDate: { color: colors.muted, fontSize: 11 },
  remarkMessage: { color: colors.ink, fontSize: 13, lineHeight: 20, marginTop: 6 },
  announcementCard: { backgroundColor: '#EEF0F9', borderRadius: 19, borderWidth: 1, borderColor: '#D9DEF1', padding: 16, marginTop: 24 },
  announcementTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  announcementLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  announcementEyebrow: { color: colors.primaryDark, fontSize: 11, letterSpacing: 0.8, fontWeight: '800' },
  announcementDate: { color: colors.muted, fontSize: 11 },
  announcementTitle: { color: colors.ink, fontSize: 15, lineHeight: 21, fontWeight: '700', marginTop: 10 },
  announcementCopy: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 5 },
  announcementLink: { minHeight: 40, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 5, paddingRight: 8 },
  privacyFootnote: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 24, marginBottom: 8 },
  refreshBanner: { minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginBottom: 10 },
  refreshText: { color: colors.primaryDark, fontSize: 12, fontWeight: '600' },
  inlineNotice: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 14, backgroundColor: colors.cautionTint, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12 },
  noticeIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5E6C4' },
  noticeText: { flex: 1 },
  noticeTitle: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  noticeCopy: { color: colors.muted, fontSize: 11, lineHeight: 15, marginTop: 2 },
  noticeAction: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 4 },
  noticeActionText: { color: colors.caution, fontSize: 11, fontWeight: '800' },
  feedUnavailable: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 13, borderRadius: 15, backgroundColor: colors.cautionTint, marginBottom: 9 },
  feedUnavailableText: { flex: 1, color: colors.muted, fontSize: 12, lineHeight: 17 },
  loadingScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas },
  loadingText: { color: colors.muted, fontSize: 13, marginTop: 12 },
  errorScreen: { flex: 1, justifyContent: 'center', paddingHorizontal: 28, backgroundColor: colors.canvas },
  errorTitle: { color: colors.ink, fontSize: 24, lineHeight: 30, letterSpacing: -0.5, fontWeight: '700', marginTop: 16 },
  errorCopy: { color: colors.muted, fontSize: 15, lineHeight: 23, marginTop: 8, maxWidth: 410 },
  retryButton: { alignSelf: 'flex-start', minHeight: 48, paddingHorizontal: 18, justifyContent: 'center', borderRadius: 14, backgroundColor: colors.primaryDark, marginTop: 20 },
  retryButtonText: { color: colors.white, fontSize: 14, fontWeight: '700' },
  signOutTextButton: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginTop: 5, paddingHorizontal: 4 },
  signOutText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  sampleBanner: { minHeight: 55, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 15, borderWidth: 1, borderColor: '#D5DBF4', backgroundColor: '#EEF0FA', marginBottom: 10 },
  sampleMark: { width: 28, height: 28, borderRadius: 10, backgroundColor: '#DDE3FA', alignItems: 'center', justifyContent: 'center' },
  sampleTextWrap: { flex: 1 },
  sampleTitle: { color: colors.primaryDark, fontSize: 12, fontWeight: '800' },
  sampleCopy: { color: colors.muted, fontSize: 11, marginTop: 2 },
  sampleExit: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 7 },
  sampleExitText: { color: colors.primaryDark, fontSize: 12, fontWeight: '800' },
  pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(24,34,30,0.42)' },
  smallSheet: { backgroundColor: colors.canvas, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 26, maxHeight: '82%' },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  sheetTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sheetTitleIcon: { width: 37, height: 37, borderRadius: 13, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  sheetEyebrow: { color: colors.primaryDark, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  sheetTitle: { color: colors.ink, fontSize: 19, fontWeight: '700', letterSpacing: -0.4, marginTop: 3 },
  sheetClose: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  learnerOption: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 10, borderRadius: 15, marginTop: 4 },
  learnerOptionSelected: { backgroundColor: colors.primaryTint },
  accountEmail: { color: colors.muted, fontSize: 13, lineHeight: 19, padding: 13, borderRadius: 13, backgroundColor: colors.surface },
  signOutButton: { minHeight: 49, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, paddingHorizontal: 13, backgroundColor: colors.absentTint, marginTop: 15 },
  signOutButtonText: { color: colors.absent, fontSize: 14, fontWeight: '700' },
  announcementListItem: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 14, marginBottom: 9 },
  announcementUnread: { borderColor: '#E1A7A9', backgroundColor: '#FFF8F8' }, announcementReadHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, announcementReadLabel: { color: colors.muted, fontSize: 11, letterSpacing: 0.5, fontWeight: '800' }, announcementUnreadLabel: { color: colors.absent, fontSize: 11, letterSpacing: 0.4, fontWeight: '800' },
});
