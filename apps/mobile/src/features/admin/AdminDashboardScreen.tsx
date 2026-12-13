import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Modal,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpenCheck,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Phone,
  FileText,
  TrendingUp,
  Search,
  UsersRound,
  X,
} from 'lucide-react-native';
import { AppText as Text } from '@/design/AppText';
import { colors } from '@/design/tokens';
import { useSession } from '@/providers/SessionProvider';

type AdminSection = 'Overview' | 'Faculty' | 'Students' | 'Diary' | 'Timetable' | 'Requests' | 'Fees' | 'Syllabus' | 'Announcements';

const NAV_ITEMS: { label: AdminSection; icon: typeof LayoutDashboard }[] = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Faculty', icon: UsersRound },
  { label: 'Students', icon: GraduationCap },
  { label: 'Diary', icon: BookOpenCheck },
  { label: 'Timetable', icon: CalendarDays },
  { label: 'Requests', icon: Activity },
  { label: 'Fees', icon: CircleDollarSign },
  { label: 'Syllabus', icon: BookOpenCheck },
  { label: 'Announcements', icon: Bell },
];

const STANDARDS = ['All standards', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'];
const BATCHES_BY_STANDARD: Record<string, string[]> = {
  'Grade 9': ['Batch A', 'Batch B'],
  'Grade 10': ['Batch A', 'Batch B'],
  'Grade 11': ['Batch A', 'Batch B'],
  'Grade 12': ['Batch A', 'Batch B'],
};
const BATCH_OPTIONS = ['All batches', 'Batch A', 'Batch B'];
const SAMPLE_BATCH_ACTIVITY = [
  { standard: 'Grade 9', batch: 'Batch A', facultyPresent: 2, facultyTotal: 2, learnersPresent: 59, learnersTotal: 62, learnersOnLeave: 1, diariesSubmitted: 2, diariesTotal: 2, feesDue: 4500, overdueAccounts: 1, syllabus: 70, subjects: [['Mathematics', 73], ['Science', 68], ['English', 69]] as [string, number][] },
  { standard: 'Grade 9', batch: 'Batch B', facultyPresent: 2, facultyTotal: 2, learnersPresent: 59, learnersTotal: 63, learnersOnLeave: 1, diariesSubmitted: 2, diariesTotal: 2, feesDue: 4000, overdueAccounts: 1, syllabus: 78, subjects: [['Mathematics', 80], ['Science', 76], ['English', 78]] as [string, number][] },
  { standard: 'Grade 10', batch: 'Batch A', facultyPresent: 3, facultyTotal: 3, learnersPresent: 69, learnersTotal: 75, learnersOnLeave: 1, diariesSubmitted: 3, diariesTotal: 3, feesDue: 7500, overdueAccounts: 1, syllabus: 69, subjects: [['Mathematics', 72], ['Science', 66], ['English', 69]] as [string, number][] },
  { standard: 'Grade 10', batch: 'Batch B', facultyPresent: 2, facultyTotal: 3, learnersPresent: 67, learnersTotal: 75, learnersOnLeave: 2, diariesSubmitted: 2, diariesTotal: 4, feesDue: 8500, overdueAccounts: 2, syllabus: 67, subjects: [['Mathematics', 69], ['Science', 64], ['English', 68]] as [string, number][] },
  { standard: 'Grade 11', batch: 'Batch A', facultyPresent: 2, facultyTotal: 3, learnersPresent: 45, learnersTotal: 50, learnersOnLeave: 1, diariesSubmitted: 2, diariesTotal: 2, feesDue: 5000, overdueAccounts: 1, syllabus: 60, subjects: [['Mathematics', 63], ['Physics', 58], ['Chemistry', 59]] as [string, number][] },
  { standard: 'Grade 11', batch: 'Batch B', facultyPresent: 2, facultyTotal: 2, learnersPresent: 45, learnersTotal: 50, learnersOnLeave: 1, diariesSubmitted: 1, diariesTotal: 2, feesDue: 5000, overdueAccounts: 0, syllabus: 62, subjects: [['Mathematics', 65], ['Physics', 60], ['Chemistry', 61]] as [string, number][] },
  { standard: 'Grade 12', batch: 'Batch A', facultyPresent: 3, facultyTotal: 3, learnersPresent: 42, learnersTotal: 45, learnersOnLeave: 1, diariesSubmitted: 1, diariesTotal: 2, feesDue: 4000, overdueAccounts: 0, syllabus: 68, subjects: [['Mathematics', 72], ['Physics', 64], ['Chemistry', 68]] as [string, number][] },
  { standard: 'Grade 12', batch: 'Batch B', facultyPresent: 2, facultyTotal: 3, learnersPresent: 42, learnersTotal: 45, learnersOnLeave: 0, diariesSubmitted: 1, diariesTotal: 1, feesDue: 4000, overdueAccounts: 0, syllabus: 70, subjects: [['Mathematics', 74], ['Physics', 66], ['Chemistry', 70]] as [string, number][] },
];
type SampleTeacher = { name: string; subjects: string; status: 'Present' | 'Absent' | 'On leave'; diary: 'Submitted' | 'Not submitted' };
const SAMPLE_TEACHERS: SampleTeacher[] = [
  { name: 'Mira Shah', subjects: 'Mathematics · Grade 10 · Batch B', status: 'Absent' as const, diary: 'Not submitted' },
  { name: 'Dev Patel', subjects: 'Science · Grade 10 · Batch B', status: 'On leave' as const, diary: 'Submitted' },
  { name: 'Anaya Rao', subjects: 'English · Grade 9 · Batch A', status: 'Present' as const, diary: 'Submitted' },
];
type StudentStatus = 'Present' | 'Absent' | 'Not marked';
type SampleStudent = [name: string, classLabel: string, status: StudentStatus, roll: string];
const SAMPLE_STUDENTS: SampleStudent[] = [
  ['Aarav Mehta', 'Grade 10 · Batch B', 'Present', 'S-014'], ['Maira Shah', 'Grade 10 · Batch B', 'Absent', 'S-021'], ['Ishaan Rao', 'Grade 10 · Batch B', 'Absent', 'S-032'],
  ['Anika Patel', 'Grade 9 · Batch A', 'Present', 'S-008'], ['Kabir Joshi', 'Grade 11 · Batch A', 'Absent', 'S-044'], ['Sara Khan', 'Grade 12 · Batch B', 'Absent', 'S-051'],
];
const SAMPLE_STUDENT_DETAILS: Record<string, { presentDays: number; absentDays: number; streak: number; sms: 'Sent · seen' | 'Sent · not seen' | 'Not sent'; guardian: string; marks: [string, number, number][]; feesPaid: number; feesDue: number; grace: string; remarks: string[]; leave: string }> = {
  'S-014': { presentDays: 88, absentDays: 4, streak: 0, sms: 'Sent · seen', guardian: 'Guardian contact unavailable', marks: [['Mathematics', 82, 100], ['Science', 76, 100], ['English', 88, 100]], feesPaid: 18000, feesDue: 3500, grace: 'No request', remarks: ['Consistently completes class practice.'], leave: 'No leave request' },
  'S-021': { presentDays: 84, absentDays: 8, streak: 2, sms: 'Sent · not seen', guardian: 'Guardian contact unavailable', marks: [['Mathematics', 91, 100], ['Science', 87, 100], ['English', 79, 100]], feesPaid: 21500, feesDue: 0, grace: 'No request', remarks: ['Helped a classmate during group work.', 'Shared a thoughtful solution during discussion.'], leave: 'No leave request' },
  'S-032': { presentDays: 78, absentDays: 14, streak: 2, sms: 'Sent · seen', guardian: 'Guardian contact unavailable', marks: [['Mathematics', 62, 100], ['Science', 68, 100], ['English', 72, 100]], feesPaid: 15000, feesDue: 3500, grace: 'Requested · awaiting review', remarks: ['Needs support with multi-step problems.'], leave: 'No leave request' },
  'S-008': { presentDays: 90, absentDays: 2, streak: 0, sms: 'Sent · seen', guardian: 'Guardian contact unavailable', marks: [['Mathematics', 74, 100], ['Science', 81, 100], ['English', 93, 100]], feesPaid: 16000, feesDue: 0, grace: 'No request', remarks: ['Strong reading progress this month.'], leave: 'Approved · 3 Dec' },
  'S-044': { presentDays: 80, absentDays: 10, streak: 3, sms: 'Not sent', guardian: 'Guardian contact unavailable', marks: [['Mathematics', 58, 100], ['Physics', 64, 100], ['Chemistry', 60, 100]], feesPaid: 12000, feesDue: 5000, grace: 'No request', remarks: ['Check in about recent missed practice.', 'Offer a short revision plan before the next assessment.'], leave: 'No leave request' },
  'S-051': { presentDays: 74, absentDays: 16, streak: 3, sms: 'Not sent', guardian: 'Guardian contact unavailable', marks: [['Mathematics', 69, 100], ['Physics', 73, 100], ['Chemistry', 65, 100]], feesPaid: 24000, feesDue: 2000, grace: 'Requested · awaiting review', remarks: ['Improved after the last revision session.'], leave: 'Pending · 12–13 Dec' },
};
const SAMPLE_TEACHER_DETAILS: Record<string, { daysPresent: number; daysAbsent: number; daysLeave: number; daysTotal: number; remarks: string[]; subjects: { grade: string; batch: string; subject: string; progress: number; covered: number; remaining: number }[]; diaries: { date: string; classLabel: string; subject: string; lesson: string; homework: string }[] }> = {
  'Mira Shah': { daysPresent: 18, daysAbsent: 3, daysLeave: 1, daysTotal: 22, remarks: ['Aarav Mehta · class participation', 'Ishaan Rao · needs follow-up'], subjects: [{ grade: 'Grade 10', batch: 'Batch B', subject: 'Mathematics', progress: 48, covered: 8, remaining: 9 }, { grade: 'Grade 10', batch: 'Batch B', subject: 'Science', progress: 72, covered: 13, remaining: 5 }], diaries: [{ date: '9 Dec', classLabel: 'Grade 10 · Batch B', subject: 'Mathematics', lesson: 'We solved quadratic equations using factorisation.', homework: 'Complete questions 4–8 from the practice sheet.' }] },
  'Dev Patel': { daysPresent: 20, daysAbsent: 1, daysLeave: 1, daysTotal: 22, remarks: ['Maira Shah · lab collaboration'], subjects: [{ grade: 'Grade 10', batch: 'Batch B', subject: 'Science', progress: 64, covered: 11, remaining: 6 }], diaries: [{ date: '10 Dec', classLabel: 'Grade 10 · Batch B', subject: 'Science', lesson: 'We explored gravitational force and compared mass with weight.', homework: 'Read the next section and answer questions 1–3.' }] },
  'Anaya Rao': { daysPresent: 21, daysAbsent: 1, daysLeave: 0, daysTotal: 22, remarks: ['Aarav Mehta · reading progress'], subjects: [{ grade: 'Grade 9', batch: 'Batch A', subject: 'English', progress: 69, covered: 9, remaining: 4 }], diaries: [{ date: '10 Dec', classLabel: 'Grade 9 · Batch A', subject: 'English', lesson: 'We identified the main idea and supporting details in the passage.', homework: 'Write a short summary in your own words.' }] },
};
const SAMPLE_FEE_COHORTS = [
  { grade: 'Grade 9', batch: 'Batch A', board: 'Junior foundation', demand: 50000, collected: 40000, grace: 1000, critical: 9000, enrolled: 62, paid: 53, overdue: 2 },
  { grade: 'Grade 9', batch: 'Batch B', board: 'Junior foundation', demand: 40000, collected: 31000, grace: 2000, critical: 7000, enrolled: 63, paid: 54, overdue: 2 },
  { grade: 'Grade 10', batch: 'Batch A', board: 'Dual board track', demand: 75000, collected: 65000, grace: 1000, critical: 9000, enrolled: 75, paid: 64, overdue: 2 },
  { grade: 'Grade 10', batch: 'Batch B', board: 'Dual board track', demand: 70000, collected: 63000, grace: 1000, critical: 6000, enrolled: 75, paid: 64, overdue: 2 },
  { grade: 'Grade 11', batch: 'Batch A', board: 'CBSE national', demand: 90000, collected: 70000, grace: 19000, critical: 1000, enrolled: 50, paid: 43, overdue: 1 },
  { grade: 'Grade 11', batch: 'Batch B', board: 'CBSE national', demand: 85000, collected: 70000, grace: 14000, critical: 1000, enrolled: 50, paid: 43, overdue: 1 },
  { grade: 'Grade 12', batch: 'Batch A', board: 'HSC state board', demand: 100000, collected: 92000, grace: 7000, critical: 1000, enrolled: 45, paid: 39, overdue: 1 },
  { grade: 'Grade 12', batch: 'Batch B', board: 'HSC state board', demand: 100000, collected: 93000, grace: 7000, critical: 0, enrolled: 45, paid: 40, overdue: 0 },
];
const SAMPLE_FEE_ACCOUNTS = [
  { name: 'Aarav Mehta', roll: 'S-014', grade: 'Grade 10', batch: 'Batch B', board: 'Dual board track', guardian: 'Guardian contact unavailable', installment: 'Term II · Installment 2', due: 15000, dueDate: '15 Dec 2026', aging: '18 days overdue', status: 'Critical overdue', automation: 'Nudge #4 · SMS reminder', reminder: 'Sent 2 days ago · read', grace: 'No grace request', expected: 'No date shared' },
  { name: 'Diya Kothari', roll: 'S-063', grade: 'Grade 11', batch: 'Batch A', board: 'CBSE national', guardian: 'Guardian contact unavailable', installment: 'Term II · Partial', due: 10000, dueDate: '17 Dec 2026', aging: '16 days overdue', status: 'Critical overdue', automation: 'Nudge #3 · paused', reminder: 'Sent yesterday · unread', grace: 'No grace request', expected: 'No date shared' },
  { name: 'Rohan Verma', roll: 'S-042', grade: 'Grade 10', batch: 'Batch A', board: 'Dual board track', guardian: 'Guardian contact unavailable', installment: 'Term II · Full', due: 12500, dueDate: '20 Dec 2026', aging: '5 days remaining', status: 'Grace period', automation: 'Courtesy reminder', reminder: 'No reminder sent', grace: 'Approved · 7 days', expected: '20 Dec 2026' },
  { name: 'Tanvi Deshmukh', roll: 'S-037', grade: 'Grade 9', batch: 'Batch B', board: 'Junior foundation', guardian: 'Guardian contact unavailable', installment: 'Term II · Installment 1', due: 8000, dueDate: '22 Dec 2026', aging: '7 days remaining', status: 'Due soon', automation: 'Scheduled · 22 Dec', reminder: 'Scheduled · not sent', grace: 'No request', expected: '22 Dec 2026' },
  { name: 'Ishaan Rao', roll: 'S-032', grade: 'Grade 10', batch: 'Batch B', board: 'Dual board track', guardian: 'Guardian contact unavailable', installment: 'Term I tuition', due: 1500, dueDate: '—', aging: 'Reported today', status: 'Pending verification', automation: 'Paused for review', reminder: 'Paused for verification', grace: 'No request', expected: '—' },
  { name: 'Sara Khan', roll: 'S-051', grade: 'Grade 12', batch: 'Batch B', board: 'HSC state board', guardian: 'Guardian contact unavailable', installment: 'Lab materials', due: 0, dueDate: 'Settled', aging: 'Paid in full', status: 'Settled paid', automation: 'No action needed', reminder: 'Receipt confirmed', grace: 'No request', expected: '—' },
];
const SAMPLE_REQUESTS = [
  { title: 'Leave application', detail: 'Grade 10 · Batch B · 12–13 Dec', age: '18 min ago' },
  { title: 'Fee extension request', detail: 'Grade 9 · Batch A · due 15 Dec', age: '1 hr ago' },
];

function matchesScope(record: string, standard: string, batch: string) {
  return (standard === 'All standards' || record.includes(standard)) && (batch === 'All batches' || record.includes(batch));
}

function summarizeActivity(rows: typeof SAMPLE_BATCH_ACTIVITY) {
  const total = rows.reduce((result, row) => ({
    facultyPresent: result.facultyPresent + row.facultyPresent,
    facultyTotal: result.facultyTotal + row.facultyTotal,
    learnersPresent: result.learnersPresent + row.learnersPresent,
    learnersTotal: result.learnersTotal + row.learnersTotal,
    diariesSubmitted: result.diariesSubmitted + row.diariesSubmitted,
    diariesTotal: result.diariesTotal + row.diariesTotal,
    feesDue: result.feesDue + row.feesDue,
    overdueAccounts: result.overdueAccounts + row.overdueAccounts,
  }), { facultyPresent: 0, facultyTotal: 0, learnersPresent: 0, learnersTotal: 0, diariesSubmitted: 0, diariesTotal: 0, feesDue: 0, overdueAccounts: 0 });
  return {
    faculty: `${total.facultyPresent} / ${total.facultyTotal}`,
    facultyPresent: total.facultyPresent,
    facultyTotal: total.facultyTotal,
    facultyNote: `${total.facultyTotal - total.facultyPresent} absent or on leave`,
    attendance: `${total.learnersTotal ? Math.round((total.learnersPresent / total.learnersTotal) * 100) : 0}%`,
    students: `${total.learnersPresent} of ${total.learnersTotal} students`,
    learnersPresent: total.learnersPresent,
    learnersTotal: total.learnersTotal,
    diaries: `${total.diariesSubmitted} / ${total.diariesTotal}`,
    diaryNote: `${total.diariesTotal - total.diariesSubmitted} subject diaries still missing`,
    fees: `₹${total.feesDue.toLocaleString('en-IN')}`,
    feeNote: `${total.overdueAccounts} overdue accounts`,
  };
}

export function AdminDashboardScreen() {
  const { width } = useWindowDimensions();
  const { state, signOut } = useSession();
  const router = useRouter();
  const wide = width >= 1020;
  const reduceMotion = useReducedMotionPreference();
  const [section, setSection] = useState<AdminSection>('Overview');
  const [standard, setStandard] = useState(STANDARDS[0]);
  const [batch, setBatch] = useState('All batches');
  const [scopeMenuOpen, setScopeMenuOpen] = useState<'standard' | 'batch' | null>(null);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [search, setSearch] = useState('');
  const [decisions, setDecisions] = useState<Record<string, string>>({});
  const [expandedFacultySections, setExpandedFacultySections] = useState<Set<string>>(() => new Set());
  const [facultyMembers, setFacultyMembers] = useState(SAMPLE_TEACHERS);
  const [students, setStudents] = useState<SampleStudent[]>(SAMPLE_STUDENTS);
  const contentScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const contentScrollY = useRef(0);
  const nudgeContentScroll = (distance: number) => contentScrollRef.current?.scrollTo({ y: Math.max(0, contentScrollY.current + distance), animated: true });
  const [syllabusGrade, setSyllabusGrade] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const batchOptions = standard === 'All standards' ? BATCH_OPTIONS : ['All batches', ...(BATCHES_BY_STANDARD[standard] ?? [])];
  const scopedActivity = SAMPLE_BATCH_ACTIVITY.filter((row) => matchesScope(`${row.standard} · ${row.batch}`, standard, batch));
  const metrics = summarizeActivity(scopedActivity);
  const scopedRequests = SAMPLE_REQUESTS.filter((request) => matchesScope(request.detail, standard, batch));
  const showDiaryException = scopedActivity.some((row) => row.standard === 'Grade 10' && row.batch === 'Batch B' && row.diariesSubmitted < row.diariesTotal);
  const attentionCount = scopedRequests.length + Number(showDiaryException) + Number(scopedActivity.some((row) => row.overdueAccounts > 0));
  const filteredTeachers = useMemo(
    () => facultyMembers.filter((item) => matchesScope(item.subjects, standard, batch) && `${item.name} ${item.subjects}`.toLowerCase().includes(search.trim().toLowerCase())),
    [facultyMembers, standard, batch, search],
  );
  const dateLabel = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  if (state.status !== 'demo' || !__DEV__) {
    return (
      <View style={styles.deniedPage}>
        <View style={styles.deniedCard}>
          <Text style={styles.deniedTitle}>Admin access is not set up yet</Text>
          <Text style={styles.bodyMuted}>A real administrator sign-in and role check must be connected before this portal can show school records.</Text>
          <Pressable accessibilityRole="button" onPress={() => router.replace('/')} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Back to sign in</Text>
            <ArrowRight size={17} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
    );
  }

  const openSection = (next: AdminSection, nextStandard = standard, nextBatch = batch) => {
    setSection(next);
    setMenuOpen(false);
    setStandard(nextStandard);
    setBatch(nextBatch);
    if (next === 'Syllabus') setSyllabusGrade(nextStandard === 'All standards' ? null : nextStandard);
    setSearch('');
  };

  return (
    <View style={[styles.app, !wide ? styles.appMobile : null]}>
      {wide ? <Sidebar reduceMotion={reduceMotion} active={section} expanded={sidebarExpanded} onExpandedChange={setSidebarExpanded} onSelect={openSection} onExit={() => void signOut()} /> : null}
      <View style={[styles.main, wide ? (sidebarExpanded ? styles.mainWithRailExpanded : styles.mainWithRail) : null]}>
        {!wide ? (
          <View style={styles.mobileHeader}>
            <View style={styles.brandLockup}><View style={styles.brandMark}><View /><View /><View /><View /></View><Text style={styles.brand}>sandyboard</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel="Open navigation" onPress={() => setMenuOpen((v) => !v)} style={styles.iconButton}>
              {menuOpen ? <X size={20} color={colors.ink} /> : <Menu size={20} color={colors.ink} />}
            </Pressable>
          </View>
        ) : null}
        {!wide && menuOpen ? <MobileMenu active={section} onSelect={openSection} /> : null}
        <ScrollView ref={contentScrollRef} onScroll={(event) => { contentScrollY.current = event.nativeEvent.contentOffset.y; }} scrollEventThrottle={16} contentContainerStyle={[styles.content, wide ? styles.contentWide : null]} showsVerticalScrollIndicator={false}>
          <View style={[styles.topline, !wide ? styles.toplineCompact : null]}>
            <Text style={styles.centreName}>Northstar Learning Centre</Text>
            <View style={[styles.topRight, !wide ? styles.topRightCompact : null]}>
              <View style={styles.dateBadge}><CalendarDays size={15} color={colors.muted} /><Text style={styles.dateText}>{dateLabel}</Text></View>
              {wide ? <Pressable accessibilityRole="button" accessibilityLabel="Open announcements, 3 unread" onPress={() => openSection('Announcements')} style={styles.bellButton}><Bell size={18} color={colors.ink} /><View style={styles.unreadDot} /></Pressable> : null}
              <View style={styles.avatar}><Text style={styles.avatarText}>AD</Text></View>
            </View>
          </View>

          <View style={[styles.headingRow, !wide ? styles.headingRowCompact : null]}>
            <View style={styles.headingTextWrap}>
              <Text style={styles.pageTitle}>{section === 'Overview' ? 'Centre overview' : section === 'Diary' ? 'Diary submissions' : section === 'Syllabus' ? 'Syllabus progress' : section}</Text>
              <Text style={styles.pageSub}>{section === 'Overview' ? 'Daily operations across 4 standards and 8 batches.' : `Review ${section.toLowerCase()} across the selected standard and batch.`}</Text>
            </View>
            <View style={[styles.headingActions, !wide ? styles.headingActionsCompact : null]}>
              <View style={[styles.scopeControl, !wide ? styles.scopeControlCompact : null]}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Filter standard: ${standard}`} accessibilityState={{ expanded: scopeMenuOpen === 'standard' }} onPress={() => setScopeMenuOpen(scopeMenuOpen === 'standard' ? null : 'standard')} style={[styles.filterButton, !wide ? styles.filterButtonCompact : null]}>
                  <Text style={styles.filterCaption}>Standard</Text><Text style={styles.filterLabel}>{standard}</Text><ChevronDown size={15} color={colors.ink} />
                </Pressable>
              </View>
              <View style={[styles.scopeControl, !wide ? styles.scopeControlCompact : null]}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Filter batch: ${batch}`} accessibilityState={{ expanded: scopeMenuOpen === 'batch' }} onPress={() => setScopeMenuOpen(scopeMenuOpen === 'batch' ? null : 'batch')} style={[styles.filterButton, !wide ? styles.filterButtonCompact : null]}>
                  <Text style={styles.filterCaption}>Batch</Text><Text style={styles.filterLabel}>{batch}</Text><ChevronDown size={15} color={colors.ink} />
                </Pressable>
              </View>
              {standard !== 'All standards' || batch !== 'All batches' ? <Pressable accessibilityRole="button" accessibilityLabel="Show all classes" onPress={() => openSection(section, 'All standards', 'All batches')} style={styles.allClassesButton}><Text style={styles.allClassesText}>All classes</Text></Pressable> : null}
            </View>
          </View>

          {section === 'Overview' && !wide && attentionCount > 0 ? <Pressable accessibilityRole="button" accessibilityLabel={`Review ${attentionCount} items`} onPress={() => openSection(showDiaryException ? 'Diary' : scopedRequests.length ? 'Requests' : 'Fees')} style={styles.attentionMobileAction}><View style={styles.attentionMobileCopy}><Text style={styles.attentionMobileTitle}>Review today’s top exception</Text><Text style={styles.attentionMobileMeta}>{showDiaryException ? 'Grade 10 · Batch B · Mathematics diary missing' : scopedRequests[0]?.title ?? metrics.feeNote}</Text></View><ArrowRight size={17} color="#091426" /></Pressable> : null}

          {section === 'Overview' ? (
            <>
              <View style={styles.metricGrid}>
                <MetricCard label="Faculty present" value={metrics.faculty} trend={metrics.facultyNote} icon={<UsersRound size={18} color="#091426" />} tone="blue" onPress={() => openSection('Faculty')} />
                <MetricCard label="Students attendance" value={metrics.attendance} trend={metrics.students} icon={<GraduationCap size={18} color="#24664F" />} tone="green" onPress={() => openSection('Students')} />
                <MetricCard label="Diary submissions" value={metrics.diaries} trend={metrics.diaryNote} icon={<BookOpenCheck size={18} color="#946118" />} tone="amber" onPress={() => openSection('Diary')} />
                <MetricCard label="Fees due" value={metrics.fees} trend={metrics.feeNote} icon={<CircleDollarSign size={18} color="#A5473E" />} tone="rose" onPress={() => openSection('Fees')} />
              </View>
              <View style={styles.indexLayout}>
                <CourseIndexPanel
                  rows={scopedActivity}
                  wide={wide}
                  onOpenBatch={(grade, selectedBatch) => openSection('Syllabus', grade, selectedBatch)}
                />
                <View style={styles.panel}>
                  <View style={styles.panelHeader}><View><Text style={styles.panelTitle}>Needs attention</Text><Text style={styles.panelSub}>Items needing attention</Text></View><Text style={styles.countPillText}>{attentionCount} open</Text></View>
                  {showDiaryException ? <Pressable accessibilityRole="button" onPress={() => openSection('Diary')} style={styles.requestRow}><View style={[styles.requestIcon, styles.requestIconAmber]}><BookOpenCheck size={17} color="#946118" /></View><View style={styles.requestText}><Text style={styles.requestTitle}>Diary not submitted</Text><Text style={styles.requestMeta}>Grade 10 · Batch B · Mathematics</Text></View><ChevronRight size={17} color="#52627A" /></Pressable> : null}
                  {scopedRequests.map((request) => <Pressable key={request.title} accessibilityRole="button" onPress={() => openSection('Requests')} style={styles.requestRow}><View style={[styles.requestIcon, styles.requestIconBlue]}><CalendarDays size={17} color="#091426" /></View><View style={styles.requestText}><Text style={styles.requestTitle}>{request.title}</Text><Text style={styles.requestMeta}>{request.detail} · {request.age}</Text></View><ChevronRight size={17} color="#52627A" /></Pressable>)}
                  {attentionCount === 0 ? <Text style={styles.emptySearch}>No items need attention in this scope.</Text> : null}
                  {scopedActivity.some((row) => row.overdueAccounts > 0) ? <Pressable accessibilityRole="button" onPress={() => openSection('Fees')} style={styles.requestRow}><View style={[styles.requestIcon, styles.requestIconRose]}><CircleDollarSign size={17} color="#A5473E" /></View><View style={styles.requestText}><Text style={styles.requestTitle}>{metrics.feeNote}</Text><Text style={styles.requestMeta}>Open the fee ledger to review accounts in this scope</Text></View><ChevronRight size={17} color="#52627A" /></Pressable> : null}
                </View>
              </View>
              <View style={styles.contentGrid}>
                <View style={styles.panel}>
                  <View style={styles.panelHeader}><View><Text style={styles.panelTitle}>Faculty attendance</Text><Text style={styles.panelSub}>Sorted by status · selected centre scope</Text></View><Pressable accessibilityRole="button" onPress={() => openSection('Faculty')} style={styles.panelFooter}><Text style={styles.panelFooterText}>Faculty detail</Text><ArrowRight size={15} color={colors.primaryDark} /></Pressable></View>
                  <View style={styles.attendanceSummary}><StatusCount label="Absent" count={`${filteredTeachers.filter((teacher) => teacher.status === 'Absent').length}`} tone="rose" /><StatusCount label="On leave" count={`${filteredTeachers.filter((teacher) => teacher.status === 'On leave').length}`} tone="amber" /><StatusCount label="Present" count={`${filteredTeachers.filter((teacher) => teacher.status === 'Present').length}`} tone="green" /></View>
                  <View style={styles.divider} />
                  {filteredTeachers.map((teacher) => <View key={teacher.name} style={styles.teacherRow}><View style={[styles.personAvatar, teacher.status === 'Absent' ? styles.avatarRose : teacher.status === 'On leave' ? styles.avatarAmber : styles.avatarGreen]}><Text style={styles.personInitial}>{teacher.name.split(' ').map((v) => v[0]).join('')}</Text></View><View style={styles.teacherIdentity}><Text style={styles.teacherName}>{teacher.name}</Text><Text style={styles.teacherMeta}>{teacher.subjects}</Text></View><View style={styles.teacherRight}><StatusPill status={teacher.status} /><Text style={styles.diaryMeta}>{teacher.diary}</Text></View></View>)}
                </View>
                <View style={styles.panel}>
                  <View style={styles.panelHeader}><View><Text style={styles.panelTitle}>Diary status</Text><Text style={styles.panelSub}>Submitted lessons and outstanding updates by grade</Text></View><Pressable accessibilityRole="button" onPress={() => openSection('Diary')} style={styles.panelFooter}><Text style={styles.panelFooterText}>Review diary submissions</Text><ArrowRight size={15} color={colors.primaryDark} /></Pressable></View>
                  {STANDARDS.slice(1).filter((grade) => scopedActivity.some((row) => row.standard === grade)).map((grade) => {
                    const gradeRows = scopedActivity.filter((row) => row.standard === grade);
                    const submitted = gradeRows.reduce((sum, row) => sum + row.diariesSubmitted, 0);
                    const total = gradeRows.reduce((sum, row) => sum + row.diariesTotal, 0);
                    const percent = total ? Math.round(submitted / total * 100) : 0;
                    return <View key={grade} style={styles.diaryGradeRow}><View style={styles.diaryGradeIdentity}><Text style={styles.teacherName}>{grade}</Text><Text style={styles.teacherMeta}>{gradeRows.length} batch{gradeRows.length === 1 ? '' : 'es'}</Text></View><View style={styles.diaryGradeProgress}><View style={styles.barTrack}><View style={[styles.barFill, { width: `${percent}%` }]} /></View></View><Text style={styles.diaryGradeCount}>{submitted}<Text style={styles.diaryGradeTotal}> / {total}</Text></Text><Text style={styles.diaryGradeCaption}>{total - submitted ? `${total - submitted} due` : 'Complete'}</Text></View>;
                  })}
                </View>
              </View>
            </>
          ) : (
            <FadeReveal reducedMotion={reduceMotion} key={`workspace-${section}`}><AdminWorkspace decisions={decisions} setDecisions={setDecisions} expandedFacultySections={expandedFacultySections} setExpandedFacultySections={setExpandedFacultySections} students={students} setStudents={setStudents} teachers={filteredTeachers} setFacultyMembers={setFacultyMembers} onNudgeScroll={nudgeContentScroll} onOpenSection={(next) => openSection(next)} reduceMotion={reduceMotion} section={section} standard={standard} batch={batch} search={search} onSearch={setSearch} syllabusGrade={syllabusGrade} onSelectSyllabusGrade={(grade) => { setSyllabusGrade(grade); setStandard(grade ?? 'All standards'); setBatch('All batches'); }} onOpenOverview={() => openSection('Overview')} /></FadeReveal>
          )}
        </ScrollView>
      </View>
      <Modal visible={scopeMenuOpen !== null} transparent animationType="fade" onRequestClose={() => setScopeMenuOpen(null)}>
        <View style={styles.scopeModalRoot}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close class filter" onPress={() => setScopeMenuOpen(null)} style={StyleSheet.absoluteFill} />
          <View accessibilityRole="dialog" accessibilityLabel={scopeMenuOpen === 'standard' ? 'Choose a standard' : 'Choose a batch'} style={styles.scopeModal}>
            <View style={styles.scopeModalHeader}><View><Text style={styles.scopeModalTitle}>{scopeMenuOpen === 'standard' ? 'Choose a standard' : 'Choose a batch'}</Text><Text style={styles.scopeModalSubtitle}>Filter the workspace without leaving this page.</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Close class filter" onPress={() => setScopeMenuOpen(null)} style={styles.scopeModalClose}><X size={18} color={colors.ink} /></Pressable></View>
            {(scopeMenuOpen === 'standard' ? STANDARDS : batchOptions).map((item) => {
              const selected = scopeMenuOpen === 'standard' ? standard === item : batch === item;
              return <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => {
                if (scopeMenuOpen === 'standard') { setStandard(item); setBatch('All batches'); setSyllabusGrade(item === 'All standards' ? null : item); }
                else setBatch(item);
                setScopeMenuOpen(null);
              }} style={[styles.scopeModalOption, selected ? styles.scopeModalOptionSelected : null]}><Text style={[styles.scopeOptionText, selected ? styles.scopeOptionTextSelected : null]}>{item === 'All standards' ? 'All classes' : item}</Text>{selected ? <Check size={16} color={colors.primaryDark} /> : null}</Pressable>;
            })}
          </View>
        </View>
      </Modal>
      {!wide ? <View style={styles.mobileNav}>{NAV_ITEMS.slice(0, 5).map(({ label, icon: Icon }) => <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: section === label }} onPress={() => openSection(label)} style={[styles.mobileNavItem, section === label ? styles.mobileNavSelected : null]}><Icon size={18} color={section === label ? '#FFFFFF' : '#BFD0DB'} /><Text style={[styles.mobileNavText, section === label ? styles.mobileNavTextSelected : null]}>{label}</Text></Pressable>)}</View> : null}
    </View>
  );
}

function AdminWorkspace({ section, standard, batch, search, onSearch, teachers, setFacultyMembers, syllabusGrade, onSelectSyllabusGrade, onOpenOverview, onNudgeScroll, onOpenSection, reduceMotion, decisions, setDecisions, expandedFacultySections, setExpandedFacultySections, students, setStudents }: { section: AdminSection; standard: string; batch: string; search: string; onSearch: (value: string) => void; teachers: SampleTeacher[]; setFacultyMembers: React.Dispatch<React.SetStateAction<SampleTeacher[]>>; syllabusGrade: string | null; onSelectSyllabusGrade: (grade: string | null) => void; onOpenOverview: () => void; onNudgeScroll: (distance: number) => void; onOpenSection: (section: AdminSection) => void; reduceMotion: boolean; decisions: Record<string, string>; setDecisions: React.Dispatch<React.SetStateAction<Record<string, string>>>; expandedFacultySections: Set<string>; setExpandedFacultySections: React.Dispatch<React.SetStateAction<Set<string>>>; students: SampleStudent[]; setStudents: React.Dispatch<React.SetStateAction<SampleStudent[]>> }) {
  const [notice, setNotice] = useState('');
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [askingFor, setAskingFor] = useState<string | null>(null);
  const [question, setQuestion] = useState('');
  const [selectedFacultyTeacher, setSelectedFacultyTeacher] = useState<string | null>(null);
  const [facultyFormOpen, setFacultyFormOpen] = useState(false);
  const [newFacultyName, setNewFacultyName] = useState('');
  const [newFacultySubject, setNewFacultySubject] = useState('');
  const [newFacultyGrade, setNewFacultyGrade] = useState(standard === 'All standards' ? 'Grade 10' : standard);
  const [newFacultyBatch, setNewFacultyBatch] = useState(batch === 'All batches' ? 'Batch A' : batch);
  const [facultyView, setFacultyView] = useState<'Faculty overview' | 'Attendance' | 'Class diary'>('Faculty overview');
  const [facultyAttendanceRange, setFacultyAttendanceRange] = useState<'This week' | 'This month'>('This month');
  const [facultyAttendanceSort, setFacultyAttendanceSort] = useState<'Most absent' | 'Most present'>('Most absent');
  const [diaryTeacher, setDiaryTeacher] = useState<string | null>(null);
  const [timetableEditorOpen, setTimetableEditorOpen] = useState(false);
  const [timetableRowsAdded, setTimetableRowsAdded] = useState<Record<string, [string, string, string][]>>({});
  const [newScheduleClass, setNewScheduleClass] = useState('');
  const [newScheduleTopic, setNewScheduleTopic] = useState('');
  const [newScheduleTime, setNewScheduleTime] = useState('1:00 – 2:00 pm');
  const [announcements, setAnnouncements] = useState<string[]>(['Saturday schedule starts at 9:00 am', 'Bring the updated science workbook']);
  const [day, setDay] = useState('Mon');
  const scopeMetrics = summarizeActivity(SAMPLE_BATCH_ACTIVITY.filter((row) => matchesScope(`${row.standard} · ${row.batch}`, standard, batch)));
  const setDecision = (title: string, action: string) => {
    setDecisions((current) => ({ ...current, [title]: action }));
    setNotice(`${action} for “${title}”.`);
  };
  const heading: Record<AdminSection, string> = { Overview: '', Faculty: 'Faculty overview', Students: 'Student directory', Diary: 'Diary submissions', Timetable: 'Weekly timetable', Requests: 'Request review', Fees: 'Fee follow-up', Syllabus: 'Syllabus coverage', Announcements: 'Centre announcements' };
  const scheduleByDay: Record<string, [string, string, string][]> = {
    Mon: [['9:00 – 10:00', 'Grade 10 · Batch B · Science', 'Gravitation'], ['10:15 – 11:15', 'Grade 9 · Batch A · Mathematics', 'Linear equations'], ['11:30 – 12:30', 'Grade 11 · Batch A · Physics', 'Waves']],
    Tue: [['9:00 – 10:00', 'Grade 10 · Batch A · Mathematics', 'Quadratic equations'], ['10:15 – 11:15', 'Grade 9 · Batch B · English', 'Reading and writing'], ['11:30 – 12:30', 'Grade 12 · Batch B · Physics', 'Electrostatics']],
    Wed: [['9:00 – 10:00', 'Grade 10 · Batch B · Mathematics', 'Quadratic equations'], ['10:15 – 11:15', 'Grade 9 · Batch A · English', 'Reading and writing'], ['11:30 – 12:30', 'Grade 12 · Batch A · Physics', 'Electrostatics']],
    Thu: [['9:00 – 10:00', 'Grade 10 · Batch A · Science', 'Electricity'], ['10:15 – 11:15', 'Grade 9 · Batch B · Mathematics', 'Linear equations'], ['11:30 – 12:30', 'Grade 11 · Batch B · Chemistry', 'Chemical bonding']],
    Fri: [['9:00 – 10:00', 'Grade 10 · Batch B · Science', 'Electricity'], ['10:15 – 11:15', 'Grade 9 · Batch A · Mathematics', 'Linear equations'], ['11:30 – 12:30', 'Grade 12 · Batch B · Mathematics', 'Revision']],
    Sat: [['9:00 – 10:30', 'Grade 10 · Batch B · Science', 'Doubt clearing'], ['10:45 – 11:45', 'Grade 12 · Batch A · Mathematics', 'Revision']],
  };
  const visibleSchedule = [...(scheduleByDay[day] ?? []), ...(timetableRowsAdded[day] ?? [])].filter(([, group]) => matchesScope(group, standard, batch));
  const visibleRequests = SAMPLE_REQUESTS.filter((request) => matchesScope(request.detail, standard, batch));
  const openRequestCount = visibleRequests.filter((request) => !['Approved', 'Declined', 'More info requested'].includes(decisions[request.title] ?? '')).length;

  if (section === 'Syllabus') return <SyllabusDetailWorkspace selectedGrade={standard === 'All standards' ? syllabusGrade : standard} selectedBatch={batch} onSelectGrade={onSelectSyllabusGrade} />;

  if (section === 'Diary') return <DiarySubmissionsWorkspace standard={standard} batch={batch} search={search} onSearch={onSearch} />;

  if (section === 'Faculty') {
    const presentCount = teachers.filter((teacher) => teacher.status === 'Present').length;
    const absentCount = teachers.filter((teacher) => teacher.status === 'Absent').length;
    const leaveCount = teachers.filter((teacher) => teacher.status === 'On leave').length;
    const missingDiaries = teachers.filter((teacher) => teacher.diary !== 'Submitted').length;
    const pendingLeaveRequests = SAMPLE_REQUESTS.filter((item) => item.title === 'Leave application' && matchesScope(item.detail, standard, batch) && `${item.title} ${item.detail}`.toLowerCase().includes(search.trim().toLowerCase()));
    const openRequests = pendingLeaveRequests.filter((item) => !['Approved', 'Declined', 'More info requested'].includes(decisions[item.title] ?? ''));
    const orderedTeachers = [...teachers].sort((a, b) => ['Absent', 'On leave', 'Present'].indexOf(a.status) - ['Absent', 'On leave', 'Present'].indexOf(b.status));
    const orderedDiaryTeachers = [...teachers].sort((a, b) => Number(a.diary === 'Submitted') - Number(b.diary === 'Submitted') || a.name.localeCompare(b.name));
    const monthlyAttendance = teachers.map((teacher) => ({ teacher, detail: SAMPLE_TEACHER_DETAILS[teacher.name] })).filter((row) => row.detail);
    monthlyAttendance.sort((a, b) => facultyAttendanceSort === 'Most absent' ? b.detail!.daysAbsent - a.detail!.daysAbsent : b.detail!.daysPresent - a.detail!.daysPresent);
    return <View style={styles.workspaceStack}>
      <View style={styles.facultyHero}><View style={styles.facultyHeroTop}><View style={styles.facultyHeroMark}><UsersRound size={20} color="#FFFFFF" /></View><View style={styles.facultyHeroCopy}><Text style={styles.facultyHeroTitle}>Faculty overview</Text><Text style={styles.facultyHeroSubtitle}>{standard} · {batch} · attendance, diaries and requests</Text></View></View><View style={styles.facultyHeroStats}><Pressable accessibilityRole="button" onPress={() => setFacultyView('Attendance')} style={styles.facultyHeroStat}><Text style={styles.facultyHeroValue}>{presentCount}/{teachers.length}</Text><Text style={styles.facultyHeroLabel}>Present today</Text></Pressable><Pressable accessibilityRole="button" onPress={() => setFacultyView('Class diary')} style={styles.facultyHeroStat}><Text style={styles.facultyHeroValue}>{teachers.length-missingDiaries}/{teachers.length}</Text><Text style={styles.facultyHeroLabel}>Diaries submitted</Text></Pressable><Pressable accessibilityRole="button" onPress={() => setFacultyView('Faculty overview')} style={styles.facultyHeroStatLast}><Text style={styles.facultyHeroValue}>{openRequests.length}</Text><Text style={styles.facultyHeroLabel}>Requests to review</Text></Pressable></View></View>
      <SearchField value={search} onChange={onSearch} placeholder="Search faculty, subject or class" />
      <View accessibilityRole="tablist" style={styles.facultyWorkspaceTabs}>{(['Faculty overview','Attendance','Class diary'] as const).map((item) => <Pressable key={item} accessibilityRole="tab" accessibilityState={{selected: facultyView===item}} onPress={() => setFacultyView(item)} style={[styles.facultyWorkspaceTab,facultyView===item ? styles.facultyWorkspaceTabActive : null]}><Text style={[styles.facultyWorkspaceTabText,facultyView===item ? styles.facultyWorkspaceTabTextActive : null]}>{item}</Text><Text style={[styles.facultyWorkspaceTabCount,facultyView===item ? styles.facultyWorkspaceTabTextActive : null]}>{item==='Faculty overview'?teachers.length:item==='Attendance'?teachers.length:item==='Class diary'?teachers.length-missingDiaries:openRequests.length}</Text></Pressable>)}</View>
      {facultyView==='Attendance' ? <View style={styles.panel}><View style={styles.panelHeader}><View><Text style={styles.panelTitle}>Attendance history</Text><Text style={styles.panelSub}>Compare faculty presence and sort by attendance.</Text></View><CalendarDays size={20} color="#214BD8" /></View><Text style={styles.studentFilterCaption}>PERIOD</Text><View style={styles.studentFilterTabs}>{(['This week','This month'] as const).map((item)=><Pressable key={item} accessibilityRole="button" accessibilityState={{selected:facultyAttendanceRange===item}} onPress={()=>setFacultyAttendanceRange(item)} style={[styles.studentFilter,facultyAttendanceRange===item?styles.studentFilterActive:null]}><Text style={[styles.studentFilterText,facultyAttendanceRange===item?styles.studentFilterTextActive:null]}>{item}</Text></Pressable>)}</View><Text style={styles.studentFilterCaption}>SORT</Text><View style={styles.studentFilterTabs}>{(['Most absent','Most present'] as const).map((item)=><Pressable key={item} accessibilityRole="button" accessibilityState={{selected:facultyAttendanceSort===item}} onPress={()=>setFacultyAttendanceSort(item)} style={[styles.studentFilter,facultyAttendanceSort===item?styles.studentFilterActive:null]}><Text style={[styles.studentFilterText,facultyAttendanceSort===item?styles.studentFilterTextActive:null]}>{item}</Text></Pressable>)}</View>{facultyAttendanceRange==='This month'?monthlyAttendance.map(({teacher,detail})=><View key={teacher.name} style={styles.facultyHistoryRow}><View style={[styles.personAvatar,teacher.status==='Absent'?styles.avatarRose:teacher.status==='On leave'?styles.avatarAmber:styles.avatarGreen]}><Text style={styles.personInitial}>{teacher.name.split(' ').map((part)=>part[0]).join('')}</Text></View><View style={styles.teacherIdentity}><Text style={styles.teacherName}>{teacher.name}</Text><Text style={styles.teacherMeta}>{teacher.subjects}</Text></View><View style={styles.facultyHistoryNumbers}><Text style={styles.facultyHistoryPresent}>{detail!.daysPresent} present</Text><Text style={styles.facultyHistoryAbsent}>{detail!.daysAbsent} absent</Text></View></View>):<View style={styles.facultyEmptyHistory}><Text style={styles.teacherName}>Weekly history is not available</Text><Text style={styles.teacherMeta}>Weekly attendance data is not connected. No weekly figures are estimated.</Text></View>}</View>:null}
      {facultyView==='Class diary'?<View style={styles.panel}><View style={styles.panelHeader}><View><Text style={styles.panelTitle}>Class diary submissions</Text><Text style={styles.panelSub}>Select a teacher to open their diary in the family view.</Text></View><BookOpenCheck size={20} color="#214BD8" /></View>{orderedDiaryTeachers.filter((teacher)=>`${teacher.name} ${teacher.subjects}`.toLowerCase().includes(search.trim().toLowerCase())).map((teacher)=><Pressable key={teacher.name} accessibilityRole="button" accessibilityLabel={`${teacher.name} diary status`} onPress={()=>teacher.diary==='Submitted'?setDiaryTeacher(teacher.name):setNotice(`${teacher.name} has no diary entry for this date.`)} style={({pressed})=>[styles.facultyDiaryRow,pressed?styles.studentRecordPressed:null]}><View style={[styles.personAvatar,teacher.diary==='Submitted'?styles.avatarGreen:styles.avatarRose]}><Text style={styles.personInitial}>{teacher.name.split(' ').map((part)=>part[0]).join('')}</Text></View><View style={styles.teacherIdentity}><Text style={styles.teacherName}>{teacher.name}</Text><Text style={styles.teacherMeta}>{teacher.subjects}</Text></View><Text style={[styles.diaryState,teacher.diary==='Submitted'?styles.textGreen:styles.textRose]}>{teacher.diary==='Submitted'?'Submitted · view':'Not submitted'}</Text><ChevronRight size={17} color="#52627A" /></Pressable>)}<Pressable accessibilityRole="button" onPress={()=>onOpenSection('Diary')} style={styles.facultyFooterAction}><Text style={styles.panelFooterText}>All diary submissions</Text><ArrowRight size={15} color="#091426" /></Pressable>{notice?<Notice text={notice}/>:null}</View>:null}
      {facultyView==='Faculty overview' ? (<>
       <View style={styles.panel}>
         <View style={styles.facultyDirectoryHeading}><View style={styles.facultyDirectoryHeadingCopy}><Text style={styles.panelTitle}>Faculty directory</Text><Text style={styles.panelSub}>{standard} · {batch} · batch faculty</Text></View><Pressable accessibilityRole="button" onPress={() => setFacultyFormOpen((open) => !open)} style={styles.addFacultyButton}><Text style={styles.addFacultyButtonText}>{facultyFormOpen ? 'Close' : '+ Add faculty member'}</Text></Pressable></View>
         {openRequests.length > 0 ? <View style={styles.facultyRequestQueue}><View style={styles.facultyRequestQueueHeader}><Text style={styles.facultySectionTitle}>Requests awaiting review</Text><Text style={styles.detailScope}>{openRequests.length} pending</Text></View>{openRequests.map((request) => <Pressable key={request.title} accessibilityRole="button" onPress={() => onOpenSection('Requests')} style={styles.facultyRequestQueueRow}><View style={styles.facultyRequestQueueCopy}><Text style={styles.teacherName}>{request.title}</Text><Text style={styles.teacherMeta}>{request.detail} · {request.age}</Text></View><Text style={styles.queueStatus}>Pending</Text><ChevronRight size={16} color="#52627A" /></Pressable>)}</View> : null}
         {facultyFormOpen ? <View style={styles.enrollmentForm}><Text style={styles.facultySectionTitle}>Add faculty member</Text><TextInput value={newFacultyName} onChangeText={setNewFacultyName} maxLength={80} placeholder="Full name" placeholderTextColor="#52627A" accessibilityLabel="Faculty member name" style={styles.fieldInput} /><TextInput value={newFacultySubject} onChangeText={setNewFacultySubject} maxLength={80} placeholder="Subject taught" placeholderTextColor="#52627A" accessibilityLabel="Subject taught" style={styles.fieldInput} /><Text style={styles.fieldLabel}>STANDARD</Text><View style={styles.inlineActions}>{STANDARDS.slice(1).map((grade) => <Pressable key={grade} accessibilityRole="button" accessibilityState={{ selected: newFacultyGrade === grade }} onPress={() => setNewFacultyGrade(grade)} style={[styles.studentFilter, newFacultyGrade === grade ? styles.studentFilterActive : null]}><Text style={[styles.studentFilterText, newFacultyGrade === grade ? styles.studentFilterTextActive : null]}>{grade}</Text></Pressable>)}</View><Text style={styles.fieldLabel}>BATCH</Text><View style={styles.inlineActions}>{(BATCHES_BY_STANDARD[newFacultyGrade] ?? []).map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: newFacultyBatch === item }} onPress={() => setNewFacultyBatch(item)} style={[styles.studentFilter, newFacultyBatch === item ? styles.studentFilterActive : null]}><Text style={[styles.studentFilterText, newFacultyBatch === item ? styles.studentFilterTextActive : null]}>{item}</Text></Pressable>)}</View><Pressable accessibilityRole="button" disabled={!newFacultyName.trim() || !newFacultySubject.trim()} onPress={() => { const name = newFacultyName.trim(); setFacultyMembers((current) => [...current, { name, subjects: `${newFacultySubject.trim()} · ${newFacultyGrade} · ${newFacultyBatch}`, status: 'Present', diary: 'Not submitted' }]); setNewFacultyName(''); setNewFacultySubject(''); setFacultyFormOpen(false); setNotice(`${name} added to faculty.`); }} style={[styles.primaryAction, (!newFacultyName.trim() || !newFacultySubject.trim()) ? styles.disabledAction : null]}><Text style={styles.primaryActionText}>Save faculty member</Text><Check size={15} color="#FFFFFF" /></Pressable></View> : null}
        <View style={styles.facultyDirectory}>
          {teachers.map((teacher) => {
            const details = SAMPLE_TEACHER_DETAILS[teacher.name];
            const leaveRequest = SAMPLE_REQUESTS.find((request) => request.title === 'Leave application' && details?.subjects.some((subject) => request.detail.includes(subject.grade) && request.detail.includes(subject.batch)));
            const requestDecision = leaveRequest ? decisions[leaveRequest.title] : undefined;
            return <View key={teacher.name} style={styles.teacherProfile}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Open ${teacher.name} faculty profile`} onPress={() => setSelectedFacultyTeacher(teacher.name)} style={({ pressed }) => [styles.teacherProfileHeader, pressed ? styles.studentRecordPressed : null]}>
                <PersonPortrait name={teacher.name} size={52} />
                <View style={styles.teacherIdentity}><Text style={styles.teacherName}>{teacher.name}</Text><Text style={styles.teacherMeta}>{teacher.subjects}</Text><Text style={styles.teacherMeta}>{details?.subjects.length ?? 1} assigned subject{(details?.subjects.length ?? 1) === 1 ? '' : 's'}</Text></View>
                <View style={styles.teacherProfileState}><StatusPill status={teacher.status} /><ChevronRight size={16} color="#52627A" /></View>
              </Pressable>
              <View style={styles.teacherQuickFacts}><Text style={styles.teacherQuickFact}>{teacher.diary === 'Submitted' ? 'Diary logged today' : 'Diary missing today'}</Text><Text style={styles.teacherQuickFact}>{details?.remarks.length ?? 0} remarks</Text><Text style={[styles.teacherQuickFact, leaveRequest && !['Approved', 'Declined'].includes(requestDecision ?? '') ? styles.teacherQuickFactPending : null]}>{leaveRequest ? (requestDecision === 'Approved' || requestDecision === 'Declined' ? `Leave ${requestDecision.toLowerCase()}` : 'Leave request pending') : 'No open request'}</Text></View>
            </View>;
          })}
        </View>
        {notice ? <Notice text={notice} /> : null}
        <TeacherProfileModal teacherName={selectedFacultyTeacher} teachers={teachers} reducedMotion={reduceMotion} onClose={() => setSelectedFacultyTeacher(null)} onOpenSyllabus={() => onOpenSection('Syllabus')} onPrepareFollowup={(name) => setNotice(`Follow-up prepared for ${name}. No message was sent.`)} />
        <TeacherDiaryModal teacherName={diaryTeacher} onClose={() => setDiaryTeacher(null)} />
      </View>

      </>) : null}
      {notice ? <Notice text={notice} /> : null}
    </View>;
  }
  if (section === 'Students') return <StudentOperations standard={standard} batch={batch} search={search} onSearch={onSearch} students={students} setStudents={setStudents} reduceMotion={reduceMotion} onOpenSection={onOpenSection} scheduleByDay={scheduleByDay} day={day} setDay={setDay} />;

  if (section === 'Timetable') return <View style={styles.panel}>
    <View style={styles.panelHeader}><View><Text style={styles.panelTitle}>Weekly class schedule</Text><Text style={styles.panelSub}>Choose a day to see lessons in {standard} · {batch}. Select a lesson for its details.</Text></View><Pressable accessibilityRole="button" onPress={() => { setTimetableEditorOpen((open) => !open); setNewScheduleClass(standard === 'All standards' ? 'Grade 10 · Batch B · Mathematics' : `${standard} · ${batch === 'All batches' ? 'Batch A' : batch} · Mathematics`); setNewScheduleTopic(''); setNewScheduleTime('1:00 – 2:00 pm'); }} style={styles.smallAction}><Text style={styles.smallActionText}>{timetableEditorOpen ? 'Close editor' : 'Add class'}</Text></Pressable></View>
    {timetableEditorOpen ? <View style={styles.scheduleEditor}><Text style={styles.facultySectionTitle}>Add to {day}</Text><Text style={styles.fieldLabel}>CLASS · BATCH · SUBJECT</Text><TextInput value={newScheduleClass} onChangeText={setNewScheduleClass} placeholder="Grade 10 · Batch A · Mathematics" placeholderTextColor="#858E87" style={styles.fieldInput} accessibilityLabel="Class, batch and subject" /><Text style={styles.fieldLabel}>TIME</Text><TextInput value={newScheduleTime} onChangeText={setNewScheduleTime} placeholder="1:00 – 2:00 pm" placeholderTextColor="#858E87" style={styles.fieldInput} accessibilityLabel="Class time" /><Text style={styles.fieldLabel}>LESSON OR TOPIC</Text><TextInput value={newScheduleTopic} onChangeText={setNewScheduleTopic} placeholder="For example: Linear equations" placeholderTextColor="#858E87" style={styles.fieldInput} accessibilityLabel="Lesson or topic" /><View style={styles.inlineActions}><Pressable accessibilityRole="button" onPress={() => { if (!newScheduleClass.trim() || !newScheduleTopic.trim() || !newScheduleTime.trim()) { setNotice('Enter the class, time and lesson before adding the schedule item.'); return; } const currentDayRows = [...(scheduleByDay[day] ?? []), ...(timetableRowsAdded[day] ?? [])]; if (currentDayRows.some(([time]) => time.toLowerCase() === newScheduleTime.trim().toLowerCase())) { setNotice('A class is already scheduled at that time. Choose another time.'); return; } setTimetableRowsAdded((current) => ({ ...current, [day]: [...(current[day] ?? []), [newScheduleTime.trim(), newScheduleClass.trim(), newScheduleTopic.trim()]] })); setNotice(`Class added to ${day}.`); setTimetableEditorOpen(false); }} style={styles.primaryAction}><Text style={styles.primaryActionText}>Add to timetable</Text><Check size={15} color="#FFFFFF" /></Pressable><Pressable accessibilityRole="button" onPress={() => setTimetableEditorOpen(false)} style={styles.neutralAction}><Text style={styles.neutralActionText}>Cancel</Text></Pressable></View></View> : null}
    <View style={styles.dayPicker}>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: day === item }} onPress={() => setDay(item)} style={[styles.dayChip, day === item ? styles.dayChipSelected : null]}><Text style={[styles.dayChipText, day === item ? styles.dayChipTextSelected : null]}>{item}</Text></Pressable>)}</View>
    {visibleSchedule.map(([time, group, topic]) => <Pressable key={`${time}-${group}-${topic}`} accessibilityRole="button" accessibilityLabel={`${time}, ${group}, ${topic}. Show lesson details`} onPress={() => setNotice(`${topic} · ${group} · ${time}`)} style={({ pressed }) => [styles.scheduleRow, pressed ? styles.studentRecordPressed : null]}><View style={styles.scheduleTime}><Text style={styles.scheduleTimeText}>{time}</Text></View><View style={styles.scheduleMain}><Text style={styles.teacherName}>{group}</Text><Text style={styles.teacherMeta}>{topic}</Text></View><ChevronRight size={16} color="#52627A" /></Pressable>)}
    {visibleSchedule.length === 0 ? <Text style={styles.emptySearch}>No classes are listed for this day and scope.</Text> : null}
    {notice ? <Notice text={notice} /> : null}
  </View>;

  if (section === 'Requests') return <View style={styles.panel}>
    <View style={styles.panelHeader}><View><Text style={styles.panelTitle}>{heading[section]}</Text><Text style={styles.panelSub}>Decide, decline, or ask the requester for one clear next step · {standard} · {batch}</Text></View><View style={styles.countPill}><Text style={styles.countPillText}>{openRequestCount} awaiting review</Text></View></View>
    {visibleRequests.map((request) => {
      const decision = decisions[request.title];
      const settled = decision === 'Approved' || decision === 'Declined';
      const questionSent = decision === 'More info requested';
      return <View key={request.title} style={styles.workflowCard}>
        <View style={styles.panelHeader}><View style={styles.requestText}><Text style={styles.requestTitle}>{request.title}</Text><Text style={styles.requestMeta}>{request.detail} · received {request.age}</Text></View>{settled ? <DecisionBadge decision={decision} reducedMotion={reduceMotion} /> : questionSent ? <Text style={styles.questionSentBadge}>Question sent</Text> : <Text style={styles.queueStatus}>Awaiting your review</Text>}</View>
        <Text style={styles.requestMeta}>Check the dates and coverage before recording a decision.</Text>
        {questionSent ? <Notice text={question.trim() ? `Question sent: ${question}` : 'Question sent.'} /> : null}
        {!settled && !questionSent ? <View style={styles.requestActionArea}>
          {askingFor === request.title ? <><TextInput value={question} onChangeText={setQuestion} placeholder="What should the requester send or clarify?" placeholderTextColor="#52627A" style={styles.questionInput} accessibilityLabel="Question for requester" /><View style={styles.requestDecisionActions}><Pressable accessibilityRole="button" onPress={() => { setAskingFor(null); setQuestion(''); }} style={styles.neutralAction}><Text style={styles.neutralActionText}>Cancel</Text></Pressable><Pressable accessibilityRole="button" disabled={!question.trim()} onPress={() => { setDecision(request.title, 'More info requested'); setAskingFor(null); }} style={[styles.smallAction, !question.trim() ? styles.disabledAction : null]}><Text style={styles.smallActionText}>Send question</Text></Pressable></View></> : <View style={styles.requestDecisionActions}>
            <Pressable accessibilityRole="button" onPress={() => { setAskingFor(request.title); setQuestion(''); }} style={styles.requestAskButton}><Text style={styles.requestAskText}>Ask for something</Text></Pressable>
            <View style={styles.requestDecisionActions}><Pressable accessibilityRole="button" onPress={() => setDecision(request.title, 'Declined')} style={styles.rejectAction}><Text style={styles.rejectText}>Decline</Text></Pressable><Pressable accessibilityRole="button" onPress={() => setDecision(request.title, 'Approved')} style={styles.approveAction}><Text style={styles.approveText}>Approve</Text></Pressable></View>
          </View>}
        </View> : null}
      </View>;
    })}
    {visibleRequests.length === 0 ? <Text style={styles.emptySearch}>No requests match this standard and batch.</Text> : null}
    {notice ? <Notice text={notice} /> : null}
  </View>;
  if (section === 'Fees') return <FeeOperations standard={standard} batch={batch} search={search} onSearch={onSearch} decisions={decisions} setDecisions={setDecisions} />;
  if (section === 'Announcements') return <View style={styles.panel}>
    <View style={styles.panelHeader}><View><Text style={styles.panelTitle}>{heading[section]}</Text><Text style={styles.panelSub}>Compose a notice for a selected class</Text></View><View style={styles.countPill}><Text style={styles.countPillText}>{announcements.length} drafts/notices</Text></View></View>
    <Text style={styles.fieldLabel}>TITLE</Text><TextInput value={noticeTitle} onChangeText={setNoticeTitle} placeholder="For example: Saturday schedule" placeholderTextColor="#858E87" style={styles.fieldInput} accessibilityLabel="Announcement title" />
    <Text style={styles.fieldLabel}>MESSAGE</Text><TextInput value={noticeBody} onChangeText={setNoticeBody} placeholder="Write a clear message for families and students" placeholderTextColor="#858E87" multiline style={[styles.fieldInput, styles.messageInput]} accessibilityLabel="Announcement message" />
    <Pressable accessibilityRole="button" onPress={() => { if (!noticeTitle.trim() || !noticeBody.trim()) { setNotice('Add both a title and message before reviewing this announcement.'); return; } setAnnouncements((current) => [noticeTitle.trim(), ...current]); setNotice(`“${noticeTitle.trim()}” saved as a draft for ${standard} · ${batch}.`); setNoticeTitle(''); setNoticeBody(''); }} style={styles.primaryAction}><Text style={styles.primaryActionText}>Review announcement</Text><ArrowRight size={15} color="#FFFFFF" /></Pressable>
    <View style={styles.divider} /><Text style={styles.panelTitle}>Recent notices</Text>
    {announcements.map((item, index) => <View key={`${item}-${index}`} style={styles.noticeRow}><View style={styles.noticeBullet} /><View style={styles.requestText}><Text style={styles.teacherName}>{item}</Text><Text style={styles.teacherMeta}>{index < 2 ? 'Notice ready · not sent' : `Draft · ${standard} · ${batch}`}</Text></View><ChevronRight size={16} color="#52627A" /></View>)}
    {notice ? <Notice text={notice} /> : null}
  </View>;

  return <SectionPlaceholder section={section} onOpenOverview={onOpenOverview} />;
}

const SAMPLE_DIARY_SUBMISSIONS = [
  { id: 'g10b-math', grade: 'Grade 10', batch: 'Batch B', subject: 'Mathematics', teacher: 'Mira Shah', status: 'Awaiting submission' as const, time: 'Due today', lesson: '', homework: '' },
  { id: 'g12b-chem', grade: 'Grade 12', batch: 'Batch B', subject: 'Chemistry', teacher: 'Nikhil Sen', status: 'Awaiting submission' as const, time: 'Due today', lesson: '', homework: '' },
  { id: 'g9a-eng', grade: 'Grade 9', batch: 'Batch A', subject: 'English', teacher: 'Anaya Rao', status: 'Published' as const, time: '9:12 am', lesson: 'We identified the main idea and supporting details in the passage.', homework: 'Write a short summary in your own words.' },
  { id: 'g9a-math', grade: 'Grade 9', batch: 'Batch A', subject: 'Mathematics', teacher: 'Rohan Das', status: 'Published' as const, time: '10:05 am', lesson: 'We practised solving linear equations and checked answers by substitution.', homework: 'Complete questions 5–8 from today’s practice sheet.' },
  { id: 'g10b-sci', grade: 'Grade 10', batch: 'Batch B', subject: 'Science', teacher: 'Dev Patel', status: 'Published' as const, time: '11:20 am', lesson: 'We explored gravitational force and compared mass with weight.', homework: 'Read the next section and answer questions 1–3.' },
  { id: 'g11a-phy', grade: 'Grade 11', batch: 'Batch A', subject: 'Physics', teacher: 'Sana Iyer', status: 'Published' as const, time: '12:03 pm', lesson: 'We reviewed wave properties and interpreted simple wave diagrams.', homework: 'Solve the two review problems from the class notes.' },
];

function DiarySubmissionsWorkspace({ standard, batch, search, onSearch }: { standard: string; batch: string; search: string; onSearch: (value: string) => void }) {
  const [statusFilter, setStatusFilter] = useState<'All' | 'Awaiting submission' | 'Published'>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const rows = SAMPLE_DIARY_SUBMISSIONS.filter((row) => matchesScope(`${row.grade} · ${row.batch}`, standard, batch) && (statusFilter === 'All' || row.status === statusFilter) && `${row.grade} ${row.batch} ${row.subject} ${row.teacher}`.toLowerCase().includes(search.trim().toLowerCase()));
  const awaiting = SAMPLE_DIARY_SUBMISSIONS.filter((row) => matchesScope(`${row.grade} · ${row.batch}`, standard, batch) && row.status === 'Awaiting submission').length;
  const published = SAMPLE_DIARY_SUBMISSIONS.filter((row) => matchesScope(`${row.grade} · ${row.batch}`, standard, batch) && row.status === 'Published').length;
  const selected = SAMPLE_DIARY_SUBMISSIONS.find((row) => row.id === selectedId && rows.some((item) => item.id === row.id));
  const groups: ('Awaiting submission' | 'Published')[] = statusFilter === 'All' ? ['Awaiting submission', 'Published'] : [statusFilter];
  return <View style={styles.workspaceStack}>
    <View style={styles.diaryOverviewHero}><View style={styles.diaryOverviewCopy}><Text style={styles.diaryOverviewTitle}>Class diary check</Text><Text style={styles.diaryOverviewSub}>Today · {standard} · {batch}. Review missing updates first, then open a published entry in the student and family layout.</Text></View><View style={styles.diaryOverviewStats}><View style={styles.diaryOverviewStat}><Text style={styles.diaryOverviewNumber}>{awaiting}</Text><Text style={styles.diaryOverviewStatLabel}>Awaiting</Text></View><View style={styles.diaryStatDivider} /><View style={styles.diaryOverviewStat}><Text style={styles.diaryOverviewNumber}>{published}</Text><Text style={styles.diaryOverviewStatLabel}>Published</Text></View></View></View>
    <View style={styles.panel}><View style={styles.panelHeader}><View><Text style={styles.panelTitle}>Daily submissions</Text><Text style={styles.panelSub}>One row per class and subject · {rows.length} shown</Text></View><Text style={styles.diaryScopeTag}>TODAY</Text></View>
      <View style={styles.diaryToolbar}><View style={styles.studentFilterTabs}>{(['All', 'Awaiting submission', 'Published'] as const).map((item) => <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: statusFilter === item }} onPress={() => { setStatusFilter(item); setSelectedId(null); }} style={[styles.studentFilter, statusFilter === item ? styles.studentFilterActive : null]}><Text style={[styles.studentFilterText, statusFilter === item ? styles.studentFilterTextActive : null]}>{item === 'All' ? 'All classes' : item}</Text></Pressable>)}</View><SearchField value={search} onChange={onSearch} placeholder="Search teacher, class or subject" /></View>
      {groups.map((group) => {
        const groupRows = rows.filter((row) => row.status === group);
        if (!groupRows.length) return null;
        return <View key={group} style={styles.diaryListGroup}><View style={styles.diaryListGroupHeading}><Text style={styles.diaryListGroupTitle}>{group === 'Awaiting submission' ? 'Needs attention' : 'Published today'}</Text><Text style={styles.diaryListGroupCount}>{groupRows.length}</Text></View>
          {groupRows.map((row) => { const selectedRow = selectedId === row.id; const isPublished = row.status === 'Published'; return <Pressable key={row.id} accessibilityRole="button" accessibilityState={{ selected: selectedRow }} onPress={() => setSelectedId(selectedRow ? null : row.id)} style={({ pressed }) => [styles.diarySubmissionRow, selectedRow ? styles.diarySubmissionSelected : null, pressed ? styles.studentRecordPressed : null]}>
            <View style={[styles.diarySubmissionMarker, isPublished ? styles.diaryMarkerPublished : styles.diaryMarkerPending]} />
            <View style={styles.diarySubmissionIdentity}><Text style={styles.diarySubmissionSubject}>{row.subject}</Text><Text style={styles.diarySubmissionMeta}>{row.grade} · {row.batch} · {row.teacher}</Text></View>
            <View style={styles.diarySubmissionState}><Text style={[styles.diarySubmissionStatus, isPublished ? styles.textGreen : styles.textRose]}>{isPublished ? 'Published' : 'Awaiting'}</Text><Text style={styles.diarySubmissionTime}>{row.time}</Text></View><ChevronRight size={16} color="#71817B" />
          </Pressable>; })}
        </View>;
      })}
      {rows.length === 0 ? <Text style={styles.emptySearch}>No diary entries match this search and class scope.</Text> : null}
    </View>
    {selected ? <View style={styles.panel}><View style={styles.panelHeader}><View><Text style={styles.panelTitle}>Published family diary</Text><Text style={styles.panelSub}>{selected.subject} · {selected.grade} · {selected.batch} · Published today</Text></View><Text style={styles.diaryPublishedBadge}>PUBLISHED</Text></View><View style={styles.parentDiaryEntry}><View style={styles.parentDiaryHeader}><View><Text style={styles.diaryClassLabel}>{selected.subject.toUpperCase()} · {selected.grade.toUpperCase()} · {selected.batch.toUpperCase()}</Text><Text style={styles.teacherMeta}>Today · {selected.time}</Text></View><Text style={styles.diaryPublishedBadge}>PUBLISHED</Text></View><Text style={styles.diarySectionLabel}>IN CLASS</Text><Text style={styles.diaryBody}>{selected.lesson}</Text><View style={styles.diaryHomework}><Text style={styles.diarySectionLabel}>HOMEWORK</Text><Text style={styles.diaryBody}>{selected.homework}</Text></View></View></View> : <View style={styles.diaryHint}><BookOpenCheck size={17} color="#214BD8" /><Text style={styles.diaryHintText}>Select a published class to see the family diary.</Text></View>}
    
  </View>;
}

type SampleSchedule = Record<string, [string, string, string][]>;

function StudentOperations({ standard, batch, search, onSearch, students, setStudents, reduceMotion, onOpenSection, scheduleByDay, day, setDay }: { standard: string; batch: string; search: string; onSearch: (value: string) => void; students: SampleStudent[]; setStudents: React.Dispatch<React.SetStateAction<SampleStudent[]>>; reduceMotion: boolean; onOpenSection: (section: AdminSection) => void; scheduleByDay: SampleSchedule; day: string; setDay: (value: string) => void }) {
  const [view, setView] = useState<'Overview' | 'Student directory' | 'Reports' | 'Remarks' | 'Timetable'>('Overview');
  const [selectedRoll, setSelectedRoll] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'All' | StudentStatus>('All');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGrade, setNewGrade] = useState(standard === 'All standards' ? 'Grade 10' : standard);
  const [newBatch, setNewBatch] = useState(batch === 'All batches' ? 'Batch A' : batch);
  const [reportRange, setReportRange] = useState('This month');
  const [notice, setNotice] = useState('');
  const scopedStudents = students.filter(([, meta]) => matchesScope(meta, standard, batch));
  const visibleStudents = scopedStudents.filter(([name, meta, status, roll]) => (statusFilter === 'All' || status === statusFilter) && `${name} ${meta} ${roll}`.toLowerCase().includes(search.trim().toLowerCase()));
  const scopedActivity = SAMPLE_BATCH_ACTIVITY.filter((row) => matchesScope(`${row.standard} · ${row.batch}`, standard, batch));
  const enrolled = scopedActivity.reduce((sum, row) => sum + row.learnersTotal, 0);
  const present = scopedActivity.reduce((sum, row) => sum + row.learnersPresent, 0);
  const leaveCount = scopedActivity.reduce((sum, row) => sum + row.learnersOnLeave, 0);
  const absent = Math.max(enrolled - present - leaveCount, 0);
  const presentPercent = enrolled ? Math.round(present / enrolled * 1000) / 10 : 0;
  const learnersWithStreak = scopedStudents.filter(([, , , roll]) => (SAMPLE_STUDENT_DETAILS[roll]?.streak ?? 0) >= 2 && SAMPLE_STUDENT_DETAILS[roll]?.leave === 'No leave request');
  const onLeave = scopedStudents.filter(([, , , roll]) => SAMPLE_STUDENT_DETAILS[roll]?.leave !== 'No leave request');
  const duplicate = students.some(([name, classLabel]) => name.toLowerCase() === newName.trim().toLowerCase() && classLabel === `${newGrade} · ${newBatch}`);
  const reportRows = scopedStudents.flatMap(([name, meta, , roll]) => {
    const details = SAMPLE_STUDENT_DETAILS[roll];
    if (!details) return [];
    return [
      ...details.marks.map(([subject, score, max], index) => ({ name, meta, roll, subject, score, max, date: index === 0 ? '2026-12-09' : '2026-12-05' })),
    ];
  }).filter((row) => `${row.name} ${row.meta} ${row.subject}`.toLowerCase().includes(search.trim().toLowerCase()));
  const remarkRows = scopedStudents.flatMap(([name, meta, , roll]) => {
    const details = SAMPLE_STUDENT_DETAILS[roll];
    return details ? details.remarks.map((detail, index) => ({ name, meta, roll, detail, date: index === 0 ? '2026-12-10' : '2026-12-08' })) : [];
  }).filter((row) => `${row.name} ${row.meta} ${row.detail}`.toLowerCase().includes(search.trim().toLowerCase()));
  const visibleSchedule = (scheduleByDay[day] ?? []).filter(([, group]) => matchesScope(group, standard, batch));
  const reportRangeStart = reportRange === 'This week' ? Date.UTC(2026, 11, 7) : reportRange === 'This month' ? Date.UTC(2026, 11, 1) : Date.UTC(2026, 0, 1);
  const visibleReportRows = reportRows.filter((row) => Date.parse(row.date) >= reportRangeStart).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const visibleRemarkRows = remarkRows.filter((row) => Date.parse(row.date) >= reportRangeStart).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  useEffect(() => {
    if (!visibleStudents.some(([, , , roll]) => roll === selectedRoll)) setSelectedRoll(visibleStudents[0]?.[3] ?? null);
  }, [search, standard, batch, statusFilter, students, visibleStudents.length, selectedRoll]);
  const selectStudent = (roll: string) => { setSelectedRoll(roll); setView('Student directory'); };

  return <View style={styles.workspaceStack}>
    <View accessibilityRole="tablist" style={styles.studentWorkspaceTabs}>{(['Overview', 'Student directory', 'Reports', 'Remarks', 'Timetable'] as const).map((item) => <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: view === item }} onPress={() => setView(item)} style={[styles.studentWorkspaceTab, view === item ? styles.studentWorkspaceTabActive : null]}><Text style={[styles.studentWorkspaceTabText, view === item ? styles.studentWorkspaceTabTextActive : null]}>{item}</Text></Pressable>)}</View>
    {view === 'Overview' ? <>
      <View style={styles.studentOperationsIntro}><View style={styles.studentOperationsIntroCopy}><Text style={styles.panelTitle}>Students attendance</Text><Text style={styles.panelSub}>{standard} · {batch} · attendance across the selected classes</Text></View><Pressable accessibilityRole="button" onPress={() => setView('Student directory')} style={styles.studentAddAction}><Text style={styles.studentAddActionText}>Find a student</Text><Search size={15} color="#FFFFFF" /></Pressable></View>
      <View style={styles.studentOverviewGrid}>
        <View style={[styles.studentOverviewCard, styles.studentOverviewLead]}><Text style={styles.studentOverviewCaption}>PRESENT TODAY</Text><Text style={styles.studentOverviewMain}>{presentPercent}%</Text><Text style={styles.studentOverviewMeta}>{present} of {enrolled} enrolled across this scope</Text></View>
        <View style={styles.studentOverviewCard}><Text style={styles.studentOverviewCaption}>PRESENT</Text><Text style={[styles.studentOverviewNumber, styles.textGreen]}>{present}</Text><Text style={styles.studentOverviewMeta}>Marked present today</Text></View>
        <View style={styles.studentOverviewCard}><Text style={styles.studentOverviewCaption}>ABSENT</Text><Text style={[styles.studentOverviewNumber, styles.textRose]}>{absent}</Text><Text style={styles.studentOverviewMeta}>Excused leave is excluded</Text></View>
        <View style={styles.studentOverviewCard}><Text style={styles.studentOverviewCaption}>ON LEAVE</Text><Text style={[styles.studentOverviewNumber, styles.textAmber]}>{leaveCount}</Text><Text style={styles.studentOverviewMeta}>Tracked separately</Text></View>
      </View>
      <View style={styles.studentRosterPanel}>
        <View style={styles.panelHeader}><View><Text style={styles.panelTitle}>Attendance follow-up</Text><Text style={styles.panelSub}>Repeated absences to review; approved leave is listed separately.</Text></View><Text style={styles.detailScope}>{learnersWithStreak.length} streaks</Text></View>
        {learnersWithStreak.map(([name, meta, , roll]) => { const details = SAMPLE_STUDENT_DETAILS[roll]; return <View key={`absence-${roll}`} style={styles.studentFollowupRow}><View style={styles.teacherIdentity}><Text style={styles.teacherName}>{name}</Text><Text style={styles.teacherMeta}>{meta} · absent {details.streak === 2 ? '2 days in a row' : `${details.streak} days this week`}</Text><Text style={styles.teacherMeta}>Guardian message: {details.sms}</Text></View><View style={styles.studentFollowupActions}>{details.sms === 'Not sent' ? <Pressable accessibilityRole="button" onPress={() => setNotice(`Absence alert prepared for ${name}. No SMS was sent.`)} style={styles.smallAction}><Text style={styles.smallActionText}>Prepare SMS</Text></Pressable> : <Text style={[styles.diaryState, details.sms.includes('seen') ? styles.textGreen : styles.textAmber]}>{details.sms}</Text>}<Pressable accessibilityRole="button" onPress={() => selectStudent(roll)} style={styles.inlineLink}><Text style={styles.panelFooterText}>Open record</Text><ArrowRight size={13} color="#091426" /></Pressable></View></View>; })}
        {learnersWithStreak.length === 0 ? <Text style={styles.emptySearch}>No repeated absences in this class scope.</Text> : null}
        {onLeave.length > 0 ? <View style={styles.studentLeaveFooter}><Text style={styles.facultySectionTitle}>Leave and excused absence</Text>{onLeave.map(([name, meta, , roll]) => <View key={`leave-${roll}`} style={styles.facultyPreviewRow}><View style={styles.teacherIdentity}><Text style={styles.teacherName}>{name}</Text><Text style={styles.teacherMeta}>{meta} · {SAMPLE_STUDENT_DETAILS[roll]?.leave}</Text></View><Text style={styles.questionSentBadge}>Review separately</Text></View>)}</View> : null}
      </View>
      <View style={styles.studentOverviewColumns}>
        <View style={styles.studentRosterPanel}><View style={styles.panelHeader}><View><Text style={styles.panelTitle}>Strongest current results</Text><Text style={styles.panelSub}>From current assessment results.</Text></View><TrendingUp size={17} color="#214BD8" /></View>{[...scopedStudents].map((student) => ({ student, average: (SAMPLE_STUDENT_DETAILS[student[3]]?.marks.reduce((sum, [, score]) => sum + score, 0) ?? 0) / (SAMPLE_STUDENT_DETAILS[student[3]]?.marks.length || 1) })).sort((a, b) => b.average - a.average).slice(0, 2).map(({ student, average }) => <Pressable key={`top-${student[3]}`} accessibilityRole="button" onPress={() => selectStudent(student[3])} style={styles.studentHighlightRow}><View style={styles.teacherIdentity}><Text style={styles.teacherName}>{student[0]}</Text><Text style={styles.teacherMeta}>{student[1]}</Text></View><Text style={styles.gradeCoveragePercent}>{Math.round(average)}% average</Text></Pressable>)}</View>
        <View style={styles.studentRosterPanel}><View style={styles.panelHeader}><View><Text style={styles.panelTitle}>Needs academic support</Text><Text style={styles.panelSub}>Lowest average this term.</Text></View><MessageCircle size={17} color="#946118" /></View>{[...scopedStudents].map((student) => ({ student, average: (SAMPLE_STUDENT_DETAILS[student[3]]?.marks.reduce((sum, [, score]) => sum + score, 0) ?? 0) / (SAMPLE_STUDENT_DETAILS[student[3]]?.marks.length || 1) })).sort((a, b) => a.average - b.average).slice(0, 2).map(({ student, average }) => <Pressable key={`support-${student[3]}`} accessibilityRole="button" onPress={() => selectStudent(student[3])} style={styles.studentHighlightRow}><View style={styles.teacherIdentity}><Text style={styles.teacherName}>{student[0]}</Text><Text style={styles.teacherMeta}>{student[1]}</Text></View><Text style={styles.textAmber}>{Math.round(average)}% average</Text></Pressable>)}</View>
      </View>
    </> : null}
    {view === 'Student directory' ? (
      <StudentDirectoryWorkspace
        standard={standard}
        batch={batch}
        search={search}
        onSearch={onSearch}
        students={visibleStudents}
        allStudents={students}
        setStudents={setStudents}
        selectedRoll={selectedRoll}
        onSelectStudent={setSelectedRoll}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        showAddForm={showAddForm}
        setShowAddForm={setShowAddForm}
        newName={newName}
        setNewName={setNewName}
        newGrade={newGrade}
        setNewGrade={setNewGrade}
        newBatch={newBatch}
        setNewBatch={setNewBatch}
        duplicate={duplicate}
        onOpenSection={onOpenSection}
        onNotice={setNotice}
      />
    ) : null}
    {view === 'Reports' ? <StudentReportsWorkspace rows={visibleReportRows} range={reportRange} setRange={setReportRange} search={search} onSearch={onSearch} reduceMotion={reduceMotion} onSelectStudent={selectStudent} standard={standard} batch={batch} /> : null}
    {view === 'Remarks' ? <StudentRemarksWorkspace rows={visibleRemarkRows} range={reportRange} setRange={setReportRange} search={search} onSearch={onSearch} reduceMotion={reduceMotion} onSelectStudent={selectStudent} standard={standard} batch={batch} /> : null}
    {view === 'Timetable' ? <View style={styles.studentRosterPanel}><View style={styles.panelHeader}><View><Text style={styles.panelTitle}>Class timetable</Text><Text style={styles.panelSub}>Weekly lessons for {standard} · {batch}.</Text></View><CalendarDays size={18} color="#214BD8" /></View><View style={styles.dayPicker}>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: day === item }} onPress={() => setDay(item)} style={[styles.dayChip, day === item ? styles.dayChipSelected : null]}><Text style={[styles.dayChipText, day === item ? styles.dayChipTextSelected : null]}>{item}</Text></Pressable>)}</View>{visibleSchedule.map(([time, group, topic]) => <View key={`${time}-${group}`} style={styles.scheduleRow}><View style={styles.scheduleTime}><Text style={styles.scheduleTimeText}>{time}</Text></View><View style={styles.scheduleMain}><Text style={styles.teacherName}>{group}</Text><Text style={styles.teacherMeta}>{topic}</Text></View></View>)}{visibleSchedule.length === 0 ? <Text style={styles.emptySearch}>No class is scheduled for this day and scope.</Text> : null}</View> : null}
    {notice ? <Notice text={notice} /> : null}
  </View>;
}

const PORTRAITS: Record<string, { group: 'men' | 'women'; id: number }> = {
  'Mira Shah': { group: 'women', id: 44 }, 'Dev Patel': { group: 'men', id: 32 }, 'Anaya Rao': { group: 'women', id: 65 },
  'Aarav Mehta': { group: 'men', id: 11 }, 'Maira Shah': { group: 'women', id: 68 }, 'Ishaan Rao': { group: 'men', id: 15 },
  'Anika Patel': { group: 'women', id: 42 }, 'Kabir Joshi': { group: 'men', id: 60 }, 'Sara Khan': { group: 'women', id: 6 },
};

function PersonPortrait({ name, size = 46 }: { name: string; size?: number }) {
  const [unavailable, setUnavailable] = useState(false);
  const portrait = PORTRAITS[name];
  const initials = name.split(' ').map((part) => part[0]).join('').slice(0, 2);
  return <View style={[styles.personPortrait, { width: size, height: size, borderRadius: Math.max(12, Math.round(size * 0.28)) }]}>
    <Text style={styles.personPortraitFallback}>{initials}</Text>
    {portrait && !unavailable ? <Image accessible={false} source={{ uri: `https://randomuser.me/api/portraits/${portrait.group}/${portrait.id}.jpg` }} resizeMode="cover" onError={() => setUnavailable(true)} style={StyleSheet.absoluteFill} /> : null}
  </View>;
}

type StudentDirectoryProps = {
  standard: string; batch: string; search: string; onSearch: (value: string) => void;
  students: SampleStudent[]; allStudents: SampleStudent[]; setStudents: React.Dispatch<React.SetStateAction<SampleStudent[]>>;
  selectedRoll: string | null; onSelectStudent: (roll: string) => void;
  statusFilter: 'All' | StudentStatus; setStatusFilter: React.Dispatch<React.SetStateAction<'All' | StudentStatus>>;
  showAddForm: boolean; setShowAddForm: React.Dispatch<React.SetStateAction<boolean>>;
  newName: string; setNewName: (value: string) => void; newGrade: string; setNewGrade: (value: string) => void;
  newBatch: string; setNewBatch: (value: string) => void; duplicate: boolean;
  onOpenSection: (section: AdminSection) => void; onNotice: (message: string) => void;
};

function StudentDirectoryWorkspace({ standard, batch, search, onSearch, students, allStudents, setStudents, selectedRoll, onSelectStudent, statusFilter, setStatusFilter, showAddForm, setShowAddForm, newName, setNewName, newGrade, setNewGrade, newBatch, setNewBatch, duplicate, onOpenSection, onNotice }: StudentDirectoryProps) {
  const [showAll, setShowAll] = useState(false);
  const { width } = useWindowDimensions();
  const splitView = width >= 1260;
  const selectedStudent = students.find(([, , , roll]) => roll === selectedRoll) ?? students[0] ?? null;
  const visibleCount = showAll ? students.length : Math.min(4, students.length);
  const studentDetails = selectedStudent ? SAMPLE_STUDENT_DETAILS[selectedStudent[3]] ?? { presentDays: 0, absentDays: 0, streak: 0, sms: 'Not sent' as const, guardian: 'No contact added', marks: [] as [string, number, number][], feesPaid: 0, feesDue: 0, grace: 'No request', remarks: [], leave: 'No leave request' } : undefined;
  const attendanceDays = (studentDetails?.presentDays ?? 0) + (studentDetails?.absentDays ?? 0);
  const attendancePercent = studentDetails && attendanceDays > 0 ? Math.round(studentDetails.presentDays / attendanceDays * 100) : null;
  const classStudents = allStudents.filter(([, meta]) => matchesScope(meta, standard, batch));
  const filters: ('All' | StudentStatus)[] = ['All', 'Present', 'Absent', 'Not marked'];

  return <View style={[styles.studentDirectoryLayout, splitView ? styles.studentDirectoryLayoutWide : null]}>
    <View style={[styles.studentDirectoryList, splitView ? styles.studentDirectoryListWide : null]}>
      <View style={styles.studentRosterPanel}>
        <View style={styles.panelHeader}><View><Text style={styles.panelTitle}>Student directory</Text><Text style={styles.panelSub}>{standard} · {batch} · {students.length} matching students</Text></View><Pressable accessibilityRole="button" accessibilityState={{ expanded: showAddForm }} onPress={() => setShowAddForm((open) => !open)} style={styles.addFacultyButton}><Text style={styles.addFacultyButtonText}>{showAddForm ? 'Close' : 'Add student'}</Text></Pressable></View>
        <SearchField value={search} onChange={onSearch} placeholder="Search students by name or roll number" />
        <View style={styles.studentFilterRow}>{filters.map((filter) => <Pressable key={filter} accessibilityRole="button" accessibilityState={{ selected: statusFilter === filter }} onPress={() => setStatusFilter(filter)} style={[styles.studentFilter, statusFilter === filter ? styles.studentFilterActive : null]}><Text style={[styles.studentFilterText, statusFilter === filter ? styles.studentFilterTextActive : null]}>{filter} · {filter === 'All' ? classStudents.length : classStudents.filter(([, , status]) => status === filter).length}</Text></Pressable>)}</View>
        {showAddForm ? <View style={styles.enrollmentForm}><Text style={styles.facultySectionTitle}>New student</Text><Text style={styles.expandedNote}>Attendance begins as Not marked.</Text><TextInput value={newName} onChangeText={setNewName} maxLength={80} placeholder="Student name" placeholderTextColor="#52627A" accessibilityLabel="Student name" style={styles.fieldInput} /><View style={styles.inlineActions}>{STANDARDS.slice(1).map((grade) => <Pressable key={grade} accessibilityRole="button" accessibilityState={{ selected: newGrade === grade }} onPress={() => { setNewGrade(grade); setNewBatch('Batch A'); }} style={[styles.studentFilter, newGrade === grade ? styles.studentFilterActive : null]}><Text style={[styles.studentFilterText, newGrade === grade ? styles.studentFilterTextActive : null]}>{grade}</Text></Pressable>)}</View><View style={styles.inlineActions}>{(BATCHES_BY_STANDARD[newGrade] ?? []).map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: newBatch === item }} onPress={() => setNewBatch(item)} style={[styles.studentFilter, newBatch === item ? styles.studentFilterActive : null]}><Text style={[styles.studentFilterText, newBatch === item ? styles.studentFilterTextActive : null]}>{item}</Text></Pressable>)}</View><Pressable accessibilityRole="button" disabled={!newName.trim() || duplicate} onPress={() => { const name = newName.trim(); setStudents((current) => [...current, [name, `${newGrade} · ${newBatch}`, 'Not marked', `S-${String(100 + current.length).padStart(3, '0')}`]]); setNewName(''); setShowAddForm(false); onNotice(`${name} added to the student directory.`); }} style={[styles.primaryAction, (!newName.trim() || duplicate) ? styles.disabledAction : null]}><Text style={styles.primaryActionText}>Add student</Text><Check size={15} color="#FFFFFF" /></Pressable>{duplicate ? <Text style={styles.enrollmentError}>That student is already in this class.</Text> : null}</View> : null}
        {students.slice(0, visibleCount).map(([name, meta, status, roll]) => <Pressable key={roll} accessibilityRole="button" accessibilityState={{ selected: selectedRoll === roll }} onPress={() => onSelectStudent(roll)} style={({ pressed }) => [styles.studentDirectoryRow, selectedRoll === roll ? styles.studentDirectoryRowSelected : null, pressed ? styles.studentRecordPressed : null]}><PersonPortrait name={name} size={48} /><View style={styles.teacherIdentity}><Text style={styles.teacherName}>{name}</Text><Text style={styles.teacherMeta}>{roll} · {meta}</Text></View><StatusPill status={status} /><ChevronRight size={16} color="#52627A" /></Pressable>)}
        {students.length > 4 ? <Pressable accessibilityRole="button" accessibilityState={{ expanded: showAll }} onPress={() => setShowAll((expanded) => !expanded)} style={styles.showMoreStudents}><Text style={styles.panelFooterText}>{showAll ? 'Show fewer students' : `Show more · ${students.length - 4} students`}</Text><ChevronDown size={16} color="#214BD8" style={showAll ? styles.chevronExpanded : null} /></Pressable> : null}
        {students.length === 0 ? <Text style={styles.emptySearch}>No students match the selected search or filters.</Text> : null}
      </View>
    </View>
    <View style={[styles.studentProfileSide, splitView ? styles.studentProfileSideWide : null]}>
      {selectedStudent && studentDetails ? <View style={styles.studentProfileCard}>
        <View style={styles.studentProfileHeader}><PersonPortrait name={selectedStudent[0]} size={76} /><View style={styles.studentProfileIdentity}><Text style={styles.studentProfileName}>{selectedStudent[0]}</Text><Text style={styles.teacherMeta}>{selectedStudent[3]} · {selectedStudent[1]}</Text><StatusPill status={selectedStudent[2]} /></View></View>
        <View style={styles.studentProfileAttendance}><Text style={styles.studentProfileAttendanceValue}>{attendancePercent === null ? '—' : `${attendancePercent}%`}</Text><View style={styles.studentProfileAttendanceCopy}><Text style={styles.teacherName}>Attendance</Text><Text style={styles.teacherMeta}>{attendanceDays === 0 ? 'No attendance recorded yet' : `${studentDetails.presentDays} days present · ${studentDetails.absentDays} absent`}</Text></View></View>
        <View style={styles.studentProfileSection}><Text style={styles.facultySectionTitle}>Academic progress</Text>{studentDetails.marks.map(([subject, score, max]) => <View key={subject} style={styles.studentMarkRow}><View style={styles.coverageGradeHeader}><Text style={styles.teacherName}>{subject}</Text><Text style={styles.teacherMeta}>{score}/{max}</Text></View><View style={styles.coverageTrack}><View style={[styles.coverageFill, { width: `${score / max * 100}%` }]} /></View></View>)}</View>
        <View style={styles.studentProfileSection}><Text style={styles.facultySectionTitle}>Fees and wellbeing</Text><Text style={styles.teacherMeta}>Paid ₹{studentDetails.feesPaid.toLocaleString('en-IN')} · pending ₹{studentDetails.feesDue.toLocaleString('en-IN')}</Text><Text style={styles.teacherMeta}>Fee grace: {studentDetails.grace}</Text><Text style={styles.teacherMeta}>Leave status: {studentDetails.leave}</Text><Text style={styles.teacherMeta}>Guardian contact: {studentDetails.guardian}</Text></View>
        <View style={styles.studentProfileSection}><Text style={styles.facultySectionTitle}>Recent remarks</Text>{studentDetails.remarks.map((remark) => <Text key={remark} style={styles.expandedNote}>{remark}</Text>)}</View>
        <View style={styles.inlineActions}><Pressable accessibilityRole="button" onPress={() => onNotice(`Guardian call prepared for ${selectedStudent[0]}; no call was placed.`)} style={styles.neutralAction}><Phone size={14} color="#091426" /><Text style={styles.neutralActionText}>Call guardian</Text></Pressable><Pressable accessibilityRole="button" onPress={() => onNotice(`Guardian alert prepared for ${selectedStudent[0]}; nothing was sent.`)} style={styles.neutralAction}><MessageCircle size={14} color="#091426" /><Text style={styles.neutralActionText}>Prepare alert</Text></Pressable><Pressable accessibilityRole="button" onPress={() => onOpenSection('Fees')} style={styles.neutralAction}><CircleDollarSign size={14} color="#091426" /><Text style={styles.neutralActionText}>Open fees</Text></Pressable></View>
      </View> : <View style={styles.studentProfileEmpty}><GraduationCap size={24} color="#214BD8" /><Text style={styles.panelTitle}>Select a student</Text><Text style={styles.panelSub}>Choose a name to see their attendance, academic record, fees and remarks.</Text></View>}
    </View>
  </View>;
}

type StudentAssessmentRecord = { name: string; meta: string; roll: string; subject: string; score: number; max: number; date: string };
type StudentRemarkRecord = { name: string; meta: string; roll: string; detail: string; date: string };

function formatStudentDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(new Date(`${value}T00:00:00`));
}

function StudentActivityHeading({ title, description, icon, tone }: { title: string; description: string; icon: React.ReactNode; tone: 'teal' | 'amber' }) {
  return <View style={[styles.studentActivityHeading, tone === 'amber' ? styles.studentActivityHeadingAmber : null]}>
    <View style={styles.studentActivityHeadingCopy}><Text style={styles.studentActivityTitle}>{title}</Text><Text style={styles.studentActivityDescription}>{description}</Text></View>
    <View style={[styles.studentActivityIcon, tone === 'amber' ? styles.studentActivityIconAmber : null]}>{icon}</View>
  </View>;
}

function StudentActivityMetrics({ items }: { items: { label: string; value: string; detail: string; tone: 'teal' | 'green' | 'amber' }[] }) {
  return <View style={styles.studentActivityMetrics}>{items.map((item, index) => <View key={item.label} style={styles.studentActivityMetric}><Text style={styles.studentActivityMetricValue}>{item.value}</Text><View style={styles.studentActivityMetricCopy}><Text style={styles.studentActivityMetricLabel}>{item.label}</Text><Text style={[styles.studentActivityMetricDetail, item.tone === 'green' ? styles.studentActivityMetricDetailGreen : item.tone === 'amber' ? styles.studentActivityMetricDetailAmber : null]}>{item.detail}</Text></View>{index < items.length - 1 ? <View style={styles.studentActivityMetricDivider} /> : null}</View>)}</View>;
}

function StudentPeriodFilter({ range, setRange }: { range: string; setRange: (value: string) => void }) {
  return <View style={styles.studentActivityFilters}><Text style={styles.studentActivityFilterLabel}>PERIOD</Text><View style={styles.studentFilterRow}>{['This week', 'This month', 'This year'].map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: range === item }} onPress={() => setRange(item)} style={[styles.studentActivityFilter, range === item ? styles.studentActivityFilterActive : null]}><Text style={[styles.studentActivityFilterText, range === item ? styles.studentActivityFilterTextActive : null]}>{item}</Text></Pressable>)}</View></View>;
}

function StudentReportsWorkspace({ rows, range, setRange, search, onSearch, reduceMotion, onSelectStudent, standard, batch }: { rows: StudentAssessmentRecord[]; range: string; setRange: (value: string) => void; search: string; onSearch: (value: string) => void; reduceMotion: boolean; onSelectStudent: (roll: string) => void; standard: string; batch: string }) {
  const [subjectFilter, setSubjectFilter] = useState('All subjects');
  const [outcomeFilter, setOutcomeFilter] = useState('All results');
  const availableSubjects = [...new Set(rows.map((row) => row.subject))];
  const visibleRows = rows.filter((row) => {
    const percent = row.score / row.max * 100;
    const outcome = percent >= 75 ? 'On track' : percent < 65 ? 'Review needed' : 'Developing';
    return (subjectFilter === 'All subjects' || row.subject === subjectFilter) && (outcomeFilter === 'All results' || outcome === outcomeFilter);
  });
  const learners = new Set(visibleRows.map((row) => row.roll)).size;
  const average = visibleRows.length ? Math.round(visibleRows.reduce((sum, row) => sum + row.score / row.max * 100, 0) / visibleRows.length) : 0;
  const needsReview = visibleRows.filter((row) => row.score / row.max < 0.65).length;
  const subjects = [...visibleRows.reduce((map, row) => { const current = map.get(row.subject) ?? { total: 0, count: 0 }; current.total += row.score / row.max * 100; current.count += 1; map.set(row.subject, current); return map; }, new Map<string, { total: number; count: number }>()).entries()].map(([subject, value]) => ({ subject, average: Math.round(value.total / value.count), count: value.count }));
  return <View style={styles.studentActivityWorkspace}>
    <StudentActivityHeading title="Student reports" description={`Assessment results for ${standard} · ${batch}. Select a student to open their profile.`} tone="teal" icon={<FileText size={21} color="#236A65" />} />
    <StudentActivityMetrics items={[
      { label: 'ASSESSMENT RECORDS', value: String(rows.length), detail: `${range.toLowerCase()} · results`, tone: 'teal' },
      { label: 'STUDENTS ASSESSED', value: String(learners), detail: 'In the selected class scope', tone: 'green' },
      { label: 'AVERAGE SCORE', value: `${average}%`, detail: `${needsReview} result${needsReview === 1 ? '' : 's'} below 65%`, tone: needsReview ? 'amber' : 'teal' },
    ]} />
    <View style={styles.studentActivityPanel}>
      <View style={styles.studentActivityPanelHeader}><View style={styles.studentActivityPanelHeaderCopy}><Text style={styles.studentActivityPanelTitle}>Subject averages</Text><Text style={styles.studentActivityPanelDescription}>Average score across the results in this period.</Text></View></View>
      {subjects.length ? <View style={styles.studentSubjectList}>{subjects.map((item) => <View key={item.subject} style={styles.studentSubjectRow}><View style={styles.studentSubjectIdentity}><Text style={styles.studentSubjectName}>{item.subject}</Text><Text style={styles.studentSubjectCount}>{item.count} result{item.count === 1 ? '' : 's'}</Text></View><View style={styles.studentSubjectTrack}><View style={[styles.studentSubjectFill, item.average < 65 ? styles.studentSubjectFillAmber : item.average >= 75 ? styles.studentSubjectFillGreen : null, { width: `${item.average}%` }]} /></View><Text style={[styles.studentSubjectAverage, item.average < 65 ? styles.studentOutcomeAmber : item.average >= 75 ? styles.studentOutcomeGreen : styles.studentOutcomeTeal]}>{item.average}%</Text></View>)}</View> : <Text style={styles.studentActivityEmptyText}>No assessment scores match this search and period.</Text>}
    </View>
    <View style={styles.studentActivityPanel}>
      <View style={styles.studentActivityPanelHeader}><View style={styles.studentActivityPanelHeaderCopy}><Text style={styles.studentActivityPanelTitle}>Assessment activity</Text><Text style={styles.studentActivityPanelDescription}>Filter by period, subject, or result. Select a student to open their profile.</Text></View><Text style={styles.studentActivityCount}>{visibleRows.length} records</Text></View>
      <StudentPeriodFilter range={range} setRange={setRange} />
      <SearchField value={search} onChange={onSearch} placeholder="Search student, class, roll number or subject" />
      <View style={styles.studentAssessmentFilters}><Text style={styles.studentFilterCaption}>SUBJECT</Text><View style={styles.studentFilterTabs}>{['All subjects', ...availableSubjects].map((item) => <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: subjectFilter === item }} onPress={() => setSubjectFilter(item)} style={[styles.studentFilter, subjectFilter === item ? styles.studentFilterActive : null]}><Text style={[styles.studentFilterText, subjectFilter === item ? styles.studentFilterTextActive : null]}>{item}</Text></Pressable>)}</View><Text style={styles.studentFilterCaption}>RESULT</Text><View style={styles.studentFilterTabs}>{['All results', 'On track', 'Developing', 'Review needed'].map((item) => <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: outcomeFilter === item }} onPress={() => setOutcomeFilter(item)} style={[styles.studentFilter, outcomeFilter === item ? styles.studentFilterActive : null]}><Text style={[styles.studentFilterText, outcomeFilter === item ? styles.studentFilterTextActive : null]}>{item}</Text></Pressable>)}</View></View>
      {visibleRows.length ? <View style={styles.studentActivityList}>{visibleRows.map((row, index) => { const score = Math.round(row.score / row.max * 100); const outcome = score >= 75 ? 'On track' : score < 65 ? 'Review needed' : 'Developing'; return <FadeReveal key={`${row.roll}-${row.subject}-${row.date}`} delay={Math.min(index, 6) * 32} reducedMotion={reduceMotion}><Pressable accessibilityRole="button" accessibilityLabel={`${row.name}, ${row.subject}, ${row.score} of ${row.max}, ${outcome}. Open student profile`} onPress={() => onSelectStudent(row.roll)} style={({ pressed }) => [styles.studentAssessmentRow, pressed ? styles.studentActivityRowPressed : null]}>
        <View style={styles.studentAssessmentMain}><View style={[styles.personAvatar, styles.avatarBlue]}><Text style={styles.personInitial}>{row.name.split(' ').map((part) => part[0]).join('')}</Text></View><View style={styles.studentAssessmentCopy}><Text style={styles.studentAssessmentName}>{row.name}</Text><Text style={styles.studentAssessmentMeta}>{row.meta} · {row.roll}</Text><Text style={styles.studentAssessmentSubject}>{row.subject} <Text style={styles.studentAssessmentType}>Monthly assessment</Text></Text></View></View>
        <View style={styles.studentAssessmentResult}><Text style={styles.studentAssessmentScore}>{row.score}<Text style={styles.studentAssessmentMax}> / {row.max}</Text></Text><Text style={[styles.studentAssessmentOutcome, score >= 75 ? styles.studentOutcomeGreen : score < 65 ? styles.studentOutcomeAmber : styles.studentOutcomeTeal]}>{outcome}</Text><Text style={styles.studentAssessmentDate}>{formatStudentDate(row.date)}</Text></View>
        <ChevronRight size={17} color="#71817B" />
      </Pressable></FadeReveal>; })}</View> : <View style={styles.studentActivityEmpty}><FileText size={21} color="#7C8C85" /><Text style={styles.studentActivityEmptyTitle}>No assessment reports in this view</Text><Text style={styles.studentActivityEmptyText}>Try another subject, result, period or search to see the results.</Text></View>}
      
    </View>
  </View>;
}

function StudentRemarksWorkspace({ rows, range, setRange, search, onSearch, reduceMotion, onSelectStudent, standard, batch }: { rows: StudentRemarkRecord[]; range: string; setRange: (value: string) => void; search: string; onSearch: (value: string) => void; reduceMotion: boolean; onSelectStudent: (roll: string) => void; standard: string; batch: string }) {
  const [sort, setSort] = useState<'Latest' | 'Most remarks'>('Latest');
  const groups = [...rows.reduce((map, row) => { const current = map.get(row.roll) ?? { name: row.name, meta: row.meta, roll: row.roll, entries: [] as StudentRemarkRecord[] }; current.entries.push(row); map.set(row.roll, current); return map; }, new Map<string, { name: string; meta: string; roll: string; entries: StudentRemarkRecord[] }>()).values()]
    .sort((a, b) => sort === 'Most remarks' ? b.entries.length - a.entries.length || Date.parse(b.entries[0].date) - Date.parse(a.entries[0].date) : Date.parse(b.entries[0].date) - Date.parse(a.entries[0].date));
  const learnerCount = groups.length;
  return <View style={styles.studentActivityWorkspace}>
    <StudentActivityHeading title="Student remarks" description={`Teacher notes for ${standard} · ${batch}. Choose a note to review the student profile.`} tone="amber" icon={<MessageCircle size={21} color="#946118" />} />
    <StudentActivityMetrics items={[
      { label: 'REMARKS IN VIEW', value: String(rows.length), detail: range, tone: 'amber' },
      { label: 'STUDENTS WITH NOTES', value: String(learnerCount), detail: 'In the selected class scope', tone: 'teal' },
      { label: 'LATEST NOTE', value: rows.length ? formatStudentDate(rows[0].date) : '—', detail: 'Most recent first', tone: 'green' },
    ]} />
    <View style={styles.studentActivityPanel}>
      <View style={styles.studentActivityPanelHeader}><View style={styles.studentActivityPanelHeaderCopy}><Text style={styles.studentActivityPanelTitle}>Teacher remarks</Text><Text style={styles.studentActivityPanelDescription}>Private class notes · use “Most remarks” to group notes by student.</Text></View><Text style={styles.studentActivityCount}>{rows.length} notes</Text></View>
      <StudentPeriodFilter range={range} setRange={setRange} />
      <SearchField value={search} onChange={onSearch} placeholder="Search student, class, roll number or note" />
      <View style={styles.studentRemarkSort}><Text style={styles.studentActivityFilterLabel}>SORT BY</Text><View style={styles.studentFilterRow}>{(['Latest', 'Most remarks'] as const).map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: sort === item }} onPress={() => setSort(item)} style={[styles.studentActivityFilter, sort === item ? styles.studentRemarkSortActive : null]}><Text style={[styles.studentActivityFilterText, sort === item ? styles.studentRemarkSortTextActive : null]}>{item}</Text></Pressable>)}</View></View>
      {groups.length ? <View style={styles.studentActivityList}>{sort === 'Latest' ? rows.map((row, index) => <FadeReveal key={`${row.roll}-${row.date}-${row.detail}`} delay={Math.min(index, 6) * 32} reducedMotion={reduceMotion}><Pressable accessibilityRole="button" accessibilityLabel={`Remark for ${row.name}: ${row.detail}. Open student profile`} onPress={() => onSelectStudent(row.roll)} style={({ pressed }) => [styles.studentRemarkRow, pressed ? styles.studentActivityRowPressed : null]}>
        <View style={styles.studentRemarkIcon}><MessageCircle size={16} color="#946118" /></View><View style={styles.studentRemarkCopy}><View style={styles.studentRemarkMeta}><Text style={styles.studentRemarkName}>{row.name}</Text><Text style={styles.studentRemarkDate}>{formatStudentDate(row.date)}</Text></View><Text style={styles.studentAssessmentMeta}>{row.meta} · {row.roll}</Text><Text style={styles.studentRemarkBody}>{row.detail}</Text></View><ChevronRight size={17} color="#71817B" />
      </Pressable></FadeReveal>) : groups.map((group, index) => <FadeReveal key={group.roll} delay={Math.min(index, 6) * 32} reducedMotion={reduceMotion}><Pressable accessibilityRole="button" accessibilityLabel={`${group.name}, ${group.entries.length} remarks. Open student profile`} onPress={() => onSelectStudent(group.roll)} style={({ pressed }) => [styles.studentRemarkGroup, pressed ? styles.studentActivityRowPressed : null]}>
        <View style={styles.studentRemarkGroupHeader}><View style={styles.studentRemarkCopy}><Text style={styles.studentRemarkName}>{group.name}</Text><Text style={styles.studentAssessmentMeta}>{group.meta} · {group.roll}</Text></View><Text style={styles.studentRemarkCount}>{group.entries.length} {group.entries.length === 1 ? 'remark' : 'remarks'}</Text></View>{group.entries.map((entry) => <View key={`${entry.date}-${entry.detail}`} style={styles.studentRemarkGroupEntry}><Text style={styles.studentRemarkGroupDate}>{formatStudentDate(entry.date)}</Text><Text style={styles.studentRemarkBody}>{entry.detail}</Text></View>)}<View style={styles.studentRemarkOpen}><Text style={styles.studentActivityLink}>Open student profile</Text><ChevronRight size={15} color="#236A65" /></View>
      </Pressable></FadeReveal>)}</View> : <View style={styles.studentActivityEmpty}><MessageCircle size={21} color="#7C8C85" /><Text style={styles.studentActivityEmptyTitle}>No remarks in this view</Text><Text style={styles.studentActivityEmptyText}>Try another period or clear the search to see the notes.</Text></View>}
      
    </View>
  </View>;
}

function FeeOperations({ standard, batch, search, onSearch, decisions, setDecisions }: { standard: string; batch: string; search: string; onSearch: (value: string) => void; decisions: Record<string, string>; setDecisions: React.Dispatch<React.SetStateAction<Record<string, string>>> }) {
  const [filter, setFilter] = useState('All cohorts');
  const [boardFilter, setBoardFilter] = useState('All boards');
  const [expandedGrade, setExpandedGrade] = useState<string | null>(null);
  const [recoveryActive, setRecoveryActive] = useState(false);
  const [cadence, setCadence] = useState('Weekly');
  const [notice, setNotice] = useState('');
  const scopeCohorts = SAMPLE_FEE_COHORTS.filter((row) => matchesScope(`${row.grade} · ${row.batch}`, standard, batch));
  const availableBoards = [...new Set(scopeCohorts.map((row) => row.board))];
  useEffect(() => { if (boardFilter !== 'All boards' && !availableBoards.includes(boardFilter)) setBoardFilter('All boards'); }, [availableBoards.join('|'), boardFilter]);
  const cohorts = scopeCohorts.filter((row) => boardFilter === 'All boards' || row.board === boardFilter);
  const demand = cohorts.reduce((sum, row) => sum + row.demand, 0);
  const collected = cohorts.reduce((sum, row) => sum + row.collected, 0);
  const graceDue = cohorts.reduce((sum, row) => sum + row.grace, 0);
  const criticalDue = cohorts.reduce((sum, row) => sum + row.critical, 0);
  const rows = SAMPLE_FEE_ACCOUNTS.filter((row) => matchesScope(`${row.grade} · ${row.batch}`, standard, batch) && (boardFilter === 'All boards' || row.board === boardFilter) && `${row.name} ${row.roll} ${row.grade} ${row.batch} ${row.board}`.toLowerCase().includes(search.trim().toLowerCase()) && (filter === 'All cohorts' || (filter === 'Critical overdue' && row.status === 'Critical overdue') || (filter === 'Grace period' && row.status === 'Grace period') || (filter === 'Due soon' && row.status === 'Due soon') || (filter === 'Pending verification' && row.status === 'Pending verification') || (filter === 'Settled paid' && row.status === 'Settled paid')));
  const grades = [...new Set(cohorts.map((row) => row.grade))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const formatRupees = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;
  const statusStyle = (status: string) => status === 'Critical overdue' ? styles.feeStateOverdue : status === 'Grace period' ? styles.feeStatePending : status === 'Settled paid' ? styles.textGreen : status === 'Pending verification' ? styles.feeStatePending : styles.feeStateDue;
  return <View style={styles.workspaceStack}>
    <View style={styles.feePageIntro}><View style={styles.feePageIntroCopy}><Text style={styles.panelTitle}>Fee collection</Text><Text style={styles.panelSub}>Collection health by cohort, then account-level follow-up · {standard} · {batch}</Text></View><View style={styles.feePreviewTag}><Text style={styles.feePreviewTagText}>COLLECTION OVERVIEW</Text></View></View>
    <View style={styles.feeKpiGrid}>
      {[
        { label: 'Billed this term', value: formatRupees(demand), detail: `${cohorts.reduce((sum, row) => sum + row.enrolled, 0)} students in scope`, tone: styles.feeKpiNeutral },
        { label: 'Payments recorded', value: formatRupees(collected), detail: `${demand ? (collected / demand * 100).toFixed(1) : '0.0'}% of billed total`, tone: styles.feeKpiGreen },
        { label: 'Fee extensions', value: formatRupees(graceDue), detail: 'Due during approved or requested grace', tone: styles.feeKpiBlue },
        { label: 'Past-due balance', value: formatRupees(criticalDue), detail: `${cohorts.reduce((sum, row) => sum + row.overdue, 0)} accounts · over 15 days late`, tone: styles.feeKpiRose },
      ].map((metric) => <View key={metric.label} style={[styles.feeKpi, metric.tone]}><Text style={styles.feeKpiLabel}>{metric.label}</Text><Text style={styles.feeKpiValue}>{metric.value}</Text><Text style={styles.feeKpiDetail}>{metric.detail}</Text></View>)}
    </View>
    <View style={[styles.panel, styles.feeFullWidthPanel]}><View style={styles.panelHeader}><View><Text style={styles.panelTitle}>Balances by class</Text><Text style={styles.panelSub}>Compare billed amounts, recorded payments, extensions and late accounts.</Text></View><Text style={styles.detailScope}>{grades.length} standards</Text></View><View style={styles.feeBoardFilters}><Text style={styles.teacherMeta}>Course board</Text>{['All boards', ...availableBoards].map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: boardFilter === item }} onPress={() => setBoardFilter(item)} style={[styles.dayChip, boardFilter === item ? styles.dayChipSelected : null]}><Text style={[styles.dayChipText, boardFilter === item ? styles.dayChipTextSelected : null]}>{item}</Text></Pressable>)}</View>
      <View style={styles.feeCohortGrid}>{grades.map((grade) => { const items = cohorts.filter((row) => row.grade === grade); const totalDemand = items.reduce((sum, row) => sum + row.demand, 0); const totalCollected = items.reduce((sum, row) => sum + row.collected, 0); const totalCritical = items.reduce((sum, row) => sum + row.critical, 0); const totalGrace = items.reduce((sum, row) => sum + row.grace, 0); const totalOverdue = items.reduce((sum, row) => sum + row.overdue, 0); const expanded = expandedGrade === grade; return <View key={grade} style={styles.feeCohortCard}><Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpandedGrade(expanded ? null : grade)} style={styles.feeCohortHeader}><View style={styles.feeBoardTag}><Text style={styles.feeBoardTagText}>{items[0]?.board.toUpperCase()}</Text></View><ChevronDown size={15} color="#34445C" style={expanded ? styles.chevronExpanded : null} /></Pressable><View style={styles.coverageGradeHeader}><Text style={styles.teacherName}>{grade}</Text><Text style={styles.gradeCoveragePercent}>{totalDemand ? (totalCollected / totalDemand * 100).toFixed(1) : '0.0'}%</Text></View><View style={styles.coverageTrack}><View style={[styles.coverageFill, { width: `${totalDemand ? totalCollected / totalDemand * 100 : 0}%` }]} /></View><View style={styles.feeCohortFacts}><FeeMeta label="DEMAND" value={formatRupees(totalDemand)} /><FeeMeta label="COLLECTED" value={formatRupees(totalCollected)} /><FeeMeta label="BALANCE" value={formatRupees(totalDemand - totalCollected)} /><FeeMeta label="UNPAID" value={`${items.reduce((sum, row) => sum + row.enrolled - row.paid, 0)} students`} /></View><View style={styles.feeCohortFlags}><Text style={styles.textRose}>Critical {formatRupees(totalCritical)}</Text><Text style={styles.textAmber}>Grace {formatRupees(totalGrace)}</Text></View>{expanded ? <FadeReveal><View style={styles.feeBatchDetails}>{items.map((row) => <View key={row.batch} style={styles.feeBatchRow}><View style={styles.teacherIdentity}><Text style={styles.teacherName}>{row.batch}</Text><Text style={styles.teacherMeta}>{row.paid}/{row.enrolled} settled · {row.overdue} critical overdue</Text></View><Text style={styles.feeBatchBalance}>{formatRupees(row.demand - row.collected)}</Text></View>)}<Pressable accessibilityRole="button" onPress={() => setNotice(`Class reminder prepared for ${grade}. No message was sent.`)} style={styles.neutralAction}><Text style={styles.neutralActionText}>Prepare class reminder</Text></Pressable></View></FadeReveal> : null}</View>; })}</View>
    </View>
    <View style={[styles.panel, styles.feeFullWidthPanel]}><View style={styles.panelHeader}><View><Text style={styles.panelTitle}>Student fee accounts</Text><Text style={styles.panelSub}>Find a student, review their balance and choose a follow-up action.</Text></View><Text style={styles.detailScope}>{rows.length} accounts</Text></View>
      <View style={styles.feeToolbar}><View style={styles.feeFilterTabs}>{['All cohorts', 'Critical overdue', 'Grace period', 'Due soon', 'Pending verification', 'Settled paid'].map((item) => <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: filter === item }} onPress={() => setFilter(item)} style={[styles.studentFilter, filter === item ? styles.studentFilterActive : null]}><Text style={[styles.studentFilterText, filter === item ? styles.studentFilterTextActive : null]}>{item}</Text></Pressable>)}</View><SearchField value={search} onChange={onSearch} placeholder="Search student name or roll number" /></View>
      {rows.map((row) => <View key={row.roll} style={styles.feeAccountRow}><View style={styles.feeAccountMain}><View style={styles.feeAccountHeading}><View style={styles.personAvatar}><Text style={styles.personInitial}>{row.name.split(' ').map((part) => part[0]).join('')}</Text></View><View style={styles.teacherIdentity}><Text style={styles.teacherName}>{row.name}</Text><Text style={styles.teacherMeta}>{row.roll} · {row.grade} · {row.board}</Text></View><Text style={[styles.feeState, statusStyle(row.status)]}>{row.status}</Text></View><View style={styles.feeAccountFacts}><FeeMeta label="INSTALLMENT" value={`${formatRupees(row.due)} · ${row.installment}`} /><FeeMeta label="DUE DATE & STATUS" value={`${row.dueDate} · ${row.aging}`} /><FeeMeta label="GUARDIAN CONTACT" value={row.guardian} /><FeeMeta label="REMINDER STATUS" value={`${row.automation} · ${row.reminder}`} /></View><View style={styles.feeAccountFooter}><Text style={styles.teacherMeta}>Grace: {row.grace} · Expected pay date: {row.expected}</Text><View style={styles.inlineActions}><Pressable accessibilityRole="button" accessibilityLabel={`Call now for ${row.name}`} onPress={() => setNotice(`Call unavailable for ${row.name}: this account has no guardian phone number. No call was placed.`)} style={styles.neutralAction}><Phone size={14} color="#091426" /><Text style={styles.neutralActionText}>Call now</Text></Pressable>{row.status === 'Critical overdue' || row.status === 'Due soon' ? <Pressable accessibilityRole="button" onPress={() => { setDecisions((current) => ({ ...current, [row.roll]: 'Reminder ready' })); setNotice(`Reminder prepared for ${row.name}. No SMS or WhatsApp message was sent.`); }} style={styles.smallAction}><Text style={styles.smallActionText}>{decisions[row.roll] ?? 'Prepare reminder'}</Text></Pressable> : null}{row.status === 'Pending verification' ? <Pressable accessibilityRole="button" onPress={() => setNotice(`Payment report for ${row.name} opened. No payment has been confirmed.`)} style={styles.neutralAction}><Text style={styles.neutralActionText}>Review payment</Text></Pressable> : null}{row.status === 'Grace period' ? <Pressable accessibilityRole="button" onPress={() => setNotice(`Grace request for ${row.name} opened. No invoice was changed.`)} style={styles.neutralAction}><Text style={styles.neutralActionText}>Review grace request</Text></Pressable> : null}<Pressable accessibilityRole="button" accessibilityLabel={`Open ${row.name} fee account`} onPress={() => setNotice(`Account detail opened for ${row.name}.`)} style={styles.iconButton}><FileText size={16} color="#091426" /></Pressable></View></View></View></View>)}
      {rows.length === 0 ? <Text style={styles.emptySearch}>No accounts match this search and scope.</Text> : null}
    </View>
    <View style={styles.recoveryPanel}><View style={styles.panelHeader}><View><Text style={styles.panelTitle}>Reminder settings</Text><Text style={styles.panelSub}>Reminder settings</Text></View><Pressable accessibilityRole="switch" accessibilityState={{ checked: recoveryActive }} onPress={() => { setRecoveryActive((active) => !active); setNotice(`Reminders ${recoveryActive ? 'paused' : 'enabled'}.`); }} style={[styles.recoveryToggle, recoveryActive ? styles.recoveryToggleOn : null]}><Text style={styles.recoveryToggleText}>{recoveryActive ? 'ON' : 'OFF'}</Text></Pressable></View><View style={styles.inlineActions}>{['Daily', 'Weekly'].map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: cadence === item }} onPress={() => setCadence(item)} style={[styles.dayChip, cadence === item ? styles.dayChipSelected : null]}><Text style={[styles.dayChipText, cadence === item ? styles.dayChipTextSelected : null]}>{item}</Text></Pressable>)}</View></View>
    {notice ? <Notice text={notice} /> : null}
  </View>;
}

function useReducedMotionPreference() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => { if (mounted) setReduced(value); }).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { mounted = false; subscription.remove(); };
  }, []);
  return reduced;
}

function FadeReveal({ children, delay = 0, reducedMotion = false, style }: { children: React.ReactNode; delay?: number; reducedMotion?: boolean; style?: React.ComponentProps<typeof Animated.View>['style'] }) {
  const progress = useRef(new Animated.Value(reducedMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reducedMotion) { progress.setValue(1); return; }
    const animation = Animated.timing(progress, { toValue: 1, duration: 360, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [delay, progress, reducedMotion]);
  return <Animated.View style={[style, { opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }, { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1] }) }] }]}>{children}</Animated.View>;
}

function SearchField({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  const [focused, setFocused] = useState(false);
  return <View style={[styles.searchBox, focused ? styles.searchBoxFocused : null]}><Search size={17} color={focused ? colors.primaryDark : colors.muted} /><TextInput value={value} onChangeText={onChange} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} placeholder={placeholder} placeholderTextColor="#858E87" style={styles.searchInput} accessibilityLabel={placeholder} /></View>;
}
function Summary({ label, value }: { label: string; value: string }) { return <View style={styles.summaryItem}><Text style={styles.summaryValue}>{value}</Text><Text style={styles.summaryLabel}>{label}</Text></View>; }
function FeeMeta({ label, value }: { label: string; value: string }) { return <View style={styles.feeMetaItem}><Text style={styles.feeMetaLabel}>{label}</Text><Text style={styles.feeMetaValue}>{value}</Text></View>; }
function Notice({ text }: { text: string }) { return <View accessibilityRole="summary" style={styles.noticeBox}><Check size={15} color="#287653" /><Text style={styles.noticeText}>{text}</Text></View>; }
function DecisionBadge({ decision, reducedMotion }: { decision: 'Approved' | 'Declined'; reducedMotion: boolean }) {
  const scale = useRef(new Animated.Value(reducedMotion ? 1 : 0.5)).current;
  useEffect(() => {
    if (reducedMotion) { scale.setValue(1); return; }
    const animation = Animated.spring(scale, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [decision, reducedMotion, scale]);
  const approved = decision === 'Approved';
  return <Animated.View style={[styles.decisionBadge, approved ? styles.decisionApproved : styles.decisionDeclined, { transform: [{ scale }] }]}><Check size={13} color={approved ? '#287653' : '#B45047'} /><Text style={[styles.decisionBadgeText, approved ? styles.textGreen : styles.textRose]}>{decision}</Text></Animated.View>;
}

function TeacherDiaryModal({ teacherName, onClose }: { teacherName: string | null; onClose: () => void }) {
  const entries = teacherName ? SAMPLE_TEACHER_DETAILS[teacherName]?.diaries ?? [] : [];
  return <Modal visible={Boolean(teacherName)} transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.dialogBackdrop}>
      <View accessibilityRole="dialog" accessibilityLabel={`${teacherName} published diaries`} style={styles.diaryDialog}>
        <View style={styles.panelHeader}><View style={styles.teacherIdentity}><Text style={styles.panelTitle}>{teacherName} · published diaries</Text><Text style={styles.panelSub}>Student and family diary</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Close published diaries" onPress={onClose} style={styles.scopeModalClose}><X size={18} color="#091426" /></Pressable></View>
        <ScrollView style={styles.diaryDialogScroll} contentContainerStyle={styles.diaryDialogContent}>
          {entries.map((entry) => <View key={`${entry.date}-${entry.subject}`} style={styles.parentDiaryEntry}>
            <View style={styles.parentDiaryHeader}><View><Text style={styles.diaryClassLabel}>{entry.subject.toUpperCase()} · {entry.classLabel.toUpperCase()}</Text><Text style={styles.teacherMeta}>{entry.date} · Published</Text></View><Text style={styles.diaryPublishedBadge}>PUBLISHED</Text></View>
            <Text style={styles.diarySectionLabel}>IN CLASS</Text><Text style={styles.diaryBody}>{entry.lesson}</Text>
            <View style={styles.diaryHomework}><Text style={styles.diarySectionLabel}>HOMEWORK</Text><Text style={styles.diaryBody}>{entry.homework}</Text></View>
          </View>)}
          {entries.length === 0 ? <Text style={styles.emptySearch}>No diary entries have been published.</Text> : null}
          
        </ScrollView>
      </View>
    </View>
  </Modal>;
}

function TeacherProfileModal({ teacherName, teachers, reducedMotion, onClose, onOpenSyllabus, onPrepareFollowup }: { teacherName: string | null; teachers: SampleTeacher[]; reducedMotion: boolean; onClose: () => void; onOpenSyllabus: () => void; onPrepareFollowup: (name: string) => void }) {
  const teacher = teachers.find((item) => item.name === teacherName);
  const details = teacherName ? SAMPLE_TEACHER_DETAILS[teacherName] ?? (teacher ? { daysPresent: 0, daysAbsent: 0, daysLeave: 0, daysTotal: 0, remarks: [], subjects: [{ grade: teacher.subjects.split(' · ').find((item) => item.startsWith('Grade')) ?? 'Grade not set', batch: teacher.subjects.split(' · ').find((item) => item.startsWith('Batch')) ?? 'Batch not set', subject: teacher.subjects.split(' · ')[0], progress: 0, covered: 0, remaining: 0 }], diaries: [] } : undefined) : undefined;
  const leaveRequest = teacherName ? SAMPLE_REQUESTS.find((request) => request.title === 'Leave application' && details?.subjects.some((subject) => request.detail.includes(subject.grade) && request.detail.includes(subject.batch))) : undefined;
  return <Modal visible={Boolean(teacherName)} transparent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={onClose}>
    <View style={styles.dialogBackdrop}>
      <View accessibilityRole="dialog" accessibilityLabel={`${teacherName ?? 'Teacher'} faculty profile`} style={styles.teacherProfileDialog}>
        <View style={styles.teacherProfileModalHeader}><View style={styles.teacherProfileModalIdentity}>{teacher ? <PersonPortrait name={teacher.name} size={72} /> : null}<View style={styles.teacherIdentity}><Text style={styles.teacherProfileModalTitle}>{teacherName}</Text><Text style={styles.teacherMeta}>{teacher?.subjects}</Text></View></View><View style={styles.teacherProfileModalActions}>{teacher ? <StatusPill status={teacher.status} /> : null}<Pressable accessibilityRole="button" accessibilityLabel="Close teacher profile" onPress={onClose} style={styles.scopeModalClose}><X size={18} color="#091426" /></Pressable></View></View>
        {details ? <ScrollView style={styles.teacherProfileModalScroll} contentContainerStyle={styles.teacherProfileModalContent} showsVerticalScrollIndicator={false}>
          <View style={styles.teacherProfileStats}>{[[`${details.daysPresent}`, 'Days present'], [`${details.daysAbsent}`, 'Days absent'], [`${details.daysLeave}`, 'On leave'], [`${details.daysTotal}`, 'Working days']].map(([value, label], index) => <View key={label} style={[styles.teacherProfileStat, index === 3 ? styles.teacherProfileStatLast : null]}><Text style={styles.teacherProfileStatValue}>{value}</Text><Text style={styles.teacherProfileStatLabel}>{label}</Text></View>)}</View>
          <View style={styles.teacherProfileModalColumns}><View style={styles.teacherProfileModalSection}><Text style={styles.teacherProfileSectionTitle}>Teacher remarks</Text><Text style={styles.panelSub}>Private staff notes</Text>{details.remarks.map((remark) => <View key={remark} style={styles.profileNoteRow}><MessageCircle size={15} color="#946118" /><Text style={styles.profileNoteText}>{remark}</Text></View>)}</View><View style={styles.teacherProfileModalSection}><Text style={styles.teacherProfileSectionTitle}>Leave request</Text><Text style={styles.panelSub}>Current request status</Text>{leaveRequest ? <View style={styles.profileRequestCard}><Text style={styles.teacherName}>{leaveRequest.title}</Text><Text style={styles.teacherMeta}>{leaveRequest.detail} · received {leaveRequest.age}</Text><Text style={styles.questionSentBadge}>Awaiting review</Text></View> : <Text style={styles.emptySearch}>No leave request in this class scope.</Text>}</View></View>
          <View style={styles.teacherProfileModalSection}><View style={styles.panelHeader}><View><Text style={styles.teacherProfileSectionTitle}>Published class diary</Text><Text style={styles.panelSub}>The same lesson and homework view families see</Text></View><Text style={styles.detailScope}>{details.diaries.length} entries</Text></View>{details.diaries.map((entry) => <View key={`${entry.date}-${entry.subject}`} style={styles.parentDiaryEntry}><View style={styles.parentDiaryHeader}><View><Text style={styles.diaryClassLabel}>{entry.subject.toUpperCase()} · {entry.classLabel.toUpperCase()}</Text><Text style={styles.teacherMeta}>{entry.date} · Published</Text></View><Text style={styles.diaryPublishedBadge}>PUBLISHED</Text></View><Text style={styles.diarySectionLabel}>IN CLASS</Text><Text style={styles.diaryBody}>{entry.lesson}</Text><View style={styles.diaryHomework}><Text style={styles.diarySectionLabel}>HOMEWORK</Text><Text style={styles.diaryBody}>{entry.homework}</Text></View></View>)}</View>
          <View style={styles.inlineActions}><Pressable accessibilityRole="button" onPress={() => { onClose(); onOpenSyllabus(); }} style={styles.smallAction}><Text style={styles.smallActionText}>Open syllabus progress</Text><ArrowRight size={14} color="#091426" /></Pressable><Pressable accessibilityRole="button" onPress={() => onPrepareFollowup(teacherName ?? 'teacher')} style={styles.neutralAction}><MessageCircle size={14} color="#091426" /><Text style={styles.neutralActionText}>Prepare check-in</Text></Pressable></View>
          
        </ScrollView> : null}
      </View>
    </View>
  </Modal>;
}

const SAMPLE_SYLLABUS = [
  { grade: 'Grade 9', percent: 74, subjects: [['Mathematics', 82], ['Science', 68], ['English', 72]] as [string, number][] },
  { grade: 'Grade 10', percent: 68, subjects: [['Mathematics', 71], ['Science', 66], ['English', 67]] as [string, number][] },
  { grade: 'Grade 11', percent: 61, subjects: [['Mathematics', 64], ['Physics', 58], ['Chemistry', 61]] as [string, number][] },
  { grade: 'Grade 12', percent: 69, subjects: [['Mathematics', 73], ['Physics', 65], ['Chemistry', 69]] as [string, number][] },
];
function CourseIndexPanel({ rows, wide, onOpenBatch }: { rows: typeof SAMPLE_BATCH_ACTIVITY; wide: boolean; onOpenBatch: (standard: string, batch: string) => void }) {
  const standards = STANDARDS.slice(1).filter((standard) => rows.some((row) => row.standard === standard));
  const standardsKey = standards.join('|');
  const [expandedStandards, setExpandedStandards] = useState<Set<string>>(() => new Set());
  const [selectedBatch, setSelectedBatch] = useState<string | null>(null);
  useEffect(() => setExpandedStandards(new Set()), [wide, standardsKey]);
  return <View style={[styles.panel, styles.courseIndexPanel, !wide ? styles.courseIndexPanelNarrow : null]}>
    <View style={[styles.panelHeader, !wide ? styles.courseIndexHeaderNarrow : null]}><View style={styles.courseIndexHeaderCopy}><Text style={styles.panelTitle}>Course index</Text><Text style={styles.panelSub}>{wide ? 'Standards open into batches · choose a batch for subject detail' : 'Select a batch to view subject progress.'}</Text></View><Text style={styles.indexCount}>{rows.length} {rows.length === 1 ? 'batch' : 'batches'}</Text></View>
    {wide ? <View style={styles.courseColumns}><Text style={styles.courseColumnBatch}>Standard · batch</Text><Text style={styles.courseColumnSubjects}>Subjects</Text><Text style={styles.courseColumnMetric}>Attendance</Text><Text style={styles.courseColumnMetric}>Diaries</Text><Text style={styles.courseColumnMetric}>Progress</Text></View> : null}
    {standards.map((standard) => {
      const group = rows.filter((row) => row.standard === standard);
      const progress = group.length ? Math.round(group.reduce((sum, row) => sum + row.syllabus, 0) / group.length) : 0;
      const expanded = expandedStandards.has(standard);
      return <View key={standard} style={styles.standardGroup}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${expanded ? 'Collapse' : 'Expand'} ${standard} batches`} accessibilityState={{ expanded }} onPress={() => setExpandedStandards((current) => { const next = new Set(current); if (next.has(standard)) next.delete(standard); else next.add(standard); return next; })} style={styles.standardGroupHeader}>
          <View><Text style={styles.standardGroupTitle}>{standard}</Text><Text style={styles.standardGroupMeta}>{group.length} {group.length === 1 ? 'batch' : 'batches'} · syllabus progress</Text></View>
          <View style={styles.standardGroupProgress}><Text style={styles.standardGroupPercent}>{progress}%</Text>{expanded ? <ChevronDown size={15} color="#4E7184" /> : <ChevronRight size={15} color="#4E7184" />}</View>
        </Pressable>
        {expanded ? group.map((row) => {
          const attendance = row.learnersTotal ? Math.round((row.learnersPresent / row.learnersTotal) * 100) : 0;
          const diariesComplete = row.diariesSubmitted === row.diariesTotal;
          const subjects = SAMPLE_SYLLABUS.find((item) => item.grade === row.standard)?.subjects.map(([subject]) => subject).join(' · ') ?? 'Subjects not listed';
          const syllabus = SAMPLE_SYLLABUS.find((item) => item.grade === row.standard);
          const expandedBatch = selectedBatch === `${row.standard}-${row.batch}`;
          return <View key={`${row.standard}-${row.batch}`}><Pressable accessibilityRole="button" accessibilityState={{ expanded: expandedBatch }} accessibilityLabel={`${row.standard}, ${row.batch}: ${attendance}% attendance, ${row.diariesSubmitted} of ${row.diariesTotal} diaries, ${row.syllabus}% syllabus progress. Show subjects.`} onPress={() => setSelectedBatch(expandedBatch ? null : `${row.standard}-${row.batch}`)} style={styles.classIndexRow}>
            <View style={styles.classIndexIdentity}><Text style={styles.classIndexBatch}>{row.batch}</Text><Text style={styles.classIndexSubjects}>{subjects}</Text></View>
            {wide ? <><Text style={styles.classIndexSubjectsWide}>3 subjects</Text><Text style={styles.classIndexValue}>{attendance}%</Text><Text style={[styles.classIndexValue, diariesComplete ? styles.textGreen : styles.textAmber]}>{row.diariesSubmitted}/{row.diariesTotal} {diariesComplete ? 'done' : 'due'}</Text><View style={styles.classIndexProgress}><View style={styles.barTrack}><View style={[styles.barFill, { width: `${row.syllabus}%` }]} /></View><Text style={styles.classIndexValue}>{row.syllabus}%</Text></View></> : <View style={styles.classIndexCompactMeta}><Text style={styles.classIndexMetaText}>{attendance}% attendance</Text><Text style={[styles.classIndexMetaText, diariesComplete ? styles.textGreen : styles.textAmber]}>{row.diariesSubmitted}/{row.diariesTotal} diaries</Text><Text style={styles.classIndexMetaText}>{row.syllabus}% syllabus</Text></View>}
          </Pressable>{expandedBatch ? <View style={styles.classIndexInlineDetail}><Text style={styles.facultySectionTitle}>{row.standard} · {row.batch} syllabus progress</Text>{syllabus?.subjects.map(([subject, percent]) => <View key={subject} style={styles.classIndexSubjectProgress}><View style={styles.subjectProgressHeader}><Text style={styles.teacherName}>{subject}</Text><Text style={styles.gradeCoveragePercent}>{percent}%</Text></View><View style={styles.coverageTrack}><View style={[styles.coverageFill, { width: `${percent}%` }]} /></View></View>)}<Pressable accessibilityRole="button" onPress={() => onOpenBatch(row.standard, row.batch)} style={styles.inlineLink}><Text style={styles.panelFooterText}>Open full syllabus workspace</Text><ArrowRight size={13} color="#091426" /></Pressable></View> : null}</View>;
        }) : null}
      </View>;
    })}
    {rows.length === 0 ? <Text style={styles.emptySearch}>No batches match this scope. Choose a different standard or batch.</Text> : null}
    
  </View>;
}
function SyllabusDetailWorkspace({ selectedGrade, selectedBatch, onSelectGrade }: { selectedGrade: string | null; selectedBatch: string; onSelectGrade: (grade: string | null) => void }) {
  const chosen = SAMPLE_SYLLABUS.find((item) => item.grade === selectedGrade);
  const selectedActivity = SAMPLE_BATCH_ACTIVITY.find((row) => row.standard === selectedGrade && row.batch === selectedBatch);
  const scopeLabel = selectedActivity ? `${selectedActivity.standard} · ${selectedActivity.batch}` : chosen ? chosen.grade : 'All standards and batches';
  const syllabusPercent = selectedActivity?.syllabus ?? chosen?.percent ?? '68%';
  return <View style={styles.panel}>
    <View style={styles.panelHeader}><View><Text style={styles.panelTitle}>{selectedActivity ? `${scopeLabel} syllabus` : chosen ? `${chosen.grade} syllabus` : 'Whole-centre syllabus'}</Text><Text style={styles.panelSub}>Current term · topic coverage by subject</Text></View><Text style={styles.syllabusOverall}>{typeof syllabusPercent === 'number' ? `${syllabusPercent}%` : syllabusPercent}</Text></View>
    <View style={styles.gradeSelector}>{['All grades', ...SAMPLE_SYLLABUS.map((item) => item.grade)].map((grade) => { const active = grade === (chosen?.grade ?? 'All grades'); return <Pressable key={grade} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => onSelectGrade(grade === 'All grades' ? null : grade)} style={[styles.gradeSelectorChip, active ? styles.gradeSelectorChipActive : null]}><Text style={[styles.gradeSelectorText, active ? styles.gradeSelectorTextActive : null]}>{grade}</Text></Pressable>; })}</View>
    {(chosen ? [chosen] : SAMPLE_SYLLABUS).map((gradeRow) => { const subjects = selectedActivity?.subjects ?? gradeRow.subjects; const overall = selectedActivity?.syllabus ?? gradeRow.percent; return <View key={gradeRow.grade} style={styles.syllabusGradeBlock}><View style={styles.syllabusGradeHeading}><Text style={styles.panelTitle}>{gradeRow.grade}</Text><Text style={styles.gradeCoveragePercent}>{overall}% overall</Text></View>{subjects.map(([subject, percent]) => <View key={subject} style={styles.subjectProgressRow}><View style={styles.subjectProgressHeader}><Text style={styles.teacherName}>{subject}</Text><Text style={styles.gradeCoveragePercent}>{percent}%</Text></View><View style={styles.coverageTrack}><View style={[styles.coverageFill, { width: `${percent}%` }]} /></View><Text style={styles.syllabusTopicNote}>Subject coverage</Text></View>)}</View>; })}
    
  </View>;
}

function Sidebar({ active, expanded, reduceMotion, onExpandedChange, onSelect, onExit }: { active: AdminSection; expanded: boolean; reduceMotion: boolean; onExpandedChange: (value: boolean) => void; onSelect: (value: AdminSection) => void; onExit: () => void }) {
  const widthProgress = useRef(new Animated.Value(expanded ? 1 : 0)).current;
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (reduceMotion) { widthProgress.setValue(expanded ? 1 : 0); return; }
    const animation = Animated.timing(widthProgress, { toValue: expanded ? 1 : 0, duration: expanded ? 300 : 260, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [expanded, reduceMotion, widthProgress]);
  const width = widthProgress.interpolate({ inputRange: [0, 1], outputRange: [68, 252] });
  const labelOpacity = widthProgress.interpolate({ inputRange: [0, 0.58, 1], outputRange: [0, 0, 1] });
  const labelWidth = widthProgress.interpolate({ inputRange: [0, 0.68, 1], outputRange: [0, 0, 148] });
  const enter = () => { if (closeTimer.current) clearTimeout(closeTimer.current); onExpandedChange(true); };
  const leave = () => { if (closeTimer.current) clearTimeout(closeTimer.current); closeTimer.current = setTimeout(() => onExpandedChange(false), 150); };
  return <Animated.View onPointerEnter={enter} onPointerLeave={leave} style={[styles.sidebar, { width }]}>
    <View style={styles.brandLockup}><View style={styles.brandMark}><View style={styles.brandMarkCell} /><View style={styles.brandMarkCellTeal} /><View style={styles.brandMarkCellTeal} /><View style={styles.brandMarkCellPaper} /></View><Animated.View pointerEvents={expanded ? 'auto' : 'none'} style={{ width: labelWidth, opacity: labelOpacity, overflow: 'hidden' }}><Text numberOfLines={1} style={styles.brand}>sandyboard</Text></Animated.View></View>
    <Animated.View pointerEvents={expanded ? 'auto' : 'none'} style={[styles.workspaceLabelWrap, { opacity: labelOpacity }]}><Text style={styles.workspaceLabel}>CENTRE WORKSPACE</Text></Animated.View>
    <View style={styles.sideNav}>{NAV_ITEMS.map(({ label, icon: Icon }) => <Pressable key={label} accessibilityRole="button" accessibilityLabel={label === 'Diary' ? 'Diary submissions' : label} accessibilityState={{ selected: active === label }} onPress={() => onSelect(label)} style={[styles.navItem, active === label ? styles.navItemActive : null]}><Icon size={18} color={active === label ? '#FFFFFF' : '#D1DFE7'} /><Animated.View pointerEvents={expanded ? 'auto' : 'none'} style={[styles.navLabelWrap, { width: labelWidth, opacity: labelOpacity }]}><Text numberOfLines={1} style={[styles.navText, active === label ? styles.navTextActive : null]}>{label === 'Diary' ? 'Diary submissions' : label}</Text></Animated.View></Pressable>)}</View>
    <Animated.View pointerEvents={expanded ? 'auto' : 'none'} style={{ opacity: labelOpacity }}><View style={styles.supportCard}><Text style={styles.supportTitle}>Centre team</Text><Text style={styles.supportSub}>Centre operations</Text><View style={styles.supportAvatar}><Text style={styles.avatarText}>CT</Text></View></View></Animated.View>
    <View style={styles.sidebarBottom}><Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={onExit} style={[styles.exitButton, !expanded ? styles.exitButtonCollapsed : null]}><Animated.View style={{ width: labelWidth, opacity: labelOpacity, overflow: 'hidden' }}><Text numberOfLines={1} style={styles.exitText}>Sign out</Text></Animated.View>{!expanded ? <LogOut size={18} color="#D1DFE7" /> : null}</Pressable></View>
  </Animated.View>;
}
function MobileMenu({ active, onSelect }: { active: AdminSection; onSelect: (value: AdminSection) => void }) {
  return <View style={styles.mobileMenu}>{NAV_ITEMS.map(({ label, icon: Icon }) => <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: active === label }} onPress={() => onSelect(label)} style={[styles.navItem, active === label ? styles.navItemActive : null]}><Icon size={18} color={active === label ? '#FFFFFF' : '#D1DFE7'} /><Text style={[styles.navText, active === label ? styles.navTextActive : null]}>{label === 'Diary' ? 'Diary submissions' : label}</Text></Pressable>)}</View>;
}

function MetricCard({ label, value, trend, icon, tone, onPress }: { label: string; value: string; trend: string; icon: React.ReactNode; tone: 'blue' | 'green' | 'amber' | 'rose'; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${value}. ${trend}. Open details.`} onPress={onPress} style={({ pressed }) => [styles.metricCard, pressed ? styles.metricCardPressed : null]}><View style={styles.metricTop}><Text style={styles.metricLabel}>{label}</Text><View style={[styles.metricIcon, tone === 'blue' ? styles.metricBlue : tone === 'green' ? styles.metricGreen : tone === 'amber' ? styles.metricAmber : styles.metricRose]}>{icon}</View></View><Text style={styles.metricValue}>{value}</Text><Text style={styles.metricTrendText}>{trend}</Text></Pressable>;
}

function StatusCount({ label, count, tone }: { label: string; count: string; tone: 'rose' | 'amber' | 'green' }) {
  return <View style={styles.statusCount}><Text style={[styles.statusCountValue, tone === 'rose' ? styles.textRose : tone === 'amber' ? styles.textAmber : styles.textGreen]}>{count}</Text><Text style={styles.statusCountLabel}>{label}</Text></View>;
}

function StatusPill({ status }: { status: 'Absent' | 'On leave' | 'Present' | 'Not marked' }) {
  const tone = status === 'Absent' ? styles.pillRose : status === 'On leave' ? styles.pillAmber : status === 'Not marked' ? styles.pillNeutral : styles.pillGreen;
  return <View style={[styles.statusPill, tone]}><View style={[styles.statusPip, status === 'Absent' ? styles.pipRose : status === 'On leave' ? styles.pipAmber : status === 'Not marked' ? styles.pipNeutral : styles.pipGreen]} /><Text style={[styles.statusText, status === 'Absent' ? styles.textRose : status === 'On leave' ? styles.textAmber : status === 'Not marked' ? styles.textNeutral : styles.textGreen]}>{status}</Text></View>;
}

function SectionPlaceholder({ section, onOpenOverview }: { section: AdminSection; onOpenOverview: () => void }) {
  const descriptions: Record<AdminSection, string> = {
    Overview: '', Faculty: '', Students: 'Student records are organized by grade, batch and guardian.', Diary: 'Daily submissions by class and subject.', Syllabus: 'Confirmed progress by grade and subject.',
    Timetable: 'Class schedules will be editable here after recurrence and conflict rules are finalized.',
    Requests: 'Leave and other requests will show review status, requester updates, and decision history.',
    Fees: 'Balances will separate due amounts, pending verification, and confirmed payments.',
    Announcements: 'Notices will target selected classes and show delivery and read status.',
  };
  return <View style={styles.placeholder}><View style={styles.placeholderIcon}><LayoutDashboard size={22} color={colors.primaryDark} /></View><Text style={styles.placeholderTitle}>{section} records are not connected</Text><Text style={styles.placeholderBody}>{descriptions[section]}</Text><Pressable accessibilityRole="button" onPress={onOpenOverview} style={styles.placeholderLink}><Text style={styles.panelFooterText}>Back to overview</Text><ArrowRight size={15} color={colors.primaryDark} /></Pressable></View>;
}

const styles = StyleSheet.create({
  app: { flex: 1, flexDirection: 'row', backgroundColor: '#F2F6FB' },
  appMobile: { flexDirection: 'column' },
  sidebar: { position: 'absolute', zIndex: 40, left: 0, top: 0, bottom: 0, backgroundColor: '#091426', borderRightWidth: 1, borderRightColor: '#294F70', paddingTop: 28, paddingHorizontal: 10, paddingBottom: 20, shadowColor: '#091426', shadowOffset: { width: 5, height: 0 }, shadowOpacity: 0.16, shadowRadius: 12, elevation: 8 },
  sidebarCollapsed: { width: 68 },
  sidebarExpanded: { width: 252, paddingHorizontal: 17 },
  mainWithRail: { marginLeft: 68 },
  mainWithRailExpanded: { marginLeft: 252 },
  main: { flex: 1, minWidth: 0 },
  content: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 32, gap: 20, maxWidth: 1480, width: '100%', alignSelf: 'center' },
  contentWide: { paddingHorizontal: 32, paddingTop: 28, paddingBottom: 40, gap: 26 },
  brandLockup: { height: 32, flexDirection: 'row', alignItems: 'center', gap: 10 },
  workspaceLabelWrap: { overflow: 'hidden', height: 48 },
  navLabelWrap: { flex: 1, overflow: 'hidden' },
  brandLockupCollapsed: { justifyContent: 'center' },
  brandMark: { width: 25, height: 25, flexDirection: 'row', flexWrap: 'wrap', gap: 3, transform: [{ rotate: '-5deg' }] },
  brandMarkCell: { width: 10, height: 10, borderRadius: 3, backgroundColor: '#F0C66B' },
  brandMarkCellTeal: { width: 10, height: 10, borderRadius: 3, backgroundColor: '#5AB5A4' },
  brandMarkCellPaper: { width: 10, height: 10, borderRadius: 3, backgroundColor: '#D1DFE7' },
  brand: { color: '#FFFFFF', fontSize: 21, fontWeight: '800', letterSpacing: -0.6 },
  workspaceLabel: { color: '#BDD0DC', fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginTop: 34, marginBottom: 12, paddingLeft: 8 },
  sideNav: { gap: 5 },
  navItem: { minHeight: 46, borderRadius: 7, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  navItemCollapsed: { justifyContent: 'center', paddingHorizontal: 0 },
  navItemActive: { backgroundColor: '#214BD8' },
  navText: { flex: 1, color: '#D1DFE7', fontSize: 14, fontWeight: '600' },
  navTextActive: { color: '#FFFFFF', fontWeight: '700' },
  navCount: { width: 23, height: 23, borderRadius: 5, backgroundColor: '#F0C66B', alignItems: 'center', justifyContent: 'center' },
  navCountText: { color: '#4D3B15', fontSize: 12, fontWeight: '800' },
  sidebarBottom: { marginTop: 'auto', gap: 12 },
  supportCard: { backgroundColor: '#234B6D', borderRadius: 7, padding: 13, borderWidth: 1, borderColor: '#426481' },
  supportTitle: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  supportSub: { color: '#D1DFE7', fontSize: 12, marginTop: 4 },
  supportAvatar: { position: 'absolute', right: 12, top: 13, width: 30, height: 30, borderRadius: 6, backgroundColor: '#214BD8', alignItems: 'center', justifyContent: 'center' },
  exitButton: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 8 },
  exitButtonCollapsed: { minHeight: 42, alignItems: 'center', paddingHorizontal: 0 },
  exitText: { color: '#D1DFE7', fontSize: 13, fontWeight: '600' },
  mobileHeader: { height: 60, paddingHorizontal: 19, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E7EAF0', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconButton: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F7F8FB' },
  mobileMenu: { backgroundColor: '#091426', paddingHorizontal: 16, paddingVertical: 9, borderBottomWidth: 1, borderColor: '#294F70' },
  previewBanner: { minHeight: 56, backgroundColor: '#E7EFED', borderColor: '#CADBD6', borderWidth: 1, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 13, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  previewIcon: { width: 31, height: 31, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: '#D5E5E0' },
  previewCopyWrap: { flex: 1, minWidth: 160 },
  previewTitle: { color: '#091426', fontWeight: '800', fontSize: 13 },
  previewCopy: { color: '#345E61', fontSize: 13, marginTop: 2, lineHeight: 19 },
  previewTag: { color: '#091426', fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  topline: { minHeight: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toplineCompact: { alignItems: 'flex-start', flexDirection: 'column', gap: 8 },
  breadcrumb: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  breadcrumbMuted: { color: '#52627A', fontSize: 12 },
  breadcrumbCurrent: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  topRightCompact: { width: '100%', justifyContent: 'space-between' },
  dateBadge: { minHeight: 40, paddingHorizontal: 11, borderRadius: 6, borderWidth: 1, borderColor: '#CFDAD8', backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateText: { color: '#24344D', fontSize: 13, fontWeight: '600' },
  centreName: { color: '#34445C', fontSize: 13, fontWeight: '700' },
  bellButton: { width: 40, height: 40, borderRadius: 6, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CFDAD8', alignItems: 'center', justifyContent: 'center' },
  unreadDot: { position: 'absolute', width: 7, height: 7, right: 8, top: 7, borderRadius: 4, backgroundColor: '#C34F46', borderWidth: 1, borderColor: '#FFFFFF' },
  avatar: { width: 36, height: 36, borderRadius: 6, backgroundColor: '#DCE9E7', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#091426', fontWeight: '800', fontSize: 12 },
  headingRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' },
  headingRowCompact: { alignItems: 'stretch', gap: 12 },
  headingTextWrap: { flex: 1, minWidth: 230, gap: 2 },
  pageTitle: { color: '#0B1C30', fontSize: 34, lineHeight: 42, fontWeight: '700', fontFamily: 'PlusJakartaSans_700Bold', letterSpacing: -0.7 },
  pageSub: { color: '#52627A', fontSize: 15, lineHeight: 22, marginTop: 4 },
  headingActions: { flexDirection: 'row', gap: 9, alignItems: 'center', flexWrap: 'wrap' },
  headingActionsCompact: { width: '100%', alignItems: 'stretch', gap: 8 },
  scopeControl: { position: 'relative', zIndex: 10 },
  scopeControlCompact: { flex: 1, minWidth: 0 },
  filterButton: { minHeight: 48, minWidth: 150, borderRadius: 8, borderWidth: 1, borderColor: '#B8CACB', backgroundColor: '#FFFFFF', paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 7 },
  filterButtonCompact: { minWidth: 0, flex: 1 },
  filterCaption: { color: '#52627A', fontSize: 11, fontWeight: '700' },
  filterLabel: { color: '#091426', fontSize: 13, fontWeight: '700' },
  addButton: { minHeight: 42, backgroundColor: '#091426', borderRadius: 6, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 9 },
  addButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  scopeModalRoot: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 18, backgroundColor: 'rgba(17, 37, 52, 0.38)' },
  scopeModal: { width: '100%', maxWidth: 420, padding: 16, backgroundColor: '#FFFFFF', borderRadius: 14, borderWidth: 1, borderColor: '#CFDAD8', shadowColor: '#091426', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 22, elevation: 10 },
  scopeModalHeader: { minHeight: 56, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  scopeModalTitle: { color: '#0B1C30', fontSize: 18, fontWeight: '800' },
  scopeModalSubtitle: { color: '#52627A', fontSize: 12, marginTop: 4 },
  scopeModalClose: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: '#F2F6FB' },
  scopeModalOption: { minHeight: 48, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 8, borderBottomWidth: 1, borderBottomColor: '#E5ECE9' },
  scopeModalOptionSelected: { backgroundColor: '#EFF4FF' },
  scopeOptionText: { color: '#24344D', fontSize: 14 },
  scopeOptionTextSelected: { color: '#091426', fontWeight: '700' },
  allClassesButton: { minHeight: 42, paddingHorizontal: 10, justifyContent: 'center' },
  allClassesText: { color: '#091426', fontSize: 12, fontWeight: '700' },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, backgroundColor: 'transparent' },
  metricCard: { flexGrow: 1, flexBasis: 205, minWidth: 145, minHeight: 122, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D8E2ED', borderRadius: 12, padding: 16 },
  metricCardPressed: { backgroundColor: '#EFF4FF' },
  metricTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  metricLabel: { flex: 1, minWidth: 0, color: '#52627A', fontSize: 13, lineHeight: 18, fontWeight: '700' },
  metricIcon: { width: 28, height: 28, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  metricBlue: { backgroundColor: '#EFF4FF' }, metricGreen: { backgroundColor: '#E4F0EA' }, metricAmber: { backgroundColor: '#FAF0DA' }, metricRose: { backgroundColor: '#F8E9E6' },
  metricValue: { color: '#0B1C30', fontSize: 25, lineHeight: 32, fontWeight: '800', letterSpacing: -0.4, marginTop: 8 },
  metricTrend: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  metricTrendMark: { width: 16, height: 16, borderRadius: 4, backgroundColor: '#E4F0EA', alignItems: 'center', justifyContent: 'center' },
  metricTrendText: { color: '#52627A', fontSize: 12, lineHeight: 18, fontWeight: '600', marginTop: 3 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 2 },
  sectionTitle: { color: '#2B3730', fontSize: 18, fontWeight: '800', letterSpacing: -0.35 },
  sectionSub: { color: '#778179', fontSize: 12, marginTop: 4 },
  textLink: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 4 },
  textLinkText: { color: colors.primaryDark, fontSize: 12, fontWeight: '700' },
  contentGrid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', gap: 16 },
  panel: { flexGrow: 1, flexBasis: 410, minWidth: 270, backgroundColor: '#FFFFFF', borderRadius: 14, borderWidth: 1, borderColor: '#D8E2ED', padding: 20, gap: 10 },
  indexLayout: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 18 },
  courseIndexPanel: { flexBasis: 650, paddingHorizontal: 0, paddingTop: 0, paddingBottom: 12 },
  courseIndexPanelNarrow: { flexBasis: '100%', minWidth: 0, width: '100%' },
  courseIndexHeaderNarrow: { minHeight: 0, paddingHorizontal: 17, paddingVertical: 14, alignItems: 'flex-start' },
  courseIndexHeaderCopy: { flex: 1, minWidth: 0 },
  attentionMobileAction: { minHeight: 58, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, backgroundColor: '#FAF0DA', borderWidth: 1, borderColor: '#E6D2A8', borderRadius: 7 },
  attentionMobileCopy: { flex: 1 },
  attentionMobileTitle: { color: '#091426', fontSize: 14, fontWeight: '800' },
  attentionMobileMeta: { color: '#815712', fontSize: 12, lineHeight: 17, marginTop: 3 },
  indexCount: { color: '#214BD8', fontSize: 13, fontWeight: '800' },
  courseColumns: { minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 17, backgroundColor: '#EFF4FF', borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#C5D3E5' },
  courseColumnBatch: { flex: 1.4, color: '#34445C', fontSize: 11, fontWeight: '700' },
  courseColumnSubjects: { flex: 0.7, color: '#34445C', fontSize: 11, fontWeight: '700' },
  courseColumnMetric: { width: 72, color: '#34445C', fontSize: 11, fontWeight: '700', textAlign: 'right' },
  standardGroup: { borderBottomWidth: 1, borderBottomColor: '#C5D3E5' },
  standardGroupHeader: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 17, backgroundColor: '#F3F6F4' },
  standardGroupTitle: { color: '#091426', fontSize: 15, fontWeight: '800' },
  standardGroupMeta: { color: '#52627A', fontSize: 12, marginTop: 2 },
  standardGroupProgress: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  standardGroupPercent: { color: '#214BD8', fontSize: 14, fontWeight: '800' },
  classIndexRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingHorizontal: 17, paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#E7ECE9' },
  classIndexIdentity: { flex: 1.4, minWidth: 140 },
  classIndexBatch: { color: '#1C3B52', fontSize: 14, fontWeight: '700' },
  classIndexSubjects: { color: '#52627A', fontSize: 12, marginTop: 3 },
  classIndexSubjectsWide: { flex: 0.7, color: '#52627A', fontSize: 12 },
  classIndexValue: { width: 72, color: '#24344D', fontSize: 13, fontWeight: '700', textAlign: 'right' },
  classIndexProgress: { width: 82, flexDirection: 'row', alignItems: 'center', gap: 5 },
  classIndexInlineDetail: { paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#F2F6FB', borderTopWidth: 1, borderColor: '#C5D3E5' },
  classIndexSubjectProgress: { paddingVertical: 7 },
  classIndexCompactMeta: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingLeft: 1 },
  classIndexMetaText: { color: '#52627A', fontSize: 12, fontWeight: '600' },
  panelHeader: { minHeight: 0, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingBottom: 10 },
  panelTitle: { color: '#0B1C30', fontSize: 19, lineHeight: 27, fontWeight: '700', fontFamily: 'PlusJakartaSans_700Bold' },
  panelSub: { color: '#52627A', fontSize: 14, marginTop: 4, lineHeight: 21, fontFamily: 'PlusJakartaSans_400Regular' },
  roundLink: { width: 31, height: 31, borderRadius: 10, backgroundColor: '#F5F6FA', alignItems: 'center', justifyContent: 'center' },
  attendanceSummary: { flexDirection: 'row', paddingVertical: 14 },
  statusCount: { flex: 1, alignItems: 'center', borderRightWidth: 1, borderColor: '#C5D3E5' },
  statusCountValue: { fontSize: 21, fontWeight: '800' },
  statusCountLabel: { color: '#52627A', fontSize: 12, marginTop: 3 },
  textRose: { color: '#A5473E' }, textAmber: { color: '#815712' }, textGreen: { color: '#24664F' }, textNeutral: { color: '#34445C' },
  divider: { height: 1, backgroundColor: '#C5D3E5' },
  teacherRow: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: 1, borderBottomColor: '#E1E8E5' },
  personAvatar: { width: 36, height: 36, borderRadius: 6, backgroundColor: '#EFF4FF', alignItems: 'center', justifyContent: 'center' },
  avatarRose: { backgroundColor: '#F8E9E6' }, avatarAmber: { backgroundColor: '#FAF0DA' }, avatarGreen: { backgroundColor: '#E4F0EA' }, avatarBlue: { backgroundColor: '#EFF4FF' },
  personInitial: { color: '#091426', fontSize: 12, fontWeight: '800' },
  teacherIdentity: { flex: 1, minWidth: 0 },
  teacherName: { color: '#1C3B52', fontSize: 15, lineHeight: 21, fontWeight: '700', fontFamily: 'PlusJakartaSans_700Bold' },
  teacherMeta: { color: '#52627A', fontSize: 13, marginTop: 4, lineHeight: 19, fontFamily: 'PlusJakartaSans_400Regular' },
  teacherRight: { minWidth: 76, alignItems: 'flex-end', gap: 4 },
  statusPill: { paddingHorizontal: 8, minHeight: 25, borderRadius: 4, flexDirection: 'row', alignItems: 'center', gap: 5 },
  pillRose: { backgroundColor: '#F8E9E6' }, pillAmber: { backgroundColor: '#FAF0DA' }, pillGreen: { backgroundColor: '#E4F0EA' }, pillNeutral: { backgroundColor: '#EFF4FF' },
  statusPip: { width: 6, height: 6, borderRadius: 3 }, pipRose: { backgroundColor: '#A5473E' }, pipAmber: { backgroundColor: '#815712' }, pipGreen: { backgroundColor: '#24664F' }, pipNeutral: { backgroundColor: '#34445C' },
  statusText: { fontSize: 11, fontWeight: '800' },
  diaryMeta: { color: '#52627A', fontSize: 11 },
  panelFooter: { minHeight: 39, marginTop: 7, flexDirection: 'row', alignItems: 'center', gap: 6 },
  panelFooterText: { color: '#091426', fontSize: 13, fontWeight: '700' },
  chartLegend: { flexDirection: 'row', alignItems: 'center', gap: 13, marginTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDotBlue: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary },
  legendDotGray: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#E8EBF1' },
  legendText: { color: '#52627A', fontSize: 12 },
  chartTotal: { color: '#24344D', marginLeft: 'auto', fontWeight: '800', fontSize: 12 },
  barList: { gap: 17, paddingVertical: 22 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barLabel: { width: 74, color: '#34445C', fontSize: 12, fontWeight: '600' },
  barTrack: { height: 7, flex: 1, borderRadius: 3, backgroundColor: '#DDE7E4', overflow: 'hidden' },
  barFill: { height: 7, borderRadius: 3, backgroundColor: '#214BD8' },
  barValue: { width: 42, textAlign: 'right', color: '#34445C', fontSize: 12, fontWeight: '700' },
  insightBox: { minHeight: 40, borderRadius: 5, backgroundColor: '#FAF0DA', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 11, gap: 8 },
  insightText: { color: '#684A12', fontSize: 12, fontWeight: '600' },
  bottomGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 15 },
  countPill: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 4, backgroundColor: '#FAF0DA' },
  countPillText: { color: '#815712', fontSize: 12, fontWeight: '800' },
  requestRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: '#E1E8E5' },
  requestIcon: { width: 35, height: 35, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  requestIconAmber: { backgroundColor: '#FAF0DA' }, requestIconBlue: { backgroundColor: '#EFF4FF' }, requestIconRose: { backgroundColor: '#F8E9E6' },
  requestText: { flex: 1, minWidth: 0 }, requestTitle: { color: '#1C3B52', fontSize: 14, fontWeight: '700' }, requestMeta: { color: '#52627A', fontSize: 12, lineHeight: 17, marginTop: 3 },
  syllabusPanel: { flexBasis: 300 },
  gradeCoverageList: { gap: 10, marginTop: 13 },
  gradeCoverageRow: { minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 8 },
  gradeCoveragePercent: { color: '#34445C', fontSize: 12, fontWeight: '800' },
  syllabusOverall: { color: '#091426', fontSize: 23, fontWeight: '800' },
  gradeSelector: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginVertical: 12 },
  gradeSelectorChip: { minHeight: 38, borderRadius: 5, borderWidth: 1, borderColor: '#B8CACB', backgroundColor: '#FFFFFF', paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  gradeSelectorChipActive: { backgroundColor: '#091426', borderColor: '#091426' },
  gradeSelectorText: { color: '#34445C', fontSize: 13, fontWeight: '700' },
  gradeSelectorTextActive: { color: '#FFFFFF' },
  syllabusGradeBlock: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#EEF0F3' },
  syllabusGradeHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  subjectProgressRow: { paddingVertical: 9 },
  subjectProgressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  syllabusTopicNote: { color: '#52627A', fontSize: 12, marginTop: 5 },
  coverageTop: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 12 },
  coveragePercent: { color: '#2F3C34', fontSize: 34, fontWeight: '800', letterSpacing: -1 },
  coverageTrend: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  coverageTrendText: { color: '#6E7B72', fontSize: 10, fontWeight: '600' },
  coverageTrack: { height: 9, borderRadius: 5, backgroundColor: '#ECEEF3', marginTop: 12, overflow: 'hidden' },
  coverageFill: { width: '68%', height: 9, borderRadius: 5, backgroundColor: '#337C59' },
  coverageFoot: { color: '#78827A', fontSize: 10, lineHeight: 15, marginTop: 9 },
  searchBox: { minHeight: 46, borderRadius: 5, borderWidth: 1, borderColor: '#B8CACB', backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 9, marginVertical: 10 },
  searchBoxFocused: { borderColor: '#344FC2', backgroundColor: '#FFFFFF' },
  searchInput: { flex: 1, minHeight: 44, color: '#0B1C30', fontSize: 14, outlineStyle: 'none' as never },
  summaryStrip: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#C5D3E5', backgroundColor: 'transparent', paddingVertical: 14, marginVertical: 8 },
  summaryItem: { flex: 1, minWidth: 100, alignItems: 'flex-start', paddingHorizontal: 14 },
  summaryValue: { color: '#091426', fontSize: 19, fontWeight: '800', fontVariant: ['tabular-nums'] },
  summaryLabel: { color: '#52627A', fontSize: 12, marginTop: 4, textAlign: 'left' },
  workspaceStack: { gap: 14 },
  facultyHero: { backgroundColor: '#091426', borderRadius: 16, padding: 22, gap: 16, overflow: 'hidden' },
  facultyHeroTop: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  facultyHeroMark: { width: 44, height: 44, borderRadius: 13, backgroundColor: '#214BD8', alignItems: 'center', justifyContent: 'center' },
  facultyHeroCopy: { flex: 1, minWidth: 0 },
  facultyHeroTitle: { color: '#FFFFFF', fontSize: 26, lineHeight: 32, fontWeight: '800', letterSpacing: -0.45 },
  facultyHeroSubtitle: { color: '#DBE6ED', fontSize: 12, lineHeight: 18, marginTop: 3 },
  facultyHeroStats: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, borderTopColor: '#496883', paddingTop: 13 },
  facultyHeroStat: { flex: 1, minWidth: 100, borderRightWidth: 1, borderRightColor: '#496883', paddingHorizontal: 12 },
  facultyHeroStatLast: { flex: 1, minWidth: 100, paddingHorizontal: 12 },
  facultyHeroValue: { color: '#FFFFFF', fontSize: 22, lineHeight: 27, fontWeight: '800', fontVariant: ['tabular-nums'] },
  facultyHeroLabel: { color: '#D1DFE7', fontSize: 11, lineHeight: 16, marginTop: 2 },
  facultyGrid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 13 },
  facultySection: { flexGrow: 1, flexBasis: 405, minWidth: 285, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C5D3E5', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 7 },
  facultySectionHeader: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 10, paddingHorizontal: 3 },
  facultySectionHeaderOpen: { backgroundColor: '#F1F5F7' },
  facultySectionPressed: { backgroundColor: '#F1F5F7' },
  facultySectionIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#EFF4FF', alignItems: 'center', justifyContent: 'center' },
  facultyIconTeal: { backgroundColor: '#E5EEFF' },
  facultyIconAmber: { backgroundColor: '#FAF0DA' },
  facultyIconBlue: { backgroundColor: '#D8E2FF' },
  facultyIconRose: { backgroundColor: '#F8EAE6' },
  facultySectionTitle: { color: '#0B1C30', fontSize: 16, fontWeight: '800', letterSpacing: -0.15 },
  facultySectionSummary: { color: '#52627A', fontSize: 12, lineHeight: 17, marginTop: 3 },
  facultySectionPreview: { gap: 0, paddingBottom: 5 },
  facultyPreviewRow: { minHeight: 48, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#DCE5F0' },
  facultyPreviewDetailRow: { minHeight: 54, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#DCE5F0' },
  facultyExpandedDetail: { paddingTop: 8, paddingBottom: 10, borderTopWidth: 1, borderTopColor: '#DCE5F0' },
  facultyCoveragePreview: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#DCE5F0' },
  facultySubjectDetail: { paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#DCE5F0' },
  facultyRequestDetail: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, paddingVertical: 10 },
  expandedNote: { color: '#52627A', fontSize: 12, lineHeight: 18 },
  chevronExpanded: { transform: [{ rotate: '180deg' }] },
  studentTodayBand: { minHeight: 92, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 18, backgroundColor: '#EFF4FF', borderWidth: 1, borderColor: '#C5D3E5', borderRadius: 14, paddingHorizontal: 18, paddingVertical: 15 },
  studentTodayHeading: { flexGrow: 1, flexBasis: 185 },
  studentTodayTitle: { color: '#0B1C30', fontSize: 16, lineHeight: 21, fontWeight: '800' },
  studentTodayScope: { color: '#52627A', fontSize: 12, lineHeight: 17, marginTop: 4 },
  studentTodayCounts: { flexDirection: 'row', alignItems: 'center', flexGrow: 1, flexBasis: 210 },
  studentTodayCount: { flex: 1, alignItems: 'center', borderRightWidth: 1, borderRightColor: '#C8D7D3', paddingHorizontal: 8 },
  studentTodayCountLast: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  studentTodayValue: { fontSize: 20, lineHeight: 24, fontWeight: '800', fontVariant: ['tabular-nums'] },
  studentTodayLabel: { color: '#52627A', fontSize: 11, lineHeight: 16, marginTop: 2 },
  studentAddAction: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: '#091426', borderRadius: 7, paddingHorizontal: 15 },
  studentAddActionText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  studentRosterPanel: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C5D3E5', borderRadius: 14, padding: 18 },
  studentDirectoryLayout: { gap: 16 },
  studentDirectoryLayoutWide: { flexDirection: 'row', alignItems: 'flex-start' },
  studentDirectoryList: { minWidth: 0 },
  studentDirectoryListWide: { flex: 1 },
  studentProfileSide: { minWidth: 0 },
  studentProfileSideWide: { width: 470, flexShrink: 0 },
  studentProfileCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D8E2ED', borderRadius: 14, padding: 20, gap: 17 },
  studentProfileHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#E1E8F0' },
  studentProfileIdentity: { flex: 1, minWidth: 0, gap: 7 },
  studentProfileName: { color: '#0B1C30', fontSize: 23, lineHeight: 29, fontWeight: '800', fontFamily: 'PlusJakartaSans_700Bold' },
  studentProfileAttendance: { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 14, borderRadius: 12, backgroundColor: '#EFF4FF' },
  studentProfileAttendanceValue: { color: '#214BD8', fontSize: 29, lineHeight: 34, fontWeight: '800', fontVariant: ['tabular-nums'] },
  studentProfileAttendanceCopy: { flex: 1, minWidth: 0, gap: 3 },
  studentProfileSection: { gap: 9, paddingTop: 2 },
  studentProfileEmpty: { minHeight: 250, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24, borderRadius: 14, borderWidth: 1, borderColor: '#D8E2ED', backgroundColor: '#FFFFFF' },
  studentDirectoryRow: { minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 8, borderTopWidth: 1, borderTopColor: '#E1E8F0', borderRadius: 8 },
  studentDirectoryRowSelected: { backgroundColor: '#EFF4FF' },
  showMoreStudents: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 8, borderTopWidth: 1, borderTopColor: '#E1E8F0' },
  personPortrait: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#DCE7F5' },
  personPortraitFallback: { color: '#214BD8', fontSize: 14, fontWeight: '800' },
  studentFilterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, padding: 4, marginBottom: 9, alignSelf: 'flex-start', borderRadius: 9, backgroundColor: '#F0F4F6' },
  studentFilterTabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 }, studentFilterCaption: { color: '#52627A', fontSize: 10, letterSpacing: 0.55, fontWeight: '800', marginTop: 4 }, studentAssessmentFilters: { gap: 8, marginTop: 12, marginBottom: 10 },
  facultyWorkspaceTabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 6, backgroundColor: '#E6ECF5', borderRadius: 12 },
  facultyWorkspaceTab: { flexGrow: 1, flexBasis: 150, minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 9, paddingHorizontal: 14 }, facultyWorkspaceTabActive: { backgroundColor: '#214BD8' }, facultyWorkspaceTabText: { color: '#34445C', fontSize: 14, fontWeight: '700' }, facultyWorkspaceTabTextActive: { color: '#FFFFFF' }, facultyWorkspaceTabCount: { color: '#52627A', fontSize: 12, fontWeight: '800' },
  facultyHistoryRow: { minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#DCE5F0' }, facultyHistoryNumbers: { minWidth: 95, alignItems: 'flex-end', gap: 4 }, facultyHistoryPresent: { color: '#176B4C', fontSize: 12, fontWeight: '700' }, facultyHistoryAbsent: { color: '#A5473E', fontSize: 12, fontWeight: '700' }, facultyEmptyHistory: { padding: 18, backgroundColor: '#EFF4FF', borderRadius: 12, gap: 5 }, facultyDiaryRow: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: '#DCE5F0', borderRadius: 8 },

  studentFilter: { minHeight: 48, justifyContent: 'center', borderRadius: 6, backgroundColor: 'transparent', paddingHorizontal: 12 },
  studentFilterActive: { backgroundColor: '#091426' },
  studentFilterText: { color: '#34445C', fontSize: 12, fontWeight: '700' },
  studentRecordGroup: { borderTopWidth: 1, borderTopColor: '#DCE5F0' },
  studentFilterTextActive: { color: '#FFFFFF' },
  studentClassGroup: { borderTopWidth: 1, borderTopColor: '#C5D3E5', marginTop: 8 },
  studentClassHeading: { minHeight: 43, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 8, paddingTop: 6 },
  studentClassTitle: { color: '#0B1C30', fontSize: 13, fontWeight: '800' },
  studentClassCount: { color: '#52627A', fontSize: 11, fontWeight: '700' },
  studentRecordRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 8, paddingVertical: 9, borderRadius: 8 },
  studentRecordSelected: { backgroundColor: '#EFF4F7' },
  studentRecordPressed: { backgroundColor: '#F2F6FA' },
  studentRecordDetail: { marginLeft: 52, padding: 14, marginBottom: 10, borderRadius: 12, backgroundColor: '#EFF4F7', gap: 10 },
  studentResetAction: { minHeight: 40, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, paddingHorizontal: 8, marginTop: -2 },
  studentResetText: { color: '#091426', fontSize: 12, fontWeight: '700' },
  studentClassTools: { paddingHorizontal: 2, paddingTop: 3 },
  studentClassToolsTitle: { color: '#0B1C30', fontSize: 15, fontWeight: '800', marginBottom: 4 },
  studentClassToolsLinks: { borderTopWidth: 1, borderTopColor: '#C5D3E5' },
  studentClassTool: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: 1, borderBottomColor: '#C5D3E5', paddingHorizontal: 5 },
  studentClassToolText: { flex: 1, color: '#24344D', fontSize: 13, fontWeight: '700' },
  studentDetailFact: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  studentDetailLabel: { color: '#52627A', fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  studentDetailValue: { color: '#0B1C30', fontSize: 13, fontWeight: '700', textAlign: 'right' },
  studentBatchRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: 1, borderTopColor: '#DCE5F0', paddingVertical: 10 },
  studentBatchMetric: { width: 94, alignItems: 'flex-end', gap: 4 },
  studentRelatedViews: { padding: 17, borderRadius: 14, backgroundColor: '#EFF4FF', gap: 5 },
  studentRelatedActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  studentRelatedAction: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#CFDDD9', borderRadius: 10, backgroundColor: '#FFFFFF', paddingHorizontal: 12 },
  studentRelatedPressed: { backgroundColor: '#F0F4F6' },
  studentRelatedText: { color: '#091426', fontSize: 12, fontWeight: '700' },
  enrollmentForm: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C5D3E5', borderRadius: 12, padding: 17, gap: 4 },
  enrollmentError: { color: '#A5473E', fontSize: 12, lineHeight: 17, marginTop: 2 },
  detailHeadingCopy: { flex: 1, minWidth: 180 },
  detailScope: { color: '#34445C', fontSize: 11, fontWeight: '700', textAlign: 'right' },
  diaryStatusBlock: { alignItems: 'flex-end', gap: 5 },
  inlineLink: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5 },
  coverageGradeRow: { paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#DCE5F0' },
  coverageGradeHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  subjectPercentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 9 },
  subjectPercent: { color: '#34445C', backgroundColor: '#F1F5F7', borderRadius: 99, paddingHorizontal: 9, paddingVertical: 5, fontSize: 11, fontWeight: '700' },
  facultyFooterAction: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 8 },
  facultyRequestActions: { flex: 1, minWidth: 230, gap: 8 },
  requestDecisionActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  requestAskButton: { minHeight: 40, alignSelf: 'flex-start', paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#EFF4FF', justifyContent: 'center' },
  requestAskText: { color: '#091426', fontSize: 12, fontWeight: '800' },
  facultyQuestionRow: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingTop: 8 },
  requestActionArea: { gap: 10 },
  questionSentBadge: { color: '#815712', backgroundColor: '#FAF0DA', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 7, fontSize: 12, fontWeight: '800' },
  disabledAction: { opacity: 0.45 },
  diaryState: { fontSize: 10, fontWeight: '800' },
  diaryGradeRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 12, rowGap: 3, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#E8EEEB' },
  diaryGradeIdentity: { width: 98 }, diaryGradeProgress: { flexGrow: 1, flexBasis: 110 }, diaryGradeCount: { width: 48, color: '#236A65', fontSize: 14, textAlign: 'right', fontWeight: '800', fontVariant: ['tabular-nums'] }, diaryGradeTotal: { color: '#71817B', fontSize: 12, fontWeight: '600' }, diaryGradeCaption: { width: 70, color: '#52627A', fontSize: 11, fontWeight: '700', textAlign: 'right' },
  diaryOverviewHero: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 20, backgroundColor: '#EFF4FF', borderWidth: 1, borderColor: '#C5D3E5', borderRadius: 14, padding: 20 }, diaryOverviewCopy: { flex: 1, minWidth: 220, maxWidth: 620, gap: 5 }, diaryOverviewTitle: { color: '#091426', fontSize: 25, lineHeight: 31, fontWeight: '800', letterSpacing: -0.35 }, diaryOverviewSub: { color: '#34445C', fontSize: 14, lineHeight: 21 }, diaryOverviewStats: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingVertical: 7 }, diaryOverviewStat: { minWidth: 82, alignItems: 'center', gap: 3 }, diaryOverviewNumber: { color: '#091426', fontSize: 25, lineHeight: 29, fontWeight: '800', fontVariant: ['tabular-nums'] }, diaryOverviewStatLabel: { color: '#52627A', fontSize: 12, fontWeight: '700' }, diaryStatDivider: { width: 1, height: 38, backgroundColor: '#C4D3CF' },
  diaryToolbar: { gap: 10, marginTop: 13, marginBottom: 10 }, diaryListGroup: { marginTop: 13 }, diaryListGroupHeading: { minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#DCE5E1', marginBottom: 2 }, diaryListGroupTitle: { color: '#0B1C30', fontSize: 14, fontWeight: '800' }, diaryListGroupCount: { color: '#52627A', fontSize: 12, fontWeight: '800' }, diarySubmissionRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 8, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#E8EEEB', borderRadius: 7 }, diarySubmissionSelected: { backgroundColor: '#EFF4F7' }, diarySubmissionMarker: { width: 10, height: 10, borderRadius: 5 }, diaryMarkerPublished: { backgroundColor: '#328060' }, diaryMarkerPending: { backgroundColor: '#B45047' }, diarySubmissionIdentity: { flex: 1, minWidth: 0, gap: 3 }, diarySubmissionSubject: { color: '#0B1C30', fontSize: 14, lineHeight: 19, fontWeight: '800' }, diarySubmissionMeta: { color: '#52627A', fontSize: 12, lineHeight: 17 }, diarySubmissionState: { minWidth: 92, alignItems: 'flex-end', gap: 3 }, diarySubmissionStatus: { fontSize: 12, fontWeight: '800' }, diarySubmissionTime: { color: '#60736D', fontSize: 11 }, diaryScopeTag: { color: '#236A65', backgroundColor: '#E4F0EA', borderRadius: 5, paddingHorizontal: 10, paddingVertical: 6, fontSize: 10, fontWeight: '800', overflow: 'hidden' }, diaryHint: { flexDirection: 'row', alignItems: 'center', gap: 9, padding: 13, borderRadius: 8, backgroundColor: '#EDF3F3' }, diaryHintText: { flex: 1, color: '#34445C', fontSize: 13, lineHeight: 19 },
  tabBarItem: { flex: 1, justifyContent: 'center' },
  smallAction: { minHeight: 40, borderRadius: 5, backgroundColor: '#EFF4FF', borderWidth: 1, borderColor: '#CADBD6', paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  smallActionText: { color: '#091426', fontSize: 12, fontWeight: '800' },
  workspaceFootnote: { color: '#52627A', fontSize: 12, lineHeight: 18, marginTop: 13 },
  dayPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginVertical: 10 },
  dayChip: { minWidth: 52, minHeight: 40, borderRadius: 5, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#B8CACB', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  dayChipSelected: { backgroundColor: '#091426', borderColor: '#091426' },
  dayChipText: { color: '#34445C', fontSize: 13, fontWeight: '700' },
  dayChipTextSelected: { color: '#FFFFFF' },
  scheduleRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: '#F0F1F3' },
  scheduleTime: { minWidth: 110, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 4, backgroundColor: '#EFF4FF' },
  scheduleTimeText: { color: '#24344D', fontSize: 12, fontWeight: '700' },
  scheduleMain: { flex: 1 },
  scheduleEditor: { gap: 9, padding: 15, marginTop: 12, backgroundColor: '#F1F5F3', borderWidth: 1, borderColor: '#C5D3E5', borderRadius: 9 },
  workflowCard: { borderBottomWidth: 1, borderColor: '#C5D3E5', backgroundColor: 'transparent', paddingVertical: 15, paddingHorizontal: 0, marginTop: 0, gap: 10 },
  decisionBadge: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 5 },
  decisionApproved: { backgroundColor: '#E4F0EA' }, decisionDeclined: { backgroundColor: '#F8E9E6' },
  decisionBadgeText: { fontSize: 12, fontWeight: '800' },
  questionBox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 9 },
  questionInput: { minHeight: 44, flex: 1, borderRadius: 5, borderWidth: 1, borderColor: '#B8CACB', backgroundColor: '#FFFFFF', color: '#0B1C30', fontSize: 14, paddingHorizontal: 10, outlineStyle: 'none' as never },
  queueStatus: { color: '#684A12', backgroundColor: '#FAF0DA', overflow: 'hidden', borderRadius: 4, paddingVertical: 6, paddingHorizontal: 9, fontSize: 11, fontWeight: '800' },
  inlineActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  approveAction: { minHeight: 40, paddingHorizontal: 13, borderRadius: 5, backgroundColor: '#E4F0EA', justifyContent: 'center' },
  approveText: { color: '#24664F', fontSize: 12, fontWeight: '800' },
  rejectAction: { minHeight: 40, paddingHorizontal: 13, borderRadius: 5, backgroundColor: '#F8E9E6', justifyContent: 'center' },
  rejectText: { color: '#A5473E', fontSize: 12, fontWeight: '800' },
  neutralAction: { minHeight: 40, paddingHorizontal: 13, borderRadius: 5, backgroundColor: '#EFF4FF', justifyContent: 'center' },
  neutralActionText: { color: '#24344D', fontSize: 12, fontWeight: '800' },
  feeRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: '#C5D3E5' },
  feeAmount: { color: '#0B1C30', fontSize: 14, fontWeight: '800' },
  feeRecoveryCard: { borderBottomWidth: 1, borderColor: '#C5D3E5', paddingVertical: 15, marginTop: 0 },
  feeMetaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 9 },
  feeMetaItem: { flexGrow: 1, flexBasis: 145, backgroundColor: 'transparent', borderRadius: 0, paddingVertical: 7, paddingHorizontal: 0 },
  feeMetaLabel: { color: '#52627A', fontSize: 11, letterSpacing: 0.3, fontWeight: '800' },
  feeMetaValue: { color: '#24344D', fontSize: 13, lineHeight: 18, fontWeight: '600', marginTop: 4 },
  feeState: { borderRadius: 4, paddingVertical: 6, paddingHorizontal: 9, overflow: 'hidden', fontSize: 11, fontWeight: '800' },
  feeStateOverdue: { color: '#A5473E', backgroundColor: '#F8E9E6' },
  feeStatePending: { color: '#815712', backgroundColor: '#FAF0DA' },
  feeStateDue: { color: '#091426', backgroundColor: '#EFF4FF' },
  recoveryToggle: { minWidth: 76, minHeight: 38, borderRadius: 5, backgroundColor: '#EFF4FF', paddingHorizontal: 11, alignItems: 'center', justifyContent: 'center' },
  recoveryToggleOn: { backgroundColor: '#E4F0EA' },
  recoveryToggleText: { color: '#24344D', fontSize: 11, fontWeight: '800', letterSpacing: 0.3 },
  facultyDirectoryHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14, paddingBottom: 4 },
  facultyDirectoryHeadingCopy: { flex: 1, minWidth: 200 },
  addFacultyButton: { minHeight: 44, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#BFCDE0', backgroundColor: '#FFFFFF', borderRadius: 9, paddingHorizontal: 13 },
  addFacultyButtonText: { color: '#214BD8', fontSize: 13, fontWeight: '800' },
  facultyRequestQueue: { paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#FFF9EA', borderWidth: 1, borderColor: '#E9D5A6', borderRadius: 12 },
  facultyRequestQueueHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 4 },
  facultyRequestQueueRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#EADCB9' },
  facultyRequestQueueCopy: { flex: 1, minWidth: 0 },
  facultyDirectory: { gap: 10 },
  teacherProfile: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C5D3E5', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 5 },
  teacherProfileHeader: { minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  teacherProfileState: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  teacherQuickFacts: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, paddingLeft: 64, paddingBottom: 12 },
  teacherQuickFact: { color: '#34445C', fontSize: 12, fontWeight: '700', backgroundColor: '#F1F5F7', borderRadius: 7, paddingHorizontal: 9, paddingVertical: 6 },
  teacherQuickFactPending: { color: '#815712', backgroundColor: '#FAF0DA' },
  teacherProfileDetail: { paddingTop: 12, paddingBottom: 10, paddingLeft: 52, gap: 12, borderTopWidth: 1, borderTopColor: '#E3E9EC' },
  teacherSubjectCard: { paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#DCE5F0', gap: 6 },
  teacherAlert: { backgroundColor: '#FAF0DA', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  teacherAlertText: { color: '#815712', fontSize: 12, fontWeight: '700' },
  teacherDetailColumns: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  teacherDetailPane: { flexGrow: 1, flexBasis: 220, gap: 6, padding: 10, backgroundColor: '#F6F8F9', borderRadius: 7 },
  dialogBackdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18, backgroundColor: 'rgba(17, 37, 52, 0.42)' },
  diaryDialog: { width: '100%', maxWidth: 680, maxHeight: '88%', backgroundColor: '#F6F8F9', borderRadius: 14, padding: 18, borderWidth: 1, borderColor: '#C5D3E5' },
  teacherProfileDialog: { width: '100%', maxWidth: 920, maxHeight: '92%', backgroundColor: '#F6F8F9', borderRadius: 14, padding: 22, borderWidth: 1, borderColor: '#C5D3E5' }, teacherProfileModalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#DCE5E1' }, teacherProfileModalIdentity: { flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1, minWidth: 0 }, teacherProfileLargeAvatar: { width: 54, height: 54, borderRadius: 12 }, teacherProfileModalActions: { flexDirection: 'row', alignItems: 'center', gap: 10 }, teacherProfileModalTitle: { color: '#091426', fontSize: 25, lineHeight: 31, fontWeight: '800' }, teacherProfileModalScroll: { flexGrow: 0, marginTop: 14 }, teacherProfileModalContent: { gap: 16, paddingBottom: 8 }, teacherProfileStats: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 8, paddingVertical: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DCE5E1', borderRadius: 9 }, teacherProfileStat: { flexGrow: 1, flexBasis: 130, minHeight: 62, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 8, borderRightWidth: 1, borderRightColor: '#E3E9EC', gap: 3 }, teacherProfileStatLast: { borderRightWidth: 0 }, teacherProfileStatValue: { color: '#091426', fontSize: 23, lineHeight: 27, fontWeight: '800', fontVariant: ['tabular-nums'] }, teacherProfileStatLabel: { color: '#52627A', fontSize: 12, fontWeight: '700' }, teacherProfileModalSection: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DCE5E1', borderRadius: 10, padding: 16, gap: 10 }, teacherProfileSectionTitle: { color: '#0B1C30', fontSize: 16, lineHeight: 21, fontWeight: '800' }, teacherProfileModalColumns: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', gap: 12 }, profileNoteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, paddingVertical: 5 }, profileNoteText: { flex: 1, color: '#344D49', fontSize: 13, lineHeight: 20 }, profileRequestCard: { gap: 7, padding: 12, borderRadius: 8, backgroundColor: '#F6F8F9' },
  diaryDialogContent: { gap: 12, paddingBottom: 6 },
  parentDiaryEntry: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C5D3E5', borderRadius: 10, padding: 16, gap: 9 },
  parentDiaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, borderBottomWidth: 1, borderColor: '#C5D3E5', paddingBottom: 10 },
  diaryClassLabel: { color: '#091426', fontSize: 12, lineHeight: 17, fontWeight: '800', letterSpacing: 0.25 },
  diaryPublishedBadge: { color: '#24664F', backgroundColor: '#E4F0EA', borderRadius: 5, paddingHorizontal: 8, paddingVertical: 5, fontSize: 10, fontWeight: '800' },
  diarySectionLabel: { color: '#52627A', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  diaryBody: { color: '#24344D', fontSize: 14, lineHeight: 21 },
  diaryHomework: { backgroundColor: '#FAF0DA', borderRadius: 7, padding: 11, gap: 5, marginTop: 3 },
  diaryDialogScroll: { flexGrow: 0, marginTop: 10 },
  studentWorkspaceTabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, padding: 5, borderRadius: 8, backgroundColor: '#E8EEEC', borderWidth: 1, borderColor: '#D8E1DD' },
  studentWorkspaceTab: { minHeight: 44, flexGrow: 1, flexBasis: 58, minWidth: 55, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5, borderRadius: 5 },
  studentWorkspaceTabActive: { backgroundColor: '#091426' },
  studentWorkspaceTabText: { color: '#435B57', fontSize: 11, fontWeight: '700', textAlign: 'center' },
  studentWorkspaceTabTextActive: { color: '#FFFFFF' },
  studentActivityWorkspace: { gap: 13 },
  studentActivityHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14, backgroundColor: '#E8F1EF', borderWidth: 1, borderColor: '#C9DDD7', borderRadius: 8, padding: 17 },
  studentActivityHeadingAmber: { backgroundColor: '#F8F2E6', borderColor: '#E8D7B5' },
  studentActivityHeadingCopy: { flex: 1, minWidth: 0, gap: 3 },
  studentActivityTitle: { color: '#0B1C30', fontSize: 23, lineHeight: 29, fontWeight: '800', letterSpacing: -0.45 },
  studentActivityDescription: { color: '#4C625E', fontSize: 13, lineHeight: 19, marginTop: 2 },
  studentActivityIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 7, backgroundColor: '#D7E9E3' },
  studentActivityIconAmber: { backgroundColor: '#F0E2C4' },
  studentActivityMetrics: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D8E1DD', borderRadius: 7, paddingHorizontal: 5 },
  studentActivityMetric: { position: 'relative', flexDirection: 'row', alignItems: 'center', flexGrow: 1, flexBasis: 90, minWidth: 86, minHeight: 76, gap: 10, paddingHorizontal: 11, paddingVertical: 10 },
  studentActivityMetricLabel: { color: '#526B64', fontSize: 11, lineHeight: 15, fontWeight: '800', letterSpacing: 0.15 },
  studentActivityMetricValue: { color: '#0B1C30', fontSize: 23, lineHeight: 29, fontWeight: '800', fontVariant: ['tabular-nums'] },
  studentActivityMetricCopy: { flex: 1, minWidth: 0, gap: 2 },
  studentActivityMetricDetail: { color: '#5E716B', fontSize: 11, lineHeight: 15 },
  studentActivityMetricDetailGreen: { color: '#24664F' },
  studentActivityMetricDetailAmber: { color: '#815712' },
  studentActivityMetricDivider: { position: 'absolute', top: 12, bottom: 12, right: 0, width: 1, backgroundColor: '#E1E8E4' },
  studentActivityPanel: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D8E1DD', borderRadius: 8, padding: 16, gap: 12 },
  studentActivityPanelHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  studentActivityPanelHeaderCopy: { flex: 1, minWidth: 0, gap: 3 },
  studentActivityPanelTitle: { color: '#0B1C30', fontSize: 17, lineHeight: 23, fontWeight: '800' },
  studentActivityPanelDescription: { color: '#526B64', fontSize: 12, lineHeight: 17 },
  studentActivityCount: { color: '#355F59', backgroundColor: '#E8F1EF', borderRadius: 5, paddingHorizontal: 9, paddingVertical: 6, fontSize: 11, fontWeight: '800', overflow: 'hidden' },
  studentActivityFilters: { gap: 5 },
  studentActivityFilterLabel: { color: '#526B64', fontSize: 11, lineHeight: 15, fontWeight: '800', letterSpacing: 0.5 },
  studentActivityFilter: { minHeight: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD7D2', borderRadius: 5, paddingHorizontal: 11, paddingVertical: 8 },
  studentActivityFilterActive: { backgroundColor: '#091426', borderColor: '#091426' },
  studentActivityFilterText: { color: '#435B57', fontSize: 12, fontWeight: '700' },
  studentActivityFilterTextActive: { color: '#FFFFFF' },
  studentActivityList: { borderTopWidth: 1, borderTopColor: '#E1E8E4' },
  studentSubjectList: { borderTopWidth: 1, borderTopColor: '#E1E8E4', marginTop: 3 },
  studentSubjectRow: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: 1, borderBottomColor: '#E1E8E4', paddingVertical: 8 },
  studentSubjectIdentity: { width: 116, gap: 1 },
  studentSubjectName: { color: '#0B1C30', fontSize: 13, lineHeight: 17, fontWeight: '700' },
  studentSubjectCount: { color: '#60736D', fontSize: 11, lineHeight: 15 },
  studentSubjectTrack: { flex: 1, height: 7, backgroundColor: '#E6ECE9', borderRadius: 5, overflow: 'hidden' },
  studentSubjectFill: { height: '100%', backgroundColor: '#214BD8', borderRadius: 5 },
  studentSubjectFillGreen: { backgroundColor: '#328060' },
  studentSubjectFillAmber: { backgroundColor: '#B1812B' },
  studentSubjectAverage: { width: 42, color: '#236A65', textAlign: 'right', fontSize: 13, lineHeight: 17, fontWeight: '800', fontVariant: ['tabular-nums'] },
  studentAssessmentRow: { minHeight: 92, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: 1, borderBottomColor: '#E1E8E4', paddingVertical: 12, paddingHorizontal: 3 },
  studentActivityRowPressed: { backgroundColor: '#F1F6F4' },
  studentAssessmentMain: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  studentAssessmentIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E8F1EF', borderRadius: 6 },
  studentAssessmentCopy: { flex: 1, minWidth: 0, gap: 2 },
  studentAssessmentName: { color: '#0B1C30', fontSize: 14, lineHeight: 19, fontWeight: '800' },
  studentAssessmentMeta: { color: '#60736D', fontSize: 11, lineHeight: 15 },
  studentAssessmentSubject: { color: '#236A65', fontSize: 12, lineHeight: 17, fontWeight: '800', marginTop: 2 },
  studentAssessmentType: { color: '#60736D', fontWeight: '500' },
  studentAssessmentResult: { width: 72, alignItems: 'flex-end', gap: 2 },
  studentAssessmentScore: { color: '#0B1C30', fontSize: 15, lineHeight: 19, fontWeight: '800', fontVariant: ['tabular-nums'] },
  studentAssessmentMax: { color: '#60736D', fontSize: 11, fontWeight: '600' },
  studentAssessmentOutcome: { fontSize: 11, lineHeight: 15, fontWeight: '800', textAlign: 'right' },
  studentOutcomeGreen: { color: '#24664F' },
  studentOutcomeAmber: { color: '#946118' },
  studentOutcomeTeal: { color: '#236A65' },
  studentAssessmentDate: { color: '#60736D', fontSize: 11, lineHeight: 15 },
  studentActivityEmpty: { alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 30, paddingHorizontal: 18, backgroundColor: '#F5F7F6', borderRadius: 6 },
  studentActivityEmptyTitle: { color: '#0B1C30', fontSize: 15, lineHeight: 20, fontWeight: '800', textAlign: 'center' },
  studentActivityEmptyText: { maxWidth: 360, color: '#60736D', fontSize: 12, lineHeight: 18, textAlign: 'center' },
  studentActivityFootnote: { color: '#687A74', fontSize: 11, lineHeight: 16 },
  studentRemarkSort: { gap: 5, marginTop: 1 },
  studentRemarkSortActive: { backgroundColor: '#946118', borderColor: '#946118' },
  studentRemarkSortTextActive: { color: '#FFFFFF' },
  studentRemarkRow: { minHeight: 88, flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderBottomWidth: 1, borderBottomColor: '#E1E8E4', paddingVertical: 13, paddingHorizontal: 3 },
  studentRemarkIcon: { width: 35, height: 35, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8F2E6', borderRadius: 6, marginTop: 1 },
  studentRemarkCopy: { flex: 1, minWidth: 0, gap: 2 },
  studentRemarkMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  studentRemarkName: { color: '#0B1C30', fontSize: 14, lineHeight: 19, fontWeight: '800', flex: 1 },
  studentRemarkDate: { color: '#815712', fontSize: 12, lineHeight: 17, fontWeight: '700' },
  studentRemarkBody: { color: '#344D49', fontSize: 13, lineHeight: 19, marginTop: 4 },
  studentRemarkGroup: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E8E4', borderRadius: 6, padding: 12, marginTop: 9 },
  studentRemarkGroupHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  studentRemarkCount: { color: '#815712', backgroundColor: '#F8F2E6', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 5, fontSize: 11, fontWeight: '800', overflow: 'hidden' },
  studentRemarkGroupEntry: { marginTop: 10, paddingTop: 9, borderTopWidth: 1, borderTopColor: '#EDE7D9' },
  studentRemarkGroupDate: { color: '#815712', fontSize: 10, lineHeight: 14, fontWeight: '800' },
  studentRemarkOpen: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-end', marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#EDE7D9' },
  studentActivityLink: { color: '#236A65', fontSize: 12, fontWeight: '800' },
  studentOperationsIntro: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  studentOperationsIntroCopy: { flex: 1, minWidth: 210 },
  studentOverviewGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  studentOverviewCard: { flexGrow: 1, flexBasis: 150, minWidth: 135, minHeight: 104, justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C5D3E5', borderRadius: 9, padding: 13 },
  studentOverviewLead: { backgroundColor: '#EFF4FF' },
  studentOverviewCaption: { color: '#52627A', fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  studentOverviewMain: { color: '#091426', fontSize: 27, lineHeight: 33, fontWeight: '800', marginTop: 3 },
  studentOverviewNumber: { color: '#0B1C30', fontSize: 23, lineHeight: 28, fontWeight: '800', marginTop: 5 },
  studentOverviewMeta: { color: '#52627A', fontSize: 11, lineHeight: 16, marginTop: 3 },
  studentFollowupRow: { minHeight: 74, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#DCE5F0' },
  studentFollowupActions: { alignItems: 'flex-end', gap: 3 },
  studentLeaveFooter: { marginTop: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#C5D3E5' },
  studentOverviewColumns: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  studentHighlightRow: { minHeight: 55, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderTopWidth: 1, borderTopColor: '#DCE5F0', paddingVertical: 8 },
  studentDetailExpanded: { marginLeft: 52, padding: 14, marginBottom: 12, backgroundColor: '#F3F6F8', borderRadius: 8, gap: 12 },
  studentDetailTopFacts: { gap: 3 },
  studentDetailBig: { color: '#091426', fontSize: 18, fontWeight: '800' },
  studentProfileColumns: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  studentProfilePane: { flexGrow: 1, flexBasis: 225, gap: 7, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E8EB', borderRadius: 7, padding: 11 },
  studentMarkRow: { gap: 4, paddingVertical: 3 },
  studentReportRow: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 11, borderTopWidth: 1, borderTopColor: '#DCE5F0', paddingVertical: 10 },
  feePageIntro: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  feePageIntroCopy: { flex: 1, minWidth: 220 },
  feePreviewTag: { borderRadius: 5, backgroundColor: '#EFF4FF', paddingHorizontal: 9, paddingVertical: 7 },
  feePreviewTagText: { color: '#091426', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  feeKpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  feeFullWidthPanel: { flexGrow: 0, flexBasis: 'auto', flexShrink: 0, minWidth: 0 },
  feeKpi: { flexGrow: 1, flexBasis: 215, minWidth: 175, minHeight: 112, borderWidth: 1, borderColor: '#C5D3E5', borderRadius: 9, padding: 14, justifyContent: 'center' },
  feeKpiNeutral: { backgroundColor: '#FFFFFF' },
  feeKpiGreen: { backgroundColor: '#F1F7F3' },
  feeKpiBlue: { backgroundColor: '#F1F5FB' },
  feeKpiRose: { backgroundColor: '#FBF3F1' },
  feeKpiLabel: { color: '#52627A', fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  feeKpiValue: { color: '#0B1C30', fontSize: 22, lineHeight: 28, fontWeight: '800', marginTop: 5 },
  feeKpiDetail: { color: '#52627A', fontSize: 11, lineHeight: 16, marginTop: 2 },
  feeCohortGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  feeBoardFilters: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 9 },
  feeCohortCard: { flexGrow: 1, flexBasis: 500, minWidth: 245, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C5D3E5', borderRadius: 9, padding: 13, gap: 7 },
  feeCohortHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 28 },
  feeBoardTag: { alignSelf: 'flex-start', backgroundColor: '#F1F5F7', borderRadius: 4, paddingHorizontal: 7, paddingVertical: 4 },
  feeBoardTagText: { color: '#34445C', fontSize: 9, fontWeight: '800', letterSpacing: 0.25 },
  feeCohortFacts: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 },
  feeCohortFlags: { flexDirection: 'row', flexWrap: 'wrap', gap: 15, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#DCE5F0' },
  feeBatchDetails: { gap: 8, marginTop: 7, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#DCE5F0' },
  feeBatchRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  feeBatchBalance: { color: '#091426', fontSize: 13, fontWeight: '800' },
  feeToolbar: { gap: 9, marginBottom: 6 },
  feeFilterTabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  feeAccountRow: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#C5D3E5' },
  feeAccountMain: { gap: 10 },
  feeAccountHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  feeAccountFacts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  feeAccountFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 9 },
  recoveryPanel: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C5D3E5', borderRadius: 9, padding: 15 },
  fieldLabel: { color: '#34445C', fontSize: 12, letterSpacing: 0.2, fontWeight: '800', marginTop: 14, marginBottom: 6 },
  fieldInput: { minHeight: 46, borderRadius: 5, borderWidth: 1, borderColor: '#B8CACB', backgroundColor: '#FFFFFF', color: '#0B1C30', fontSize: 14, paddingHorizontal: 12, paddingVertical: 10, outlineStyle: 'none' as never },
  messageInput: { minHeight: 88, textAlignVertical: 'top' },
  primaryAction: { minHeight: 46, alignSelf: 'flex-start', borderRadius: 5, backgroundColor: '#091426', paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 13 },
  primaryActionText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  noticeRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: '#E1E8E5' },
  noticeBullet: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#214BD8' },
  noticeBox: { minHeight: 44, borderRadius: 5, backgroundColor: '#E4F0EA', paddingHorizontal: 11, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  noticeText: { flex: 1, color: '#245943', fontSize: 13, lineHeight: 18, fontWeight: '600' },
  emptySearch: { color: '#52627A', fontSize: 14, lineHeight: 20, paddingVertical: 22 },
  placeholder: { minHeight: 230, alignItems: 'center', justifyContent: 'center', padding: 24 },
  placeholderIcon: { width: 48, height: 48, borderRadius: 6, backgroundColor: '#EFF4FF', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  placeholderTitle: { color: '#0B1C30', fontSize: 18, fontWeight: '800', textAlign: 'center' },
  placeholderBody: { color: '#52627A', fontSize: 14, lineHeight: 21, textAlign: 'center', maxWidth: 380, marginTop: 7 },
  placeholderLink: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 15, minHeight: 36 },
  pageFooter: { paddingVertical: 8 }, footerText: { color: '#52627A', fontSize: 12 },
  mobileNav: { minHeight: 64, paddingHorizontal: 4, paddingBottom: 5, backgroundColor: '#091426', borderTopWidth: 1, borderTopColor: '#294F70', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  mobileNavItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 50, borderRadius: 5 },
  mobileNavSelected: { backgroundColor: '#214BD8' },
  mobileNavText: { color: '#D1DFE7', fontSize: 11, fontWeight: '600' },
  mobileNavTextSelected: { color: '#FFFFFF', fontWeight: '800' },
  deniedPage: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#F2F6FB' },
  deniedCard: { maxWidth: 430, width: '100%', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C5D3E5', borderRadius: 7, padding: 24 },
  deniedTitle: { color: '#0B1C30', fontSize: 24, lineHeight: 31, fontWeight: '800', marginTop: 4 },
  bodyMuted: { color: '#52627A', fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 20 },
  primaryButton: { minHeight: 46, borderRadius: 5, backgroundColor: '#091426', paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  primaryButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
