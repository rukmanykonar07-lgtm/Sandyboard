import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Modal, Platform, Pressable as NativePressable, ScrollView, StyleSheet, TextInput, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import {
  ArrowRight, Bell, BookOpenText, CalendarCheck, Check, ChevronDown, ChevronRight,
  Clock3, FileText, History, MessageSquareText, Mic, NotebookPen, Paperclip, ReceiptText, Search, Send,
  ShieldCheck, Trash2, UsersRound, X,
} from 'lucide-react-native';
import { AppText as Text } from '@/design/AppText';
import { colors, radii } from '@/design/tokens';
import { syllabusDemoClass, syllabusDemoDiaryScenarios } from '../syllabus/syllabus-demo-data';
import { useDemoSalaryReceipts } from '../admin/salary-receipts-store';
import gravitationCatalog from '../syllabus/catalogs/MH_SSC_Standard10_SciencePart1_Chapter01_Gravitation.json';

type Page = 'update' | 'workspace';
type ReviewField = 'attendance' | 'diary' | 'syllabus' | 'homework' | 'remark';
type DraftField = Exclude<ReviewField, 'attendance'>;
type Draft = Record<DraftField, string>;
type StudentAttendance = { id: string; name: string; status: 'present' | 'absent' | 'unmarked' };
type StudentRosterEntry = { id: string; name: string; previousAbsences: number };
type AttendanceTarget = 'review' | 'manual';
type HistoryItem = { id: string; dateKey: string; title: string; detail: string; kind: 'SAMPLE' | 'LOCAL PREVIEW' };
type Announcement = { id: string; title: string; body: string; time: string; read: boolean; replyDraft: string; replySent?: string };
type LeaveMode = 'write' | 'attach';
type LeaveDocument = { name: string; mimeType: string | null; size: number | null };

const sampleTranscript = 'today aayan and shivam are absent arnav teased maira throughout the class and gravitation was started today and x topics were covered this and q3 1 to 3 question are homework';
const emptyDraft: Draft = { diary: '', syllabus: '', homework: '', remark: '' };
const reviewFields: ReviewField[] = ['attendance', 'diary', 'syllabus', 'homework', 'remark'];

// Fictional history for the local teacher preview. These counts are not live attendance data.
const demoAttendanceRoster: StudentRosterEntry[] = [
  { id: 's1', name: 'Aayan Deshmukh', previousAbsences: 6 },
  { id: 's2', name: 'Shivam Patil', previousAbsences: 5 },
  { id: 's3', name: 'Anaya Kulkarni', previousAbsences: 3 },
  { id: 's4', name: 'Rahul Jadhav', previousAbsences: 8 },
  { id: 's5', name: 'Meera Shah', previousAbsences: 1 },
  { id: 's6', name: 'Vihaan Joshi', previousAbsences: 2 },
  { id: 's7', name: 'Sara Khan', previousAbsences: 2 },
  { id: 's8', name: 'Kunal Pawar', previousAbsences: 0 },
  { id: 's9', name: 'Ishita More', previousAbsences: 0 },
  { id: 's10', name: 'Aditya Nair', previousAbsences: 0 },
];

function dateKeyDaysAgo(daysAgo: number) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return new Date(Date.UTC(Number(value.year), Number(value.month) - 1, Number(value.day) - daysAgo)).toISOString().slice(0, 10);
}

function displayDate(dateKey: string, weekday = false) {
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', ...(weekday ? { weekday: 'short' } : {}) }).format(new Date(`${dateKey}T12:00:00Z`));
}

function todayLabel() {
  return new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' }).format(new Date());
}

function greeting() {
  const hour = Number(new Intl.DateTimeFormat('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date()));
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

function formatDateInput(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  return digits.length <= 4 ? digits : digits.length <= 6 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

function sixMonthsFromToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setMonth(date.getMonth() + 6);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function historyGroupLabel(dateKey: string) {
  if (dateKey === dateKeyDaysAgo(0)) return 'Today';
  if (dateKey === dateKeyDaysAgo(1)) return 'Yesterday';
  return displayDate(dateKey, true);
}

const localHistory: HistoryItem[] = [
  { id: 'h0', dateKey: dateKeyDaysAgo(0), title: 'Class diary', detail: 'Grade 10 · Science · Sample class update prepared for today.', kind: 'SAMPLE' },
  { id: 'h1', dateKey: dateKeyDaysAgo(1), title: 'Class diary', detail: 'Grade 10 · Science · Lesson summary and homework saved in this sample history.', kind: 'SAMPLE' },
  { id: 'h2', dateKey: dateKeyDaysAgo(1), title: 'Student remark', detail: 'Grade 10 · Staff-only remark saved for teacher review.', kind: 'SAMPLE' },
  { id: 'h3', dateKey: dateKeyDaysAgo(2), title: 'Class attendance', detail: 'Grade 10 · Batch B · Sample attendance entry.', kind: 'SAMPLE' },
  { id: 'h4', dateKey: dateKeyDaysAgo(2), title: 'Leave application', detail: 'Sample application · Status shown for layout preview only.', kind: 'SAMPLE' },
];

const initialAnnouncements: Announcement[] = [
  { id: 'a1', title: 'Staff meeting', body: 'Please meet in the faculty room at 4:15 pm.', time: 'Today · 8:30 am', read: false, replyDraft: '' },
  { id: 'a2', title: 'Term plan review', body: 'Science term plans are due for review this Friday.', time: 'Yesterday', read: false, replyDraft: '' },
  { id: 'a3', title: 'Updated class schedule', body: 'The Wednesday Grade 10 session starts at 10:30 am.', time: '6 Dec', read: true, replyDraft: '' },
];

const demoTopicSet = new Set<string>(syllabusDemoClass.selectedTopicIds);
const demoCatalogTopics = (gravitationCatalog as unknown as { topics: Array<{ topic_id: string; canonical_name: string }> }).topics;
const plannedDemoTopics = syllabusDemoClass.selectedTopicIds.map((id) => demoCatalogTopics.find((topic) => topic.topic_id === id)).filter((topic): topic is (typeof demoCatalogTopics)[number] => Boolean(topic));
const confirmedDemoTopics = new Set(syllabusDemoDiaryScenarios
  .filter((story) => story.expectedState === 'accepted' && ['new_teaching', 'continued_teaching'].includes(story.event) && story.topicId && demoTopicSet.has(story.topicId))
  .map((story) => story.topicId));

function parseAttendance(text: string): StudentAttendance[] {
  const source = text.toLowerCase();
  const statuses = [...source.matchAll(/\b(absent|present)\b/g)].map((match) => ({ status: match[1] as StudentAttendance['status'], index: match.index ?? 0 }));
  if (!statuses.length) return [];
  return demoAttendanceRoster.flatMap((student) => {
    const firstName = student.name.split(/\s+/)[0].toLocaleLowerCase();
    const index = source.indexOf(firstName);
    if (index < 0) return [];
    const closest = [...statuses].sort((left, right) => Math.abs(left.index - index) - Math.abs(right.index - index))[0];
    return [{ id: student.id, name: student.name, status: closest.status }];
  });
}

function parseTeacherNote(text: string): Draft {
  const source = text.toLowerCase();
  const sentences = text.split(/(?<=[.!?])\s+|\n+|\s+and\s+(?=[a-z])/i).map((part) => part.trim()).filter(Boolean);
  const homeworkParts = sentences.filter((part) => /\b(homework|assignment|for tomorrow|questions?\s*\d|q\s*\d)\b/i.test(part));
  const teachingParts = sentences.filter((part) => /\b(taught|covered|started|continued|completed|discussed|explained|lesson|chapter)\b/i.test(part) && !homeworkParts.includes(part));
  const behaviorParts = sentences.filter((part) => /\b(teased|bully|fought|disturbed|helped|participated|remark|behavior|behaviour)\b/i.test(part));
  const classifiedParts = new Set([...homeworkParts, ...teachingParts, ...behaviorParts]);
  const otherParts = sentences.filter((part) => !classifiedParts.has(part) && !/\b(absent|present)\b/i.test(part) && part.split(/\s+/).length > 1);
  const topicCountOnly = /\b(x|\d+)\s+topics?\b/i.test(text) && !/\b(taught|covered|completed)\b/i.test(text);
  return {
    diary: teachingParts.join(' '),
    syllabus: topicCountOnly ? 'The note gives an unclear topic count. Review the exact textbook chapters and topics before updating progress.' : teachingParts.length ? `Review the exact textbook topic matches for: ${teachingParts.join(' ')}` : '',
    homework: homeworkParts.map((part) => part.replace(/^(homework|assignment)\s*[:,-]?\s*/i, '')).join(' '),
    remark: [...behaviorParts, ...otherParts.map((part) => `Other note to review privately: ${part}`)].join(' '),
  };
}

export function TeacherTwoPageScreen() {
  if (!__DEV__) return <Redirect href="/" />;
  const router = useRouter();
  const salaryReceipts = useDemoSalaryReceipts();
  const [salaryTeacher, setSalaryTeacher] = useState('Mira Shah');
  const [salaryDateRange, setSalaryDateRange] = useState<'This month' | 'Last 3 months' | 'This year' | 'All dates'>('This month');
  const [expandedSalaryReceipt, setExpandedSalaryReceipt] = useState<string | null>(null);
  const [page, setPage] = useState<Page>('update');
  const [message, setMessage] = useState(sampleTranscript);
  const [draft, setDraft] = useState<Draft>(() => parseTeacherNote(sampleTranscript));
  const [attendance, setAttendance] = useState<StudentAttendance[]>(() => parseAttendance(sampleTranscript));
  const [attendancePickerTarget, setAttendancePickerTarget] = useState<AttendanceTarget | null>(null);
  const [rosterSearch, setRosterSearch] = useState('');
  const [showMoreRoster, setShowMoreRoster] = useState(false);
  const [included, setIncluded] = useState<Record<ReviewField, boolean>>({ attendance: true, diary: true, syllabus: true, homework: true, remark: true });
  const [showReview, setShowReview] = useState(false);
  const [isStale, setIsStale] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [editingDiary, setEditingDiary] = useState(false);
  const uploadMotion = useRef(new Animated.Value(0)).current;
  const uploadLoop = useRef<Animated.CompositeAnimation | null>(null);
  const [manualAttendance, setManualAttendance] = useState<StudentAttendance[]>([]);
  const [manualDraft, setManualDraft] = useState<Draft>(emptyDraft);
  const [manualSaving, setManualSaving] = useState(false);
  const [manualSaved, setManualSaved] = useState(false);
  const [manualStatus, setManualStatus] = useState('');
  const [selfPresent, setSelfPresent] = useState(false);
  const [leaveMode, setLeaveMode] = useState<LeaveMode>('write');
  const [leaveStart, setLeaveStart] = useState('');
  const [leaveEnd, setLeaveEnd] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveDocument, setLeaveDocument] = useState<LeaveDocument | null>(null);
  const [leaveStatus, setLeaveStatus] = useState('');
  const [history, setHistory] = useState(localHistory);
  const [expandedHistory, setExpandedHistory] = useState<string | null>(null);
  const [viewAllHistory, setViewAllHistory] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [historyFrom, setHistoryFrom] = useState('');
  const [historyTo, setHistoryTo] = useState('');
  const [showCurrentPlan, setShowCurrentPlan] = useState(false);
  const [editingCurrentPlan, setEditingCurrentPlan] = useState(false);
  const [draftPlanChapters, setDraftPlanChapters] = useState([gravitationCatalog.curriculum.chapter_display_name]);
  const [savedPlanChapters, setSavedPlanChapters] = useState([gravitationCatalog.curriculum.chapter_display_name]);
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [openAnnouncementId, setOpenAnnouncementId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const bellMotion = useRef(new Animated.Value(0)).current;
  const unreadCount = announcements.filter((item) => !item.read).length;
  const nextTerm = syllabusDemoClass.termNumber + 1;
  const planDirty = draftPlanChapters.slice().sort().join('|') !== savedPlanChapters.slice().sort().join('|');
  const openAnnouncement = announcements.find((item) => item.id === openAnnouncementId) ?? null;
  const salaryTeachers = ['Mira Shah', 'Dev Patel', 'Anaya Rao'];
  const salaryCutoff = new Date();
  if (salaryDateRange === 'This month') salaryCutoff.setDate(1);
  if (salaryDateRange === 'Last 3 months') salaryCutoff.setMonth(salaryCutoff.getMonth() - 3);
  if (salaryDateRange === 'This year') salaryCutoff.setMonth(0, 1);
  const visibleSalaryReceipts = salaryReceipts
    .filter((receipt) => receipt.teacher === salaryTeacher)
    .filter((receipt) => salaryDateRange === 'All dates' || new Date(receipt.createdAt) >= salaryCutoff)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  useEffect(() => {
    if (!unreadCount) { bellMotion.stopAnimation(); bellMotion.setValue(0); return; }
    const ring = Animated.loop(Animated.sequence([
      Animated.timing(bellMotion, { toValue: 1, duration: 100, useNativeDriver: true }),
      Animated.timing(bellMotion, { toValue: -1, duration: 150, useNativeDriver: true }),
      Animated.timing(bellMotion, { toValue: 0, duration: 100, useNativeDriver: true }),
      Animated.delay(1800),
    ]));
    ring.start();
    return () => ring.stop();
  }, [bellMotion, unreadCount]);
  const bellRotation = bellMotion.interpolate({ inputRange: [-1, 1], outputRange: ['-16deg', '16deg'] });

  const selectedCount = useMemo(() => reviewFields.filter((field) => included[field] && (field === 'attendance' ? attendance.length > 0 : draft[field].trim().length > 0)).length, [attendance, draft, included]);
  const attendanceNeedsStatus = included.attendance && attendance.some((student) => student.status === 'unmarked');
  const manualAttendanceNeedsStatus = manualAttendance.some((student) => student.status === 'unmarked');
  const sortedRoster = useMemo(() => [...demoAttendanceRoster].sort((a, b) => b.previousAbsences - a.previousAbsences || a.name.localeCompare(b.name)), []);
  const pickerRoster = useMemo(() => {
    const query = rosterSearch.trim().toLocaleLowerCase();
    const matches = sortedRoster.filter((student) => student.name.toLocaleLowerCase().includes(query));
    return query || showMoreRoster ? matches : matches.slice(0, 6);
  }, [rosterSearch, showMoreRoster, sortedRoster]);
  const filteredHistory = useMemo(() => {
    const query = historySearch.trim().toLocaleLowerCase();
    return [...history]
      .filter((item) => !query || `${item.title} ${item.detail} ${displayDate(item.dateKey, true)}`.toLocaleLowerCase().includes(query))
      .filter((item) => !/^\d{4}-\d{2}-\d{2}$/.test(historyFrom) || item.dateKey >= historyFrom)
      .filter((item) => !/^\d{4}-\d{2}-\d{2}$/.test(historyTo) || item.dateKey <= historyTo)
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey) || history.indexOf(a) - history.indexOf(b));
  }, [history, historyFrom, historySearch, historyTo]);
  const visibleHistory = viewAllHistory ? filteredHistory : filteredHistory.slice(0, 4);
  const historyGroups = useMemo(() => {
    const groups = new Map<string, HistoryItem[]>();
    visibleHistory.forEach((item) => {
      const label = historyGroupLabel(item.dateKey);
      groups.set(label, [...(groups.get(label) ?? []), item]);
    });
    return [...groups.entries()];
  }, [visibleHistory]);

  const updateField = (field: DraftField, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setSaved(false);
  };

  const updateManualField = (field: DraftField, value: string) => {
    setManualDraft((current) => ({ ...current, [field]: value }));
    setManualSaved(false);
    setManualStatus('');
  };

  const toggleIncluded = (field: ReviewField) => {
    setIncluded((current) => ({ ...current, [field]: !current[field] }));
    setSaved(false);
  };

  const removeReviewField = (field: ReviewField) => {
    setIncluded((current) => ({ ...current, [field]: false }));
    if (field === 'attendance') setAttendance([]);
    else setDraft((current) => ({ ...current, [field]: '' }));
    setSaved(false);
  };

  const prepareDraft = () => {
    setDraft(parseTeacherNote(message));
    setAttendance(parseAttendance(message));
    setIncluded({ attendance: true, diary: true, syllabus: true, homework: true, remark: true });
    setIsStale(false);
    setSaved(false);
    setEditingDiary(false);
    setShowReview(true);
    setNotice('Your note has been split into editable sections. Check names, dates and lesson details before confirming.');
  };

  const saveUpdate = () => {
    if (!selectedCount || isSaving || isStale) return;
    setIsSaving(true);
    setNotice('Preparing your selected items in this local preview…');
    uploadMotion.setValue(0);
    uploadLoop.current = Animated.loop(Animated.sequence([
      Animated.timing(uploadMotion, { toValue: 1, duration: 650, useNativeDriver: true }),
      Animated.timing(uploadMotion, { toValue: 0, duration: 650, useNativeDriver: true }),
    ]));
    uploadLoop.current.start();
    setTimeout(() => {
      const dateKey = dateKeyDaysAgo(0);
      const resolvedAttendance = attendance.map((student) => student.status === 'unmarked' ? { ...student, status: 'present' as const } : student);
      setAttendance(resolvedAttendance);
      const savedRecords = reviewFields
        .filter((field) => included[field] && (field === 'attendance' ? attendance.length > 0 : draft[field].trim()))
        .map((field) => ({
          id: `${field}-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
          dateKey,
          title: ({ attendance: 'Class attendance', diary: 'Class diary', syllabus: 'Syllabus review', homework: 'Homework', remark: 'Student remark' } as Record<ReviewField, string>)[field],
          detail: field === 'attendance'
            ? resolvedAttendance.map((student) => `${student.name} · ${student.status}`).join(' / ')
            : draft[field].replaceAll('\n', ' · '),
          kind: 'LOCAL PREVIEW' as const,
        }));
      setHistory((current) => [...savedRecords, ...current]);
      uploadLoop.current?.stop();
      uploadMotion.setValue(0.5);
      setIsSaving(false);
      setSaved(true);
      setNotice('Confirmed in the local preview and added to Today in work history. No live database record was written.');
    }, 1600);
  };

  const openAttendancePicker = (target: AttendanceTarget) => {
    setAttendancePickerTarget(target);
    setRosterSearch('');
    setShowMoreRoster(false);
  };

  const closeAttendancePicker = () => setAttendancePickerTarget(null);

  const addRosterStudent = (target: AttendanceTarget, student: StudentRosterEntry) => {
    const addUnmarked = (current: StudentAttendance[]) => current.some((item) => item.id === student.id)
      ? current
      : [...current, { id: student.id, name: student.name, status: 'unmarked' as const }];
    if (target === 'manual') {
      setManualAttendance(addUnmarked);
      setManualSaved(false);
      setManualStatus('');
    } else {
      setAttendance(addUnmarked);
      setSaved(false);
    }
  };

  const updateManualAttendance = (id: string, status: StudentAttendance['status']) => {
    setManualAttendance((current) => current.map((student) => student.id === id ? { ...student, status } : student));
    setManualSaved(false);
    setManualStatus('');
  };

  const saveManualUpdate = () => {
    if (manualSaving) return;
    const hasManualContent = manualAttendance.length > 0 || Object.values(manualDraft).some((value) => value.trim());
    if (!hasManualContent) {
      setManualStatus('Add attendance, a diary note, homework, syllabus detail or a remark first.');
      return;
    }
    setManualSaving(true);
    setManualStatus('Saving these manual entries to the local preview…');
    setTimeout(() => {
      const dateKey = dateKeyDaysAgo(0);
      const resolvedManualAttendance = manualAttendance.map((student) => student.status === 'unmarked' ? { ...student, status: 'present' as const } : student);
      setManualAttendance(resolvedManualAttendance);
      const manualRecords: HistoryItem[] = [
        ...(resolvedManualAttendance.length ? [{ id: `manual-attendance-${Date.now()}`, dateKey, title: 'Class attendance', detail: resolvedManualAttendance.map((student) => `${student.name} · ${student.status}`).join(' / '), kind: 'LOCAL PREVIEW' as const }] : []),
        ...(['diary', 'syllabus', 'homework', 'remark'] as DraftField[]).filter((field) => manualDraft[field].trim()).map((field) => ({
          id: `manual-${field}-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
          dateKey,
          title: ({ diary: 'Class diary', syllabus: 'Syllabus review', homework: 'Homework', remark: 'Student remark' } as Record<DraftField, string>)[field],
          detail: manualDraft[field].replaceAll('\n', ' · '),
          kind: 'LOCAL PREVIEW' as const,
        })),
      ];
      setHistory((current) => [...manualRecords, ...current]);
      setManualSaving(false);
      setManualSaved(true);
      setManualStatus('Manual update added to Today in work history. Nothing was written to the live database.');
    }, 700);
  };

  const submitLeave = () => {
    const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value)
      && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
      && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
    const hasRequest = leaveMode === 'write' ? Boolean(leaveReason.trim()) : Boolean(leaveDocument);
    const earliest = dateKeyDaysAgo(0);
    const latest = sixMonthsFromToday();
    if (!validDate(leaveStart) || !validDate(leaveEnd) || leaveStart < earliest || leaveEnd < leaveStart || leaveEnd > latest || !hasRequest) {
      setLeaveStatus(`Choose dates from today through ${latest}, keep the end date after the start date, and ${leaveMode === 'write' ? 'write a reason' : 'attach a PDF or image'}.`);
      return;
    }
    const period = `${leaveStart}${leaveEnd === leaveStart ? '' : ` to ${leaveEnd}`}`;
    const requestDetail = leaveMode === 'write' ? leaveReason.trim() : `Supporting document: ${leaveDocument?.name}`;
    setLeaveStatus(`Pending administrator review · not yet seen by admin · ${period}`);
    setHistory((current) => [{ id: `leave-${Date.now()}`, dateKey: dateKeyDaysAgo(0), title: 'Leave application', detail: `${period} · ${requestDetail}`, kind: 'LOCAL PREVIEW' }, ...current]);
    setNotice('Leave application added to local work history. The request and document have not been sent to an administrator.');
  };

  const chooseLeaveDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], multiple: false, copyToCacheDirectory: false });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (asset.size && asset.size > 10 * 1024 * 1024) {
        setLeaveDocument(null);
        setLeaveStatus('Choose a PDF or image smaller than 10 MB.');
        return;
      }
      setLeaveDocument({ name: asset.name, mimeType: asset.mimeType ?? null, size: asset.size ?? null });
      setLeaveStatus('Document selected for this local preview. It has not been uploaded.');
    } catch {
      setLeaveStatus('The document picker could not open. Try again or choose Write a request.');
    }
  };

  const markAnnouncementRead = (id: string) => {
    setAnnouncements((current) => current.map((item) => item.id === id ? { ...item, read: true } : item));
    setNotice('Announcement marked as read for this preview. It will stay marked while this screen remains open.');
  };

  const sendReply = (id: string) => {
    setAnnouncements((current) => current.map((item) => item.id === id
      ? { ...item, read: true, replySent: item.replyDraft.trim(), replyDraft: '' }
      : item));
    setNotice('Your reply is shown in this local preview only. No school account was contacted.');
  };

  const addHistoryRecord = (title: string, detail: string) => setHistory((current) => [{ id: `self-${Date.now()}`, dateKey: dateKeyDaysAgo(0), title, detail, kind: 'LOCAL PREVIEW' }, ...current]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.page}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.brandMark}><View style={styles.markSquare} /><View style={[styles.markSquare, styles.markAccent]} /><View style={[styles.markSquare, styles.markAccent]} /><View style={styles.markSquare} /></View>
            <View style={styles.flex}><Text style={styles.brand}>sandyboard</Text><Text style={styles.brandSub}>TEACHER SPACE</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel={`Open announcements${unreadCount ? `, ${unreadCount} unread` : ''}`} onPress={() => setOpenAnnouncementId(announcements.find((item) => !item.read)?.id ?? announcements[0]?.id ?? null)} style={styles.headerBell}><Animated.View style={{ transform: [{ rotate: bellRotation }] }}><Bell size={20} color={BLUE_DARK} /></Animated.View>{unreadCount ? <View style={styles.bellDot} /> : null}</Pressable>
            <View style={styles.demoPill}><Text style={styles.demoPillText}>DEMO</Text></View>
          </View>
          {notice ? <View style={styles.notice}><Text style={styles.noticeText}>{notice}</Text></View> : null}

          {page === 'update' ? <>
            <View style={styles.greetingHero}>
              <View style={styles.greetingHeroTop}><Text style={styles.heroEyebrow}>{todayLabel().toUpperCase()} · YOUR CLASSROOM</Text><View style={styles.avatar}><Text style={styles.avatarText}>R</Text></View></View>
              <Text style={styles.heroTitle}>{greeting()}, Riya</Text>
              <Text style={styles.heroSubtitle}>One class. One clear update. You’re in control.</Text>
              <View style={styles.heroFooter}><Text style={styles.heroFooterText}>Grade 10 · Batch B</Text><View style={styles.heroDivider} /><Text style={styles.heroFooterText}>Science · Gravitation</Text></View>
            </View>
            <View style={styles.classContext}><View style={styles.contextIcon}><BookOpenText size={19} color={BLUE} /></View><View style={styles.flex}><Text style={styles.cardTitle}>Grade 10 · Batch B</Text><Text style={styles.cardCopy}>Science · Today’s class</Text></View><ChevronRight size={18} color={colors.muted} /></View>

            <View style={styles.capturePanel}>
              <View style={styles.capturePanelTop}><View style={styles.micBadge}><Mic size={21} color={BLUE} /></View><View style={styles.flex}><Text style={styles.captureTitle}>Class update</Text><Text style={styles.captureCopy}>Voice capture is not connected yet. Type or paste a note for now.</Text></View></View>
              <TextInput accessibilityLabel="Whole class update note" multiline value={message} onChangeText={(value) => { setMessage(value); setIsStale(true); setSaved(false); setShowReview(false); }} textAlignVertical="top" style={styles.messageInput} placeholder="What happened in class today?" />
              <Pressable accessibilityRole="button" onPress={prepareDraft} style={styles.prepareButton}><Text style={styles.prepareButtonText}>Prepare review</Text><ArrowRight size={17} color={colors.white} /></Pressable>
            </View>

            <Section title="Manual update" subtitle="Enter attendance, class notes, homework, syllabus details or remarks directly." icon={<NotebookPen size={19} color={BLUE} />} />
            <View style={styles.manualCard}>
              <Text style={styles.manualFieldTitle}>ATTENDANCE</Text>
              <View style={styles.manualSubcard}><Text style={styles.manualFieldTitle}>ATTENDANCE</Text><AttendanceEditor
                students={manualAttendance}
                onOpenPicker={() => openAttendancePicker('manual')}
                onStatusChange={updateManualAttendance}
                onRemove={(id) => { setManualAttendance((current) => current.filter((item) => item.id !== id)); setManualSaved(false); }}
                hint="New learners stay unmarked until you choose Present or Absent. Past-absence counts below are sample history only."
                frequentSuggestions={sortedRoster.slice(0, 3)}
                onSelectSuggested={(student) => addRosterStudent('manual', student)}
                warning={manualAttendanceNeedsStatus ? 'Unmarked learners will be set Present when saved.' : undefined}
              /></View>
              <View style={styles.manualSubcard}><ManualFieldHeading title="Class diary" subtitle="Student and family view · in-class lesson" icon={<NotebookPen size={17} color={BLUE} />} />
              <TextInput accessibilityLabel="Manual class diary entry" multiline value={manualDraft.diary} onChangeText={(value) => updateManualField('diary', value)} placeholder="What did the class learn today?" textAlignVertical="top" style={styles.manualInput} />
              </View><View style={styles.manualSubcard}><ManualFieldHeading title="Homework" subtitle="Shown separately from lesson notes" icon={<Clock3 size={17} color={ORANGE} />} />
              <TextInput accessibilityLabel="Manual class homework" multiline value={manualDraft.homework} onChangeText={(value) => updateManualField('homework', value)} placeholder="Add homework for this class" textAlignVertical="top" style={styles.manualInput} />
              </View><View style={styles.manualSubcard}><ManualFieldHeading title="Syllabus review" subtitle="Check exact textbook chapters and topics" icon={<BookOpenText size={17} color="#6750A4" />} />
              <TextInput accessibilityLabel="Manual syllabus review" multiline value={manualDraft.syllabus} onChangeText={(value) => updateManualField('syllabus', value)} placeholder="Name the exact textbook topics and review status" textAlignVertical="top" style={styles.manualInput} />
              </View><View style={styles.manualSubcard}><ManualFieldHeading title="Remark · teacher only" subtitle="Private staff observation" icon={<ShieldCheck size={17} color="#9D4660" />} />
              <TextInput accessibilityLabel="Manual student remark" multiline value={manualDraft.remark} onChangeText={(value) => updateManualField('remark', value)} placeholder="Write a factual remark for staff review" textAlignVertical="top" style={styles.manualInput} />
              </View>
              <Pressable accessibilityRole="button" disabled={manualSaving} onPress={saveManualUpdate} style={[styles.manualSaveButton, manualSaving && styles.buttonDisabled]}>
                {manualSaving ? <ActivityIndicator size="small" color={BLUE} /> : manualSaved ? <Check size={16} color={BLUE} /> : <Send size={16} color={BLUE} />}
                <Text style={styles.manualSaveButtonText}>{manualSaving ? 'Saving manual preview…' : manualSaved ? 'Manual update saved' : 'Save manual update'}</Text>
              </Pressable>
              {manualStatus ? <Text style={styles.manualStatus}>{manualStatus}</Text> : null}
            </View>

            {showReview ? <>
              <View style={styles.sectionHeader}>
                <View style={styles.flex}><Text style={styles.sectionEyebrow}>REVIEW BEFORE SAVING</Text><Text style={styles.sectionTitle}>Review and edit</Text><Text style={styles.sectionSub}>Include only the sections you want to update.</Text></View>
                <View style={styles.countPill}><Text style={styles.countText}>{selectedCount} selected</Text></View>
              </View>
              {isStale ? <View style={styles.staleNotice}><Clock3 size={17} color={ORANGE} /><Text style={styles.staleText}>The note changed. Prepare a new review before confirming.</Text></View> : null}

            {isSaving || saved ? <UpdateStatusCard
              isSaving={isSaving}
              labels={reviewFields.filter((field) => included[field] && (field === 'attendance' ? attendance.length > 0 : draft[field].trim())).map((field) => ({ attendance: 'Attendance', diary: 'Class diary', syllabus: 'Syllabus review', homework: 'Homework', remark: 'Remark' } as Record<ReviewField, string>)[field])}
              motion={uploadMotion}
              onReview={() => setSaved(false)}
            /> : <>
              <View style={[styles.card, !included.attendance && styles.cardSkipped]}>
              <View style={styles.cardHeader}><View style={[styles.iconTile, styles.attendanceTile]}><UsersRound size={19} color="#B44A52" /></View><View style={styles.flex}><Text style={styles.cardTitle}>Attendance</Text><Text style={styles.cardCopy}>{attendance.length} learner{attendance.length === 1 ? '' : 's'} · unmarked learners default to present</Text></View><SelectButton selected={included.attendance} onPress={() => toggleIncluded('attendance')} onRemove={() => removeReviewField('attendance')} /></View>
                <AttendanceEditor
                  students={attendance}
                  onOpenPicker={() => openAttendancePicker('review')}
                  onStatusChange={(id, status) => { setAttendance((current) => current.map((item) => item.id === id ? { ...item, status } : item)); setSaved(false); }}
                  onRemove={(id) => { setAttendance((current) => current.filter((item) => item.id !== id)); setSaved(false); }}
                  hint="Only learners named with a clear present or absent status are prefilled. Add the rest of the class roster here."
                  warning={attendanceNeedsStatus ? 'Choose Present or Absent for every learner before confirming attendance.' : undefined}
                />
              </View>

              <View style={[styles.card, !included.diary && styles.cardSkipped]}>
                <View style={styles.cardHeader}><View style={[styles.iconTile, styles.diaryTile]}><NotebookPen size={19} color={BLUE} /></View><View style={styles.flex}><Text style={styles.cardTitle}>Class diary</Text><Text style={styles.cardCopy}>Student and family view · today’s class with homework</Text></View><SelectButton selected={included.diary} onPress={() => toggleIncluded('diary')} onRemove={() => removeReviewField('diary')} /></View>
                <View style={styles.diaryPreview}>
                  <View style={styles.parentDiaryHeader}>
                    <View style={styles.parentSubjectIcon}><BookOpenText size={21} color="#2A805D" /></View>
                    <View style={styles.flex}><Text style={styles.parentSubject}>Science</Text><Text style={styles.parentSession}>{`Today's class · Grade 10 · Batch B · ${displayDate(dateKeyDaysAgo(0), true)}`}</Text></View>
                    <View style={styles.parentDraftBadge}><Text style={styles.parentDraftText}>DRAFT</Text></View>
                  </View>
                  <View style={styles.parentDiarySection}>
                    <View style={styles.parentDiarySectionTitle}><NotebookPen size={15} color={BLUE_DARK} /><Text style={styles.parentDiaryLabel}>IN CLASS</Text></View>
                    {editingDiary ? <TextInput accessibilityLabel="Edit the student-facing class diary" multiline value={draft.diary} onChangeText={(value) => updateField('diary', value)} placeholder="Write what the class learned" textAlignVertical="top" style={styles.diaryInput} /> : <Text style={styles.parentDiaryBody}>{draft.diary || 'No class note entered yet.'}</Text>}
                  </View>
                  {draft.homework && included.homework ? <View style={[styles.parentDiarySection, styles.parentHomeworkSection]}>
                    <View style={styles.parentDiarySectionTitle}><Clock3 size={15} color={colors.caution} /><Text style={[styles.parentDiaryLabel, styles.parentHomeworkLabel]}>HOMEWORK</Text><View style={styles.homeworkInclude}><SelectButton selected onPress={() => toggleIncluded('homework')} onRemove={() => removeReviewField('homework')} /></View></View>
                    {editingDiary ? <TextInput accessibilityLabel="Edit homework in the class diary" multiline value={draft.homework} onChangeText={(value) => updateField('homework', value)} placeholder="Write the homework" textAlignVertical="top" style={styles.diaryInput} /> : <Text style={styles.parentDiaryBody}>{draft.homework}</Text>}
                  </View> : draft.homework ? <View style={[styles.parentDiarySection, styles.parentHomeworkSection, styles.homeworkSkipped]}><View style={styles.parentDiarySectionTitle}><Clock3 size={15} color={colors.muted} /><Text style={[styles.parentDiaryLabel, styles.parentHomeworkLabel, styles.skippedLabel]}>HOMEWORK</Text><SelectButton selected={false} onPress={() => toggleIncluded('homework')} /></View><Text style={styles.excludedCopy}>Excluded from the student diary.</Text></View> : null}
                  {included.homework && !draft.homework ? <View style={[styles.parentDiarySection, styles.parentHomeworkSection]}><View style={styles.parentDiarySectionTitle}><Clock3 size={15} color={colors.caution} /><Text style={[styles.parentDiaryLabel, styles.parentHomeworkLabel]}>HOMEWORK</Text><SelectButton selected={false} onPress={() => toggleIncluded('homework')} /></View><TextInput accessibilityLabel="Add homework to the class diary" multiline value={draft.homework} onChangeText={(value) => updateField('homework', value)} placeholder="Add homework for today’s class" textAlignVertical="top" style={styles.diaryInput} /></View> : null}
                  {draft.syllabus.toLowerCase().includes('x topics') ? <Text style={styles.helperText}>The unclear “X topics” count stays out of the student-facing diary.</Text> : null}
                  <Pressable accessibilityRole="button" onPress={() => setEditingDiary((current) => !current)} style={styles.editLink}><Text style={styles.editLinkText}>{editingDiary ? 'Done editing diary' : 'Edit diary'}</Text><ChevronRight size={15} color={BLUE} /></Pressable>
                </View>
              </View>

              <View style={[styles.card, !included.syllabus && styles.cardSkipped]}>
                <View style={styles.cardHeader}><View style={[styles.iconTile, styles.syllabusTile]}><BookOpenText size={19} color="#6750A4" /></View><View style={styles.flex}><Text style={styles.cardTitle}>Syllabus review</Text><Text style={styles.cardCopy}>A diary mention is not counted as progress automatically.</Text></View><SelectButton selected={included.syllabus} onPress={() => toggleIncluded('syllabus')} onRemove={() => removeReviewField('syllabus')} /></View>
                <TextInput accessibilityLabel="Edit the syllabus review suggestion" multiline value={draft.syllabus} onChangeText={(value) => updateField('syllabus', value)} placeholder="Review exact textbook topics before changing progress" textAlignVertical="top" style={styles.suggestionInput} />
                <View style={styles.cautionNote}><ShieldCheck size={16} color={ORANGE} /><Text style={styles.cautionText}>No topic will count as complete until you select and confirm its exact textbook name.</Text></View>
                <Pressable accessibilityRole="button" onPress={() => router.push('/teacher/syllabus')} style={styles.inlineLink}><Text style={styles.inlineLinkText}>Open term plan and diary review</Text><ArrowRight size={16} color={BLUE} /></Pressable>
              </View>

              <View style={[styles.card, styles.privateCard, !included.remark && styles.cardSkipped]}>
                <View style={styles.cardHeader}><View style={[styles.iconTile, styles.privateTile]}><ShieldCheck size={19} color="#9D4660" /></View><View style={styles.flex}><Text style={styles.cardTitle}>Remark</Text><Text style={styles.cardCopy}>Teacher-only · never shown in the student diary</Text></View><SelectButton selected={included.remark} onPress={() => toggleIncluded('remark')} onRemove={() => removeReviewField('remark')} /></View>
                <TextInput accessibilityLabel="Edit private student remark" multiline value={draft.remark} onChangeText={(value) => updateField('remark', value)} placeholder="Write a factual observation for staff review" textAlignVertical="top" style={styles.suggestionInput} />
                <Text style={styles.helperText}>Check the student names and wording. Keep sensitive notes within the school’s staff process.</Text>
              </View>

              <Pressable accessibilityRole="button" disabled={!selectedCount || isSaving || isStale} onPress={saveUpdate} style={[styles.primaryButton, (!selectedCount || isSaving || isStale) && styles.buttonDisabled]}>
                <Send size={17} color={colors.white} />
                <Text style={styles.primaryButtonText}>{`Confirm ${selectedCount} selected section${selectedCount === 1 ? '' : 's'}`}</Text>
              </Pressable>
            </>}
            </> : null}
            <View style={styles.privacyBox}><ShieldCheck size={17} color={colors.positive} /><Text style={styles.privacyText}>These actions update only this on-device preview. Attendance, diary and remarks are not connected to the live database.</Text></View>
          </> : <>
            <View style={styles.workspaceHeading}>
              <View style={styles.workspaceHeadingTop}><View style={styles.headingIcon}><CalendarCheck size={20} color={BLUE} /></View><Text style={styles.workspaceDate}>{displayDate(dateKeyDaysAgo(0), true).toUpperCase()}</Text></View>
              <Text style={styles.workspaceTitle}>Check-in</Text>
              <Text style={styles.workspaceSubtitle}>Your day, syllabus progress, past work, leave requests and school updates.</Text>
            </View>

            <View style={styles.selfCard}>
              <View style={[styles.selfIcon, selfPresent && styles.selfIconDone]}><CalendarCheck size={22} color={selfPresent ? colors.positive : BLUE} /></View>
              <View style={styles.flex}><Text style={styles.cardTitle}>{selfPresent ? 'You’re marked present' : 'Mark yourself present'}</Text><Text style={styles.cardCopy}>{selfPresent ? 'Today’s check-in is in this local preview.' : 'Record your arrival for today.'}</Text></View>
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: selfPresent }} disabled={selfPresent} onPress={() => { setSelfPresent(true); addHistoryRecord('Teacher check-in', 'Marked present for today · Local preview only.'); setNotice('You’re marked present in this local preview.'); }} style={[styles.smallAction, selfPresent && styles.smallActionDone]}><Text style={[styles.smallActionText, selfPresent && styles.smallActionDoneText]}>{selfPresent ? 'Present' : 'Mark present'}</Text></Pressable>
            </View>

            <Section title="My syllabus progress" subtitle="Your assigned subject · Science · Grade 10 · sample preview" icon={<BookOpenText size={19} color={BLUE} />} />
            <View style={styles.progressCard}>
              <View style={styles.progressTop}><View style={styles.flex}><Text style={styles.progressTitle}>Gravitation · Term {syllabusDemoClass.termNumber}</Text><Text style={styles.progressCount}>{confirmedDemoTopics.size} of {syllabusDemoClass.selectedTopicIds.length} planned topics confirmed</Text></View><View style={styles.currentPlanBadge}><Text style={styles.currentPlanBadgeText}>CURRENT</Text></View></View>
              <View style={styles.progressPercentRow}><Text style={styles.progressPercent}>{Math.round(confirmedDemoTopics.size / syllabusDemoClass.selectedTopicIds.length * 100)}%</Text><Text style={styles.progressMeta}>confirmed coverage in this sample</Text></View>
              <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${Math.round(confirmedDemoTopics.size / syllabusDemoClass.selectedTopicIds.length * 100)}%` }]} /></View>
              <Text style={styles.helperText}>The current plan shows chapters. Topic coverage is reviewed separately in the syllabus tracker.</Text>
              <View style={styles.currentPlanActions}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: showCurrentPlan }} onPress={() => setShowCurrentPlan((current) => !current)} style={styles.currentPlanViewButton}><Text style={styles.currentPlanViewText}>{showCurrentPlan ? 'Hide current plan' : 'View current term plan'}</Text><ChevronDown size={16} color={BLUE_DARK} style={{ transform: [{ rotate: showCurrentPlan ? '180deg' : '0deg' }] }} /></Pressable>
              </View>
              {showCurrentPlan ? <View style={styles.currentPlanTopics}>
                <View style={styles.currentPlanTopicsHeader}><Text style={styles.currentPlanTopicsTitle}>Science · Grade 10</Text><Text style={styles.currentPlanTopicsCount}>TERM {syllabusDemoClass.termNumber}</Text></View>
                {draftPlanChapters.map((chapter) => <View key={chapter} style={styles.chapterPlanRow}><BookOpenText size={18} color={BLUE_DARK} /><Text style={styles.currentPlanTopicName}>{chapter}</Text></View>)}
                {editingCurrentPlan ? <>
                  <Text style={styles.planEditorHint}>Choose chapters for the current subject.</Text>
                  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: draftPlanChapters.includes(gravitationCatalog.curriculum.chapter_display_name) }} onPress={() => setDraftPlanChapters((current) => current.includes(gravitationCatalog.curriculum.chapter_display_name) ? current.filter((chapter) => chapter !== gravitationCatalog.curriculum.chapter_display_name) : [...current, gravitationCatalog.curriculum.chapter_display_name])} style={styles.chapterPlanChoice}><View style={[styles.topicStatusDot, draftPlanChapters.includes(gravitationCatalog.curriculum.chapter_display_name) && styles.topicStatusDotDone]} /><Text style={styles.currentPlanTopicName}>{gravitationCatalog.curriculum.chapter_display_name}</Text><Text style={styles.currentPlanTopicNumber}>{draftPlanChapters.includes(gravitationCatalog.curriculum.chapter_display_name) ? 'SELECTED' : 'ADD'}</Text></Pressable>
                  <Pressable accessibilityRole="button" disabled={!planDirty} onPress={() => { setSavedPlanChapters([...draftPlanChapters]); setEditingCurrentPlan(false); }} style={[styles.planSaveButton, !planDirty && styles.buttonDisabled]}><Text style={styles.planSaveButtonText}>Save now</Text></Pressable>
                </> : <Pressable accessibilityRole="button" onPress={() => setEditingCurrentPlan(true)} style={styles.currentPlanEditButton}><NotebookPen size={15} color={colors.white} /><Text style={styles.currentPlanEditText}>Edit current plan</Text></Pressable>}
                <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/teacher/syllabus', params: { term: String(nextTerm) } })} style={styles.nextTermButton}><Text style={styles.nextTermButtonText}>{`Create term ${nextTerm} plan`}</Text><ChevronRight size={15} color={BLUE_DARK} /></Pressable>
                <Text style={styles.currentPlanSampleNote}>Sample plan preview · not connected to the live teacher records.</Text>
              </View> : null}
            </View>

            <Section title="Work history" subtitle="Recent updates, leave requests and class records." icon={<History size={19} color={BLUE} />} />
            <View style={styles.historyToolbar}>
              <View><Text style={styles.historyToolbarTitle}>{viewAllHistory ? `${filteredHistory.length} matching record${filteredHistory.length === 1 ? '' : 's'}` : 'Recent activity'}</Text><Text style={styles.historyToolbarCopy}>{viewAllHistory ? 'Search or filter by date.' : `Showing ${visibleHistory.length} of ${history.length} records.`}</Text></View>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: viewAllHistory }} onPress={() => setViewAllHistory((current) => !current)} style={styles.historyToggle}><Text style={styles.historyToggleText}>{viewAllHistory ? 'Recent only' : 'View all'}</Text><ChevronRight size={15} color={BLUE_DARK} /></Pressable>
            </View>
            {viewAllHistory ? <View style={styles.historyFilterCard}>
              <View style={styles.historySearchRow}><Search size={17} color={colors.muted} /><TextInput accessibilityLabel="Search work history" value={historySearch} onChangeText={setHistorySearch} placeholder="Search history" style={styles.historySearchInput} returnKeyType="search" />{historySearch ? <Pressable accessibilityRole="button" accessibilityLabel="Clear history search" onPress={() => setHistorySearch('')}><X size={16} color={colors.muted} /></Pressable> : null}</View>
              <Text style={styles.historyFilterLabel}>DATE RANGE</Text>
              <View style={styles.historyDateFilters}><View style={styles.historyDateField}><Text style={styles.historyDateCaption}>FROM</Text><TextInput accessibilityLabel="Filter history from date" value={historyFrom} onChangeText={setHistoryFrom} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" style={styles.historyDateInput} /></View><View style={styles.historyDateField}><Text style={styles.historyDateCaption}>TO</Text><TextInput accessibilityLabel="Filter history to date" value={historyTo} onChangeText={setHistoryTo} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" style={styles.historyDateInput} /></View></View>
              {historyFrom && historyTo && historyFrom > historyTo ? <Text style={styles.historyFilterHint}>The start date should be on or before the end date.</Text> : null}
              {historySearch || historyFrom || historyTo ? <Pressable accessibilityRole="button" onPress={() => { setHistorySearch(''); setHistoryFrom(''); setHistoryTo(''); }} style={styles.clearHistoryFilters}><Text style={styles.clearHistoryFiltersText}>Clear filters</Text></Pressable> : null}
            </View> : null}
            {historyGroups.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.historyDaysRow}>
              {historyGroups.map(([group, items]) => <View key={group} style={styles.historyDayCard}>
                <View style={styles.historyDayHeader}><View><Text style={styles.historyDayTitle}>{group}</Text><Text style={styles.historyDayDate}>{displayDate(items[0].dateKey, true)}</Text></View><View style={styles.historyDayCount}><Text style={styles.historyDayCountText}>{items.length}</Text></View></View>
                {items.map((item) => {
                  const expanded = expandedHistory === item.id;
                  return <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={`${item.title}, ${expanded ? 'hide' : 'show'} details`} onPress={() => setExpandedHistory(expanded ? null : item.id)} style={styles.historyDayItem}>
                    <View style={styles.historyDayItemIcon}>{item.title.toLowerCase().includes('attendance') ? <UsersRound size={15} color={BLUE} /> : item.title.toLowerCase().includes('leave') ? <CalendarCheck size={15} color={BLUE} /> : item.title.toLowerCase().includes('homework') ? <FileText size={15} color={BLUE} /> : item.title.toLowerCase().includes('remark') ? <MessageSquareText size={15} color={BLUE} /> : <BookOpenText size={15} color={BLUE} />}</View>
                    <View style={styles.historyItemCopy}><Text style={styles.historyItemTitle} numberOfLines={1}>{item.title}</Text><Text style={styles.historySummary} numberOfLines={expanded ? undefined : 2}>{item.detail}</Text>{expanded ? <Text style={styles.historyMeta}>{displayDate(item.dateKey, true)} · {item.kind === 'SAMPLE' ? 'Sample record' : 'Local preview record'}</Text> : null}</View>
                    <ChevronDown size={15} color={BLUE_DARK} style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }} />
                  </Pressable>;
                })}
              </View>)}
            </ScrollView> : null}
            {!historyGroups.length ? <View style={styles.historyEmpty}><History size={20} color={colors.muted} /><Text style={styles.historyEmptyText}>No work history matches these filters.</Text></View> : null}

            <Section title="Apply for leave" subtitle="Choose how you want to submit the request." icon={<CalendarCheck size={19} color={BLUE} />} />
            <View style={styles.formCard}>
              <View style={styles.leaveChoices}>
                <Pressable accessibilityRole="button" accessibilityState={{ selected: leaveMode === 'write' }} onPress={() => { setLeaveMode('write'); setLeaveStatus(''); }} style={[styles.leaveChoice, leaveMode === 'write' && styles.leaveChoiceActive]}><FileText size={16} color={leaveMode === 'write' ? BLUE : colors.muted} /><Text style={[styles.leaveChoiceText, leaveMode === 'write' && styles.leaveChoiceTextActive]}>Write a request</Text></Pressable>
                <Pressable accessibilityRole="button" accessibilityState={{ selected: leaveMode === 'attach' }} onPress={() => { setLeaveMode('attach'); setLeaveStatus(''); }} style={[styles.leaveChoice, leaveMode === 'attach' && styles.leaveChoiceActive]}><Paperclip size={16} color={leaveMode === 'attach' ? BLUE : colors.muted} /><Text style={[styles.leaveChoiceText, leaveMode === 'attach' && styles.leaveChoiceTextActive]}>Attach a document</Text></Pressable>
              </View>
              <View style={styles.dateFields}><View style={styles.dateField}><Text style={styles.fieldLabel}>FROM · YYYY-MM-DD</Text><TextInput accessibilityLabel="Leave start date, year month day" value={leaveStart} onChangeText={(value) => setLeaveStart(formatDateInput(value))} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" autoCapitalize="none" maxLength={10} style={styles.formInput} /></View><View style={styles.dateField}><Text style={styles.fieldLabel}>TO · YYYY-MM-DD</Text><TextInput accessibilityLabel="Leave end date, year month day" value={leaveEnd} onChangeText={(value) => setLeaveEnd(formatDateInput(value))} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" autoCapitalize="none" maxLength={10} style={styles.formInput} /></View></View>
              {leaveMode === 'write' ? <><Text style={styles.fieldLabel}>YOUR REQUEST</Text><TextInput accessibilityLabel="Leave request reason" multiline value={leaveReason} onChangeText={setLeaveReason} placeholder="Write a short message for the school administrator." textAlignVertical="top" style={styles.reasonInput} /></> : <View style={styles.attachmentBox}>
                <View style={styles.attachmentIcon}><Paperclip size={19} color={BLUE} /></View><View style={styles.flex}><Text style={styles.cardTitle}>{leaveDocument?.name ?? 'Supporting document'}</Text><Text style={styles.cardCopy}>{leaveDocument ? 'Selected on this device · not uploaded' : 'Choose a PDF or image up to 10 MB.'}</Text></View>
                <Pressable accessibilityRole="button" onPress={chooseLeaveDocument} style={styles.chooseFileButton}><Text style={styles.chooseFileText}>{leaveDocument ? 'Change' : 'Choose file'}</Text></Pressable>
              </View>}
              <Pressable accessibilityRole="button" onPress={submitLeave} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Save leave application preview</Text><Send size={17} color={colors.white} /></Pressable>
              {leaveStatus ? <View style={styles.statusNote}><Clock3 size={16} color={ORANGE} /><Text style={styles.statusText}>{leaveStatus}</Text></View> : null}
              <Text style={styles.smallDisclaimer}>Preview only. This request and any selected file stay on this device and are not sent to the school.</Text>
            </View>

            <Section title="Announcements and alerts" subtitle="Read and reply." icon={<Bell size={19} color={BLUE} />} />
            {announcements.map((item) => <View key={item.id} style={[styles.announcementCard, !item.read && styles.announcementUnread]}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Open ${item.title}`} onPress={() => { setOpenAnnouncementId(item.id); markAnnouncementRead(item.id); }} style={styles.announcementHeader}><Text style={styles.cardTitle}>{item.title}</Text><Text style={[styles.readPill, !item.read && styles.newPill]}>{item.read ? 'READ' : 'NEW'}</Text></Pressable>
              <Text style={styles.cardCopy}>{item.body}</Text><Text style={styles.timeText}>{item.time}</Text>
              {item.replySent ? <View style={styles.replySent}><Text style={styles.replySentLabel}>YOUR REPLY</Text><Text style={styles.replySentText}>{item.replySent}</Text></View> : <>
                <TextInput accessibilityLabel={`Ask a question about ${item.title}`} value={item.replyDraft} onChangeText={(value) => setAnnouncements((current) => current.map((noticeItem) => noticeItem.id === item.id ? { ...noticeItem, replyDraft: value } : noticeItem))} placeholder="Ask anything…" style={styles.replyInput} />
                <View style={styles.announcementActions}>
                  {!item.read ? <Pressable accessibilityRole="button" onPress={() => markAnnouncementRead(item.id)} style={styles.readButton}><Text style={styles.readButtonText}>Mark as read</Text></Pressable> : <Text style={styles.readOnceText}>You’ve read this notice</Text>}
                  {item.replyDraft.trim() ? <Pressable accessibilityRole="button" onPress={() => sendReply(item.id)} style={styles.sendReplyButton}><Text style={styles.sendReplyText}>Send question</Text><ArrowRight size={15} color={BLUE} /></Pressable> : null}
                </View>
              </>}
            </View>)}
            <Section title="Salary issued" subtitle="Receipts for salary payments recorded by the school." icon={<ReceiptText size={19} color={BLUE} />} />
            <View style={styles.salaryIssuedCard}>
              <Text style={styles.salaryIssuedLabel}>TEACHER PROFILE · DEMO</Text>
              <View style={styles.salaryTeacherFilters}>{salaryTeachers.map((teacher) => <Pressable key={teacher} accessibilityRole="button" accessibilityState={{ selected: salaryTeacher === teacher }} onPress={() => setSalaryTeacher(teacher)} style={[styles.historyToggle, salaryTeacher === teacher && styles.salaryTeacherActive]}><Text style={[styles.historyToggleText, salaryTeacher === teacher && styles.salaryTeacherActiveText]}>{teacher}</Text></Pressable>)}</View>
              <Text style={styles.salaryIssuedLabel}>PAYMENT DATE</Text>
              <View style={styles.salaryTeacherFilters}>{(['This month', 'Last 3 months', 'This year', 'All dates'] as const).map((range) => <Pressable key={range} accessibilityRole="button" accessibilityState={{ selected: salaryDateRange === range }} onPress={() => setSalaryDateRange(range)} style={[styles.historyToggle, salaryDateRange === range && styles.salaryTeacherActive]}><Text style={[styles.historyToggleText, salaryDateRange === range && styles.salaryTeacherActiveText]}>{range}</Text></Pressable>)}</View>
              {visibleSalaryReceipts.length ? visibleSalaryReceipts.map((receipt) => <View key={receipt.id} style={styles.salaryReceiptCard}>
                <View style={styles.salaryReceiptIcon}><ReceiptText size={18} color={BLUE_DARK} /></View>
                <View style={styles.salaryReceiptContent}><Text style={styles.salaryReceiptTitle}>Salary payment receipt</Text><Text style={styles.cardCopy}>{receipt.id} · {new Date(receipt.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Text><Text style={styles.salaryReceiptAmount}>₹{receipt.paid.toLocaleString('en-IN')} <Text style={styles.cardCopy}>of ₹{receipt.total.toLocaleString('en-IN')}</Text></Text><Text style={styles.cardCopy}>Paid by {receipt.method}</Text>
                  <Pressable accessibilityRole="button" accessibilityState={{ expanded: expandedSalaryReceipt === receipt.id }} onPress={() => setExpandedSalaryReceipt((current) => current === receipt.id ? null : receipt.id)} style={styles.salaryViewButton}><Text style={styles.salaryViewButtonText}>{expandedSalaryReceipt === receipt.id ? 'Hide receipt' : 'View receipt'}</Text><ChevronDown size={15} color={BLUE_DARK} style={{ transform: [{ rotate: expandedSalaryReceipt === receipt.id ? '180deg' : '0deg' }] }} /></Pressable>
                  {expandedSalaryReceipt === receipt.id ? <View style={styles.salaryReceiptDetails}><Text style={styles.salaryReceiptDetailsTitle}>RECEIPT DETAILS</Text><Text style={styles.cardCopy}>Teacher: {receipt.teacher}</Text><Text style={styles.cardCopy}>Payment date: {new Date(receipt.createdAt).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' })}</Text><Text style={styles.cardCopy}>Salary amount: ₹{receipt.total.toLocaleString('en-IN')}</Text><Text style={styles.cardCopy}>Installment paid: ₹{receipt.paid.toLocaleString('en-IN')}</Text><Text style={styles.cardCopy}>Payment method: {receipt.method}</Text></View> : null}
                </View>
              </View>) : <View style={styles.salaryEmpty}><ReceiptText size={21} color={colors.muted} /><Text style={styles.salaryEmptyTitle}>No salary receipts in this period</Text><Text style={styles.cardCopy}>Issued receipts for {salaryTeacher} will appear here.</Text></View>}
              <Text style={styles.salaryDemoNote}>Demo workspace view. Receipts are shared from the local admin preview and are not yet connected to a live teacher account.</Text>
            </View>
            <View style={styles.privacyBox}><ShieldCheck size={17} color={colors.positive} /><Text style={styles.privacyText}>Check-in, history, leave requests, replies and read status are local preview data. This screen does not write to Supabase.</Text></View>
          </>}
        </ScrollView>
        <View style={styles.bottomNav}>
          <NavItem label="Daily update" active={page === 'update'} icon={<MessageSquareText size={20} color={page === 'update' ? BLUE : colors.muted} />} onPress={() => { setPage('update'); setNotice(''); }} />
          <NavItem label="Check-in" active={page === 'workspace'} icon={<CalendarCheck size={20} color={page === 'workspace' ? BLUE : colors.muted} />} onPress={() => { setPage('workspace'); setNotice(''); }} />
        </View>
      </View>
      <Modal visible={attendancePickerTarget !== null} transparent animationType="slide" onRequestClose={closeAttendancePicker}>
        <View style={styles.pickerBackdrop}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close student roster" onPress={closeAttendancePicker} style={styles.pickerScrim} />
        <View accessibilityRole="dialog" accessibilityLabel="Choose students to add to attendance" accessibilityViewIsModal style={styles.pickerSheet}>
            <View style={styles.pickerHandle} />
            <View style={styles.pickerHeader}>
              <View style={styles.flex}><Text style={styles.pickerTitle}>Grade 10 · Batch B</Text><Text style={styles.pickerSubtitle}>Choose students to add to attendance</Text></View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close student roster" onPress={closeAttendancePicker} style={styles.pickerClose}><X size={19} color={colors.ink} /></Pressable>
            </View>
            <View style={styles.pickerSampleNote}><ShieldCheck size={15} color={colors.caution} /><Text style={styles.pickerSampleText}>Past-absence counts are sample history only. Added students stay unmarked.</Text></View>
            <View style={styles.pickerSearchRow}><Search size={17} color={colors.muted} /><TextInput accessibilityLabel="Search all students in the batch" value={rosterSearch} onChangeText={setRosterSearch} placeholder="Search all students" style={styles.pickerSearchInput} autoCapitalize="words" returnKeyType="search" />{rosterSearch ? <Pressable accessibilityRole="button" accessibilityLabel="Clear student search" onPress={() => setRosterSearch('')}><X size={16} color={colors.muted} /></Pressable> : null}</View>
            <Text style={styles.pickerListCount}>{rosterSearch ? `${pickerRoster.length} matching student${pickerRoster.length === 1 ? '' : 's'}` : `${pickerRoster.length} of ${sortedRoster.length} students · most prior absences first`}</Text>
            <ScrollView style={styles.pickerList} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {pickerRoster.map((student) => {
                const selectedList = attendancePickerTarget === 'manual' ? manualAttendance : attendance;
                const selectedStudent = selectedList.find((item) => item.id === student.id);
                const alreadyAdded = Boolean(selectedStudent);
                return <View key={student.id} style={styles.pickerStudentRow}>
                  <View style={styles.pickerAvatar}><Text style={styles.pickerAvatarText}>{student.name.charAt(0)}</Text></View>
                  <View style={styles.pickerStudentCopy}><Text style={styles.pickerStudentName}>{student.name}</Text><Text style={styles.pickerStudentMeta}>{student.previousAbsences} previous absence{student.previousAbsences === 1 ? '' : 's'} · sample</Text></View>
                  {!alreadyAdded ? <Pressable accessibilityRole="button" onPress={() => attendancePickerTarget && addRosterStudent(attendancePickerTarget, student)} style={styles.pickerAddButton}><Text style={styles.pickerAddText}>Add</Text></Pressable> : <View style={styles.pickerStatusActions}><Pressable accessibilityRole="button" accessibilityLabel={`Mark ${student.name} present`} accessibilityState={{ selected: selectedStudent?.status === 'present' }} onPress={() => attendancePickerTarget === 'manual' ? updateManualAttendance(student.id, 'present') : setAttendance((current) => current.map((item) => item.id === student.id ? { ...item, status: 'present' } : item))} style={[styles.pickerStatusButton, selectedStudent?.status === 'present' && styles.presentSelected]}><Text style={[styles.pickerStatusText, selectedStudent?.status === 'present' && styles.presentText]}>Present</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`Mark ${student.name} absent`} accessibilityState={{ selected: selectedStudent?.status === 'absent' }} onPress={() => attendancePickerTarget === 'manual' ? updateManualAttendance(student.id, 'absent') : setAttendance((current) => current.map((item) => item.id === student.id ? { ...item, status: 'absent' } : item))} style={[styles.pickerStatusButton, selectedStudent?.status === 'absent' && styles.absentSelected]}><Text style={[styles.pickerStatusText, selectedStudent?.status === 'absent' && styles.absentText]}>Absent</Text></Pressable></View>}
                </View>;
              })}
              {!pickerRoster.length ? <View style={styles.pickerNoResults}><Text style={styles.pickerNoResultsTitle}>No student found</Text><Text style={styles.pickerNoResultsCopy}>Try another name to search the full batch list.</Text></View> : null}
            </ScrollView>
            {!rosterSearch && sortedRoster.length > 6 ? <Pressable accessibilityRole="button" accessibilityState={{ expanded: showMoreRoster }} onPress={() => setShowMoreRoster((current) => !current)} style={styles.pickerShowMore}><Text style={styles.pickerShowMoreText}>{showMoreRoster ? 'Show fewer students' : `Show more · ${sortedRoster.length - 6} more students`}</Text><ChevronDown size={16} color={BLUE_DARK} style={{ transform: [{ rotate: showMoreRoster ? '180deg' : '0deg' }] }} /></Pressable> : null}
            <Text style={styles.pickerFooter}>Added students default to Present when saved. Change anyone to Absent before confirming.</Text>
          </View>
        </View>
      </Modal>
      <Modal visible={Boolean(openAnnouncement)} transparent animationType="slide" onRequestClose={() => setOpenAnnouncementId(null)}>
        <View style={[styles.mailBackdrop, Platform.OS === 'web' ? styles.mailBackdropWeb : null]}><Pressable accessibilityRole="button" accessibilityLabel="Close announcement" onPress={() => setOpenAnnouncementId(null)} style={styles.pickerScrim} /><View accessibilityRole="dialog" accessibilityLabel="Announcement" accessibilityViewIsModal style={styles.mailSheet}>
          <View style={styles.mailToolbar}><Text style={styles.mailToolbarTitle}>Announcement</Text><Pressable accessibilityRole="button" accessibilityLabel="Close announcement" onPress={() => setOpenAnnouncementId(null)} style={styles.pickerClose}><X size={19} color={colors.ink} /></Pressable></View>
          {openAnnouncement ? <ScrollView style={{ flexShrink: 1 }} keyboardShouldPersistTaps="always"><Text style={styles.mailSubject}>{openAnnouncement.title}</Text><View style={styles.mailSenderRow}><View style={styles.mailAvatar}><Bell size={17} color={BLUE_DARK} /></View><View style={styles.flex}><Text style={styles.mailSender}>Sandyboard Administration</Text><Text style={styles.mailTo}>to Riya · {openAnnouncement.time}</Text></View></View><View style={styles.mailDivider} /><Text style={styles.mailBody}>{openAnnouncement.body}</Text>
            {!openAnnouncement.read ? <Pressable onPress={() => markAnnouncementRead(openAnnouncement.id)} style={styles.mailReadButton}><Text style={styles.mailReadText}>Mark as read</Text></Pressable> : null}
            {openAnnouncement.replySent ? <View style={styles.replySent}><Text style={styles.replySentLabel}>YOUR QUESTION</Text><Text style={styles.replySentText}>{openAnnouncement.replySent}</Text></View> : <><Text style={styles.mailReplyLabel}>Ask anything</Text><TextInput accessibilityLabel="Ask a question about this announcement" value={openAnnouncement.replyDraft} onChangeText={(value) => setAnnouncements((current) => current.map((item) => item.id === openAnnouncement.id ? { ...item, replyDraft: value } : item))} placeholder="Write a question…" multiline style={styles.mailReplyInput} /></>}
          </ScrollView> : null}
          {openAnnouncement && !openAnnouncement.replySent ? <Pressable accessibilityRole="button" accessibilityLabel="Send question" disabled={!openAnnouncement.replyDraft.trim()} onPress={() => sendReply(openAnnouncement.id)} style={[styles.mailSendButton, !openAnnouncement.replyDraft.trim() && styles.buttonDisabled]}><Text style={styles.mailSendText}>Send question</Text><Send size={15} color={colors.white} /></Pressable> : null}
        </View></View>
      </Modal>
    </SafeAreaView>
  );
}

const BLUE = '#3556C8';
const BLUE_DARK = '#263F9C';
const BLUE_TINT = '#EAF0FF';
const ORANGE = '#986314';

const AnimatedNativePressable = Animated.createAnimatedComponent(NativePressable);
type MotionPressableProps = Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> };

function Pressable({ style, onPressIn, onPressOut, ...props }: MotionPressableProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const pressIn = (event: Parameters<NonNullable<typeof onPressIn>>[0]) => {
    scale.stopAnimation();
    Animated.timing(scale, { toValue: 0.985, duration: 85, useNativeDriver: true }).start();
    onPressIn?.(event);
  };
  const pressOut = (event: Parameters<NonNullable<typeof onPressOut>>[0]) => {
    Animated.spring(scale, { toValue: 1, tension: 270, friction: 15, useNativeDriver: true }).start();
    onPressOut?.(event);
  };
  return <AnimatedNativePressable {...props} onPressIn={pressIn} onPressOut={pressOut} style={[style, { transform: [{ scale }] }]} />;
}

function SelectButton({ selected, onPress, onRemove }: { selected: boolean; onPress: () => void; onRemove?: () => void }) {
  return <View style={styles.sectionActions}><Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.selectButton, selected && styles.selectButtonOn]}><Text style={[styles.selectButtonText, selected && styles.selectButtonTextOn]}>{selected ? 'INCLUDE' : 'SKIP'}</Text></Pressable>{onRemove ? <Pressable accessibilityRole="button" accessibilityLabel="Remove this section" onPress={onRemove} style={styles.sectionRemove}><X size={15} color="#A43F45" /></Pressable> : null}</View>;
}

function AttendanceEditor({ students, onOpenPicker, onStatusChange, onRemove, hint, warning, frequentSuggestions = [], onSelectSuggested }: {
  students: StudentAttendance[];
  onOpenPicker: () => void;
  onStatusChange: (id: string, status: StudentAttendance['status']) => void;
  onRemove: (id: string) => void;
  hint: string;
  warning?: string;
  frequentSuggestions?: StudentRosterEntry[];
  onSelectSuggested?: (student: StudentRosterEntry) => void;
}) {
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Search or add a student" onPress={onOpenPicker} style={styles.rosterSearchTrigger}><Search size={17} color={colors.muted} /><Text style={styles.rosterSearchTriggerText}>Search or add a student…</Text><ChevronRight size={16} color={colors.muted} /></Pressable>
    {frequentSuggestions.length ? <View style={styles.absenceSuggestions}>
      <View style={styles.suggestionsHeader}><View><Text style={styles.suggestionsTitle}>Often absent before</Text><Text style={styles.suggestionsCaption}>Top 3 · previous sample history</Text></View><View style={styles.sampleCountPill}><Text style={styles.sampleCountText}>SAMPLE</Text></View></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.suggestionsRow}>
        {frequentSuggestions.map((student) => {
          const alreadyAdded = students.some((item) => item.id === student.id);
          return <Pressable key={student.id} accessibilityRole="button" accessibilityState={{ disabled: alreadyAdded }} disabled={alreadyAdded} onPress={() => onSelectSuggested?.(student)} style={[styles.suggestionCard, alreadyAdded && styles.suggestionCardAdded]}>
            <View style={styles.suggestionCardTop}><View style={styles.suggestionInitial}><Text style={styles.suggestionInitialText}>{student.name.charAt(0)}</Text></View><Text style={[styles.suggestionAction, alreadyAdded && styles.suggestionActionAdded]}>{alreadyAdded ? 'Added' : '+ Add'}</Text></View>
            <Text style={styles.suggestionName} numberOfLines={1}>{student.name}</Text><Text style={styles.suggestionAbsenceCount}>{student.previousAbsences} previous absences</Text>
          </Pressable>;
        })}
      </ScrollView>
      <Text style={styles.suggestionSafetyNote}>Suggestions only. No one is marked absent automatically.</Text>
    </View> : null}
    {students.length ? <View style={styles.studentList}>{students.map((student) => <View key={student.id} style={styles.studentRow}>
      <View style={styles.studentAvatar}><Text style={styles.studentAvatarText}>{student.name.trim().charAt(0).toUpperCase()}</Text></View>
      <View style={styles.studentNameBlock}><Text style={styles.studentName} numberOfLines={1}>{student.name}</Text>{student.status === 'unmarked' ? <Text style={styles.statusNeeded}>Choose status</Text> : null}</View>
      <View style={styles.attendanceActions}>
        <Pressable accessibilityRole="button" accessibilityState={{ selected: student.status === 'present' }} onPress={() => onStatusChange(student.id, 'present')} style={[styles.statusButton, student.status === 'present' && styles.presentSelected]}><Text style={[styles.statusButtonText, student.status === 'present' && styles.presentText]}>Present</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ selected: student.status === 'absent' }} onPress={() => onStatusChange(student.id, 'absent')} style={[styles.statusButton, student.status === 'absent' && styles.absentSelected]}><Text style={[styles.statusButtonText, student.status === 'absent' && styles.absentText]}>Absent</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${student.name} from this attendance list`} onPress={() => onRemove(student.id)} style={styles.removeButton}><Trash2 size={16} color={colors.muted} /></Pressable>
      </View>
    </View>)}</View> : <Text style={styles.emptyRoster}>No learners are listed yet. Choose students from the batch roster below.</Text>}
    <Text style={[styles.helperText, warning && styles.attendanceWarning]}>{warning ?? hint}</Text>
  </>;
}

function UpdateStatusCard({ isSaving, labels, motion, onReview }: { isSaving: boolean; labels: string[]; motion: Animated.Value; onReview: () => void }) {
  const sheenPosition = motion.interpolate({ inputRange: [0, 1], outputRange: [-390, 390] });
  return <Animated.View style={[styles.uploadSummaryCard, isSaving && styles.uploadingCard, { opacity: isSaving ? 0.72 : 1 }]}>
    <View style={styles.uploadHeader}><View style={styles.uploadIcon}><BookOpenText size={20} color={BLUE} /></View><View style={styles.flex}><Text style={styles.uploadTitle}>Today’s class update</Text><Text style={styles.uploadCopy} numberOfLines={2}>{labels.join(' · ')}</Text></View><View style={[styles.uploadStatus, isSaving ? styles.uploadStatusWorking : styles.uploadStatusComplete]}><Text style={[styles.uploadStatusText, isSaving ? styles.uploadStatusTextWorking : styles.uploadStatusTextComplete]}>{isSaving ? 'UPDATING' : 'UPDATED'}</Text></View></View>
    <Text style={styles.uploadDetail}>{isSaving ? 'Updating the local preview…' : 'Your selected sections are saved in this preview.'}</Text>
    {isSaving ? <Animated.View pointerEvents="none" style={[styles.uploadSheen, { transform: [{ translateX: sheenPosition }] }]} /> : <Pressable accessibilityRole="button" onPress={onReview} style={styles.uploadReview}><Text style={styles.uploadReviewText}>Edit this update</Text><ChevronRight size={15} color={BLUE} /></Pressable>}
  </Animated.View>;
}

function Section({ title, subtitle, icon }: { title: string; subtitle: string; icon: React.ReactNode }) {
  return <View style={styles.sectionHeader}><View style={styles.sectionTitleBlock}><View style={styles.sectionIcon}>{icon}</View><View style={styles.flex}><Text style={styles.sectionTitle}>{title}</Text><Text style={styles.sectionSub}>{subtitle}</Text></View></View></View>;
}

function ManualFieldHeading({ title, subtitle, icon }: { title: string; subtitle: string; icon: React.ReactNode }) {
  return <View style={styles.manualHeading}><View style={styles.manualHeadingIcon}>{icon}</View><View style={styles.flex}><Text style={styles.manualHeadingTitle}>{title}</Text><Text style={styles.manualHeadingSubtitle}>{subtitle}</Text></View></View>;
}

function NavItem({ label, active, icon, onPress }: { label: string; active: boolean; icon: React.ReactNode; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress} style={[styles.navItem, active && styles.navItemActive]}>{icon}<Text style={[styles.navLabel, active && styles.navLabelActive]}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  manualSubcard: { padding: 13, borderWidth: 1, borderColor: '#DDE2EC', borderRadius: 16, backgroundColor: colors.surface, marginTop: 10 }, manualHeading: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }, manualHeadingIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: BLUE_TINT }, manualHeadingTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' }, manualHeadingSubtitle: { color: colors.muted, fontSize: 11, lineHeight: 15, marginTop: 2 }, sectionActions: { flexDirection: 'row', alignItems: 'center', gap: 5 }, sectionRemove: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#F9ECEC' },
  headerBell: { position: 'relative', width: 39, height: 39, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.surface, marginRight: 9 }, bellDot: { position: 'absolute', top: 6, right: 6, width: 9, height: 9, borderRadius: 5, backgroundColor: '#D23F4A', borderWidth: 1, borderColor: colors.surface },
  pickerStatusActions: { flexDirection: 'row', gap: 5 }, pickerStatusButton: { minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: '#F1F2F5', paddingHorizontal: 8 }, pickerStatusText: { color: '#606A7A', fontSize: 11, fontWeight: '700' }, planSaveButton: { minHeight: 43, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: BLUE, marginTop: 12 }, planSaveButtonText: { color: colors.white, fontSize: 12, fontWeight: '800' },
  chapterPlanRow: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 11, borderWidth: 1, borderColor: '#DDE2EC', borderRadius: 12, backgroundColor: '#FBFCFF', marginTop: 8 }, chapterPlanChoice: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, borderWidth: 1, borderColor: '#DDE2EC', borderRadius: 12, backgroundColor: colors.surface, marginTop: 8 }, planEditorHint: { color: colors.muted, fontSize: 11, marginTop: 12 }, nextTermButton: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 8 }, nextTermButtonText: { color: BLUE_DARK, fontSize: 11, fontWeight: '800' },
  mailBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(20,28,42,0.32)' }, mailBackdropWeb: { position: 'fixed' as any, zIndex: 100, top: 0, right: 0, bottom: 0, left: 0 }, mailSheet: { position: 'relative', zIndex: 1, maxHeight: '88%', backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 15, paddingBottom: 25 }, mailToolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 13, borderBottomWidth: 1, borderBottomColor: '#E6E8ED' }, mailToolbarTitle: { color: colors.muted, fontSize: 12, fontWeight: '800', letterSpacing: .6 }, mailSubject: { color: colors.ink, fontSize: 22, lineHeight: 29, fontWeight: '800', marginTop: 18 }, mailSenderRow: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 18 }, mailAvatar: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 19, backgroundColor: BLUE_TINT }, mailSender: { color: colors.ink, fontSize: 13, fontWeight: '800' }, mailTo: { color: colors.muted, fontSize: 11, marginTop: 3 }, mailDivider: { height: 1, backgroundColor: '#ECEEF2', marginTop: 17 }, mailBody: { color: '#354052', fontSize: 15, lineHeight: 23, marginTop: 18, marginBottom: 18 }, mailReadButton: { alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 10, backgroundColor: BLUE_TINT }, mailReadText: { color: BLUE_DARK, fontSize: 11, fontWeight: '800' }, mailReplyLabel: { color: BLUE_DARK, fontSize: 11, fontWeight: '800', marginTop: 17 }, mailReplyInput: { minHeight: 78, borderWidth: 1, borderColor: '#DDE2EC', borderRadius: 13, backgroundColor: '#FCFCFE', color: colors.ink, fontSize: 13, lineHeight: 19, padding: 11, marginTop: 8 }, mailSendButton: { minHeight: 43, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12, backgroundColor: BLUE, marginTop: 9 }, mailSendText: { color: colors.white, fontSize: 12, fontWeight: '800' },
  attendanceWarning: { color: '#A43F45', fontWeight: '700' },
  studentNameBlock: { flex: 1, minWidth: 42 }, statusNeeded: { color: ORANGE, fontSize: 11, fontWeight: '700', marginTop: 2 },
  parentDiaryHeader: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 }, parentSubjectIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: '#E8F4ED', alignItems: 'center', justifyContent: 'center' }, parentSubject: { color: colors.ink, fontSize: 15, fontWeight: '700' }, parentSession: { color: colors.muted, fontSize: 11, marginTop: 3 }, parentDraftBadge: { borderRadius: radii.pill, backgroundColor: BLUE_TINT, paddingHorizontal: 9, paddingVertical: 6 }, parentDraftText: { color: BLUE_DARK, fontSize: 11, fontWeight: '800', letterSpacing: .3 }, parentDiarySection: { marginTop: 15 }, parentDiarySectionTitle: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 6 }, parentDiaryLabel: { color: BLUE_DARK, fontSize: 11, letterSpacing: .8, fontWeight: '800' }, parentDiaryBody: { color: colors.ink, fontSize: 14, lineHeight: 21, paddingLeft: 22 }, parentHomeworkSection: { borderTopWidth: 1, borderTopColor: '#F0EEE7', paddingTop: 13 }, parentHomeworkLabel: { color: colors.caution }, homeworkInclude: { marginLeft: 'auto' }, excludedCopy: { color: '#737C8B', fontSize: 12, lineHeight: 17, paddingLeft: 22 },
  manualCard: { padding: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: '#DDE2EC', borderRadius: 18, marginBottom: 12 }, manualFieldTitle: { color: BLUE_DARK, fontSize: 11, letterSpacing: .7, fontWeight: '800', marginTop: 12, marginBottom: 5 }, manualInput: { minHeight: 65, borderWidth: 1, borderColor: '#DDE2EC', borderRadius: radii.md, paddingHorizontal: 11, paddingVertical: 10, color: colors.ink, backgroundColor: '#FCFCFE', fontSize: 14, lineHeight: 20 }, manualSaveButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: '#B8C7F2', borderRadius: radii.md, backgroundColor: BLUE_TINT, marginTop: 14 }, manualSaveButtonText: { color: BLUE_DARK, fontSize: 13, fontWeight: '800' }, manualStatus: { color: '#53617A', fontSize: 12, lineHeight: 17, marginTop: 9 },
  uploadSummaryCard: { position: 'relative', overflow: 'hidden', borderWidth: 1, borderColor: '#C7D2F2', borderRadius: 18, backgroundColor: '#F7F9FF', padding: 15, marginBottom: 13 }, uploadingCard: { backgroundColor: '#E9EBF1', borderColor: '#CDD2DE' }, uploadHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 }, uploadIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: '#E0E8FF', alignItems: 'center', justifyContent: 'center' }, uploadTitle: { color: colors.ink, fontSize: 16, fontWeight: '800' }, uploadCopy: { color: '#596579', fontSize: 12, lineHeight: 17, marginTop: 3 }, uploadStatus: { borderRadius: radii.pill, paddingHorizontal: 9, paddingVertical: 6 }, uploadStatusWorking: { backgroundColor: '#D8DCE5' }, uploadStatusComplete: { backgroundColor: '#DDF2E7' }, uploadStatusText: { fontSize: 11, fontWeight: '800', letterSpacing: .35 }, uploadStatusTextWorking: { color: '#596579' }, uploadStatusTextComplete: { color: '#236B48' }, uploadDetail: { color: '#596579', fontSize: 12, marginTop: 11 }, uploadSheen: { position: 'absolute', top: -18, bottom: -18, width: 58, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.65)' }, uploadReview: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 10, alignSelf: 'flex-start' }, uploadReviewText: { color: BLUE, fontSize: 12, fontWeight: '800' },
  safeArea: { flex: 1, backgroundColor: colors.canvas }, page: { flex: 1 }, content: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 30 }, flex: { flex: 1, minWidth: 0 },
  header: { minHeight: 52, flexDirection: 'row', alignItems: 'center', marginBottom: 13 }, brandMark: { width: 36, height: 36, borderRadius: 12, backgroundColor: BLUE_DARK, padding: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 3, marginRight: 11 }, markSquare: { width: 7, height: 7, backgroundColor: '#FFD36A', borderRadius: 2 }, markAccent: { backgroundColor: '#78D0BC' }, brand: { color: colors.ink, fontSize: 16, fontWeight: '800', letterSpacing: -.2 }, brandSub: { color: BLUE_DARK, fontSize: 11, letterSpacing: 1, fontWeight: '800', marginTop: 2 }, demoPill: { backgroundColor: '#EAF0FF', borderRadius: radii.pill, paddingHorizontal: 10, paddingVertical: 6 }, demoPillText: { color: BLUE_DARK, fontSize: 11, letterSpacing: .5, fontWeight: '800' },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: 12, marginBottom: 14, borderRadius: radii.md, backgroundColor: '#E8F5EE', borderWidth: 1, borderColor: '#B9E2CE' }, noticeText: { flex: 1, color: '#216849', fontSize: 13, lineHeight: 19, fontWeight: '600' },
  greetingHero: { backgroundColor: '#E8EEFF', borderColor: '#D5DEFF', borderWidth: 1, borderRadius: 22, padding: 18, marginBottom: 13 }, greetingHeroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, heroEyebrow: { color: BLUE_DARK, fontSize: 11, letterSpacing: .8, fontWeight: '800', flex: 1 }, heroTitle: { color: '#1E2C52', fontSize: 27, lineHeight: 34, fontWeight: '800', letterSpacing: -.7, marginTop: 12 }, heroSubtitle: { color: '#485778', fontSize: 14, lineHeight: 20, marginTop: 3 }, heroFooter: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, backgroundColor: '#DDE6FF', paddingHorizontal: 11, paddingVertical: 9, borderRadius: 13, marginTop: 15 }, heroFooterText: { color: '#31477E', fontSize: 12, fontWeight: '700' }, heroDivider: { height: 15, width: 1, backgroundColor: '#AAB9E8', marginHorizontal: 2 }, avatar: { width: 41, height: 41, borderRadius: 15, backgroundColor: '#FFD573', alignItems: 'center', justifyContent: 'center', marginLeft: 10, borderWidth: 2, borderColor: '#FFF1CA' }, avatarText: { color: '#553D14', fontSize: 17, fontWeight: '900' },
  classContext: { flexDirection: 'row', alignItems: 'center', gap: 11, borderRadius: radii.lg, borderWidth: 1, borderColor: '#DDE2EE', backgroundColor: colors.surface, padding: 14, marginBottom: 14 }, contextIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: BLUE_TINT, alignItems: 'center', justifyContent: 'center' }, cardTitle: { color: colors.ink, fontSize: 16, lineHeight: 22, fontWeight: '700' }, cardCopy: { color: '#596579', fontSize: 13, lineHeight: 18, marginTop: 3 },
  capturePanel: { borderRadius: 21, padding: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: '#D5DDF6', marginBottom: 22 }, capturePanelTop: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 14 }, micBadge: { width: 47, height: 47, borderRadius: 16, backgroundColor: BLUE_TINT, alignItems: 'center', justifyContent: 'center' }, captureTitle: { color: colors.ink, fontSize: 17, lineHeight: 23, fontWeight: '800' }, captureCopy: { color: '#596579', fontSize: 13, lineHeight: 18, marginTop: 3 }, messageInput: { minHeight: 112, borderWidth: 1, borderColor: '#D9DFEA', borderRadius: radii.md, backgroundColor: '#FCFCFE', color: colors.ink, fontSize: 14, lineHeight: 21, padding: 13 }, prepareButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, borderRadius: radii.md, backgroundColor: BLUE, marginTop: 11 }, prepareButtonText: { color: colors.white, fontSize: 14, fontWeight: '800' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, marginTop: 9 }, sectionTitleBlock: { flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 }, sectionIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: BLUE_TINT, alignItems: 'center', justifyContent: 'center' }, sectionEyebrow: { color: BLUE_DARK, fontSize: 11, letterSpacing: .85, fontWeight: '800', marginBottom: 4 }, sectionTitle: { color: colors.ink, fontSize: 21, lineHeight: 27, fontWeight: '800', letterSpacing: -.3 }, sectionSub: { color: '#596579', fontSize: 13, lineHeight: 18, marginTop: 3 }, countPill: { paddingHorizontal: 10, paddingVertical: 7, backgroundColor: BLUE_TINT, borderRadius: radii.pill, marginLeft: 8 }, countText: { color: BLUE_DARK, fontSize: 11, fontWeight: '800' }, staleNotice: { flexDirection: 'row', gap: 9, backgroundColor: '#FFF4E1', borderColor: '#F0D8A8', borderWidth: 1, borderRadius: radii.md, padding: 12, marginBottom: 12 }, staleText: { flex: 1, color: '#704A12', fontSize: 13, lineHeight: 19, fontWeight: '600' },
  card: { position: 'relative', overflow: 'hidden', backgroundColor: colors.surface, borderColor: '#DDE2EC', borderWidth: 1, borderRadius: 18, padding: 15, marginBottom: 12 }, cardSkipped: { opacity: .58, backgroundColor: '#F0F1F4', borderColor: '#DDE0E6' }, cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 }, iconTile: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }, attendanceTile: { backgroundColor: '#FCE9EA' }, diaryTile: { backgroundColor: '#E8F1FF' }, syllabusTile: { backgroundColor: '#EEE9FA' }, privateTile: { backgroundColor: '#F9EAF0' }, privateCard: { backgroundColor: '#FFFCFD', borderColor: '#EBD8E0' }, selectButton: { minHeight: 32, minWidth: 60, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill, paddingHorizontal: 9, backgroundColor: '#F0F1F4' }, selectButtonOn: { backgroundColor: '#E4F4EB' }, selectButtonText: { color: '#596579', fontSize: 11, fontWeight: '800', letterSpacing: .35 }, selectButtonTextOn: { color: '#216849' },
  absenceSuggestions: { borderRadius: 15, borderWidth: 1, borderColor: '#E8DDBE', backgroundColor: '#FFFCF4', padding: 11, marginTop: 12 }, suggestionsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 9 }, suggestionsTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' }, suggestionsCaption: { color: colors.muted, fontSize: 11, marginTop: 2 }, sampleCountPill: { backgroundColor: '#F5ECD6', borderRadius: radii.pill, paddingHorizontal: 8, paddingVertical: 5 }, sampleCountText: { color: colors.caution, fontSize: 11, letterSpacing: .4, fontWeight: '800' }, suggestionsRow: { gap: 7, paddingRight: 2 }, suggestionCard: { width: 142, minHeight: 87, borderWidth: 1, borderColor: '#E6DDC9', borderRadius: 12, backgroundColor: colors.surface, padding: 9 }, suggestionCardAdded: { backgroundColor: '#EDF6EF', borderColor: '#BBDAC5' }, suggestionCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, suggestionInitial: { width: 25, height: 25, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: '#F7EBD0' }, suggestionInitialText: { color: '#795517', fontSize: 11, fontWeight: '800' }, suggestionAction: { color: BLUE_DARK, fontSize: 11, fontWeight: '800' }, suggestionActionAdded: { color: colors.positive }, suggestionName: { color: colors.ink, fontSize: 12, fontWeight: '800', marginTop: 6 }, suggestionAbsenceCount: { color: colors.muted, fontSize: 11, marginTop: 2 }, suggestionSafetyNote: { color: '#705B31', fontSize: 11, lineHeight: 14, marginTop: 8 }, studentList: { marginTop: 10 }, studentRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: '#ECEEF3' }, studentAvatar: { width: 32, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EEF1FA' }, studentAvatarText: { color: BLUE_DARK, fontSize: 14, fontWeight: '800' }, studentName: { flex: 1, minWidth: 50, color: colors.ink, fontSize: 14, fontWeight: '700' }, attendanceActions: { flexDirection: 'row', alignItems: 'center', gap: 4 }, statusButton: { minHeight: 34, minWidth: 53, borderRadius: 10, paddingHorizontal: 7, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F3F4F7' }, statusButtonText: { color: '#606A7A', fontSize: 11, fontWeight: '700' }, presentSelected: { backgroundColor: '#E2F3E9' }, absentSelected: { backgroundColor: '#FCE8E8' }, presentText: { color: '#236B48' }, absentText: { color: '#A43F45' }, removeButton: { width: 32, height: 34, justifyContent: 'center', alignItems: 'center' }, emptyRoster: { color: '#626D80', fontSize: 13, lineHeight: 19, marginTop: 14 }, rosterSearchTrigger: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderColor: '#D7DDEB', borderRadius: 13, backgroundColor: '#FAFBFE', paddingHorizontal: 12, marginTop: 11 }, rosterSearchTriggerText: { flex: 1, color: '#68738A', fontSize: 12, fontWeight: '600' }, helperText: { color: '#626D80', fontSize: 12, lineHeight: 17, marginTop: 10 },
  diaryPreview: { backgroundColor: colors.surface, borderWidth: 1, borderColor: '#DCE4F4', borderRadius: 15, padding: 13, marginTop: 13 }, diaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }, diarySubject: { color: BLUE_DARK, fontSize: 12, fontWeight: '800', letterSpacing: .35 }, diaryDate: { color: '#6B7485', fontSize: 12, marginTop: 4 }, draftTag: { borderRadius: radii.pill, backgroundColor: BLUE_TINT, paddingHorizontal: 9, paddingVertical: 5 }, draftTagText: { color: BLUE_DARK, fontSize: 11, fontWeight: '800', letterSpacing: .4 }, diaryAccent: { height: 2, backgroundColor: '#DDE7FF', marginTop: 11 }, diaryLesson: { color: colors.ink, fontSize: 15, lineHeight: 23, fontWeight: '600', marginTop: 12 }, diaryInput: { minHeight: 76, borderWidth: 1, borderColor: '#D5DDEA', borderRadius: radii.md, paddingHorizontal: 11, paddingVertical: 9, color: colors.ink, backgroundColor: '#FFFFFF', fontSize: 14, lineHeight: 21, marginTop: 12 }, diaryHomework: { alignSelf: 'stretch', backgroundColor: '#FFF6E5', borderRadius: 11, padding: 11, marginTop: 12 }, homeworkLabel: { color: '#875B16', fontSize: 11, fontWeight: '800', letterSpacing: .65 }, homeworkPreview: { color: '#4F3E22', fontSize: 13, lineHeight: 19, marginTop: 4 }, editLink: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 11 }, editLinkText: { color: BLUE, fontSize: 13, fontWeight: '800' }, suggestionInput: { minHeight: 66, borderWidth: 1, borderColor: '#DDE2EC', borderRadius: radii.md, paddingHorizontal: 11, paddingVertical: 10, color: colors.ink, backgroundColor: '#FCFCFE', fontSize: 14, lineHeight: 20, marginTop: 12 }, cautionNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 11, backgroundColor: '#FFF6E5', borderRadius: radii.md, marginTop: 10 }, cautionText: { flex: 1, color: '#765013', fontSize: 12, lineHeight: 17 }, inlineLink: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 12 }, inlineLinkText: { color: BLUE, fontSize: 13, fontWeight: '800' }, busyCard: { opacity: .82, borderColor: '#AAB8E6' }, savingOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(239,243,255,0.92)', borderColor: '#B8C5ED', borderWidth: 1, borderRadius: 18 }, savingText: { color: BLUE_DARK, fontSize: 13, fontWeight: '800' },
  primaryButton: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 15, borderRadius: 15, backgroundColor: BLUE, marginTop: 12 }, primaryButtonText: { color: colors.white, fontSize: 14, fontWeight: '800' }, buttonDisabled: { opacity: .48 }, manualButton: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 13, backgroundColor: BLUE_TINT, borderRadius: radii.md, marginTop: 2, marginBottom: 10 }, manualButtonText: { color: BLUE_DARK, fontSize: 13, fontWeight: '800' }, salaryIssuedCard: { padding: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: '#DDE2EC', borderRadius: 18, marginBottom: 16 }, salaryIssuedLabel: { color: BLUE_DARK, fontSize: 10, fontWeight: '800', letterSpacing: .65, marginTop: 8, marginBottom: 7 }, salaryTeacherFilters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, salaryTeacherActive: { backgroundColor: BLUE, borderColor: BLUE }, salaryTeacherActiveText: { color: colors.white }, salaryReceiptCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, padding: 12, borderWidth: 1, borderColor: '#DDE2EC', borderRadius: 14, backgroundColor: '#FBFCFF', marginTop: 10 }, salaryReceiptIcon: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: BLUE_TINT }, salaryReceiptContent: { flex: 1, minWidth: 0 }, salaryViewButton: { alignSelf: 'flex-start', minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5 }, salaryViewButtonText: { color: BLUE_DARK, fontSize: 12, fontWeight: '800' }, salaryReceiptDetails: { gap: 5, padding: 10, marginTop: 6, borderTopWidth: 1, borderTopColor: '#E0E4EC', backgroundColor: '#F5F7FC', borderRadius: 10 }, salaryReceiptDetailsTitle: { color: BLUE_DARK, fontSize: 10, fontWeight: '800', letterSpacing: .55, marginBottom: 2 }, salaryReceiptTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' }, salaryReceiptAmount: { color: BLUE_DARK, fontSize: 17, fontWeight: '800', marginTop: 5 }, salaryEmpty: { alignItems: 'center', gap: 6, paddingVertical: 21, marginTop: 9, borderWidth: 1, borderColor: '#E0E4EC', borderStyle: 'dashed', borderRadius: 13 }, salaryEmptyTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' }, salaryDemoNote: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 11 }, privacyBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: 13, backgroundColor: colors.positiveTint, borderRadius: radii.md, marginTop: 13 }, privacyText: { flex: 1, color: '#286A4C', fontSize: 12, lineHeight: 18, fontWeight: '600' },
  workspaceHeading: { backgroundColor: '#EAF0FF', borderWidth: 1, borderColor: '#D7E1FF', borderRadius: 21, padding: 17, marginTop: 3, marginBottom: 16 }, workspaceHeadingTop: { flexDirection: 'row', alignItems: 'center', gap: 9 }, headingIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: '#D9E3FF', alignItems: 'center', justifyContent: 'center' }, workspaceDate: { marginLeft: 'auto', color: BLUE_DARK, fontSize: 11, fontWeight: '800', letterSpacing: .45 }, workspaceTitle: { color: BLUE_DARK, fontSize: 27, lineHeight: 34, fontWeight: '800', letterSpacing: -.5, marginTop: 10 }, workspaceSubtitle: { color: '#4E5F83', fontSize: 14, lineHeight: 20, marginTop: 3 }, selfCard: { flexDirection: 'row', alignItems: 'center', gap: 11, borderRadius: 18, borderWidth: 1, borderColor: '#D5DDF0', backgroundColor: colors.surface, padding: 14, marginBottom: 17 }, selfIcon: { width: 45, height: 45, borderRadius: 15, backgroundColor: BLUE_TINT, alignItems: 'center', justifyContent: 'center' }, selfIconDone: { backgroundColor: '#DDF2E7' }, smallAction: { minHeight: 42, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 11, backgroundColor: BLUE, borderRadius: radii.md }, smallActionText: { color: colors.white, fontSize: 12, fontWeight: '800' }, smallActionDone: { backgroundColor: '#E2F3E9' }, smallActionDoneText: { color: '#236B48' },
  progressCard: { borderWidth: 1, borderColor: '#DDE2EC', borderRadius: 18, backgroundColor: colors.surface, padding: 15, marginBottom: 13 }, progressTop: { flexDirection: 'row', alignItems: 'center', gap: 10 }, progressTitle: { color: colors.ink, fontSize: 16, fontWeight: '800' }, progressCount: { color: '#626D80', fontSize: 13, marginTop: 4 }, progressPercentRow: { flexDirection: 'row', alignItems: 'baseline', gap: 7, marginTop: 10 }, progressPercent: { color: BLUE_DARK, fontSize: 21, fontWeight: '800' }, progressMeta: { color: colors.muted, fontSize: 11 }, progressTrack: { height: 9, backgroundColor: '#E6E9F0', borderRadius: radii.pill, overflow: 'hidden', marginTop: 5 }, progressFill: { height: 9, backgroundColor: BLUE, borderRadius: radii.pill }, currentPlanBadge: { backgroundColor: '#EAF4EE', borderRadius: radii.pill, paddingHorizontal: 9, paddingVertical: 6 }, currentPlanBadgeText: { color: colors.positive, fontSize: 11, letterSpacing: .4, fontWeight: '800' }, currentPlanActions: { flexDirection: 'row', gap: 8, marginTop: 13 }, currentPlanViewButton: { flex: 1, minHeight: 43, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1, borderColor: '#D9DFED', borderRadius: 12, backgroundColor: '#FAFBFF', paddingHorizontal: 7 }, currentPlanViewText: { color: BLUE_DARK, fontSize: 11, fontWeight: '800' }, currentPlanEditButton: { flex: 1, minHeight: 43, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 12, backgroundColor: BLUE, paddingHorizontal: 7 }, currentPlanEditText: { color: colors.white, fontSize: 11, fontWeight: '800' }, currentPlanTopics: { borderTopWidth: 1, borderTopColor: '#E8EAF0', marginTop: 13, paddingTop: 11 }, currentPlanTopicsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }, currentPlanTopicsTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' }, currentPlanTopicsCount: { color: colors.muted, fontSize: 11, fontWeight: '700' }, currentPlanTopicRow: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: 1, borderBottomColor: '#EEF0F3' }, topicStatusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#BEC4D0' }, topicStatusDotDone: { backgroundColor: colors.positive }, currentPlanTopicName: { flex: 1, color: '#3E495F', fontSize: 11, lineHeight: 15 }, currentPlanTopicNumber: { color: '#9AA1AE', fontSize: 11, fontWeight: '700' }, currentPlanSampleNote: { color: colors.muted, fontSize: 11, lineHeight: 14, marginTop: 8 },
  historyToolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: -3, marginBottom: 11 }, historyToolbarTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' }, historyToolbarCopy: { color: colors.muted, fontSize: 11, marginTop: 2 }, historyToggle: { minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 11, borderRadius: 12, backgroundColor: BLUE_TINT }, historyToggleText: { color: BLUE_DARK, fontSize: 11, fontWeight: '800' }, historyFilterCard: { borderWidth: 1, borderColor: '#DDE2EC', borderRadius: 15, backgroundColor: colors.surface, padding: 11, marginBottom: 13 }, historySearchRow: { minHeight: 43, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#E0E4EC', borderRadius: 12, backgroundColor: '#FCFCFE', paddingHorizontal: 11 }, historySearchInput: { flex: 1, minHeight: 41, color: colors.ink, fontSize: 13 }, historyFilterLabel: { color: BLUE_DARK, fontSize: 11, fontWeight: '800', letterSpacing: .6, marginTop: 11, marginBottom: 5 }, historyDateFilters: { flexDirection: 'row', gap: 8 }, historyDateField: { flex: 1 }, historyDateCaption: { color: colors.muted, fontSize: 11, fontWeight: '800', marginBottom: 4 }, historyDateInput: { minHeight: 40, borderWidth: 1, borderColor: '#E0E4EC', borderRadius: 11, backgroundColor: '#FCFCFE', paddingHorizontal: 9, color: colors.ink, fontSize: 11 }, historyFilterHint: { color: '#A43F45', fontSize: 11, marginTop: 7 }, clearHistoryFilters: { alignSelf: 'flex-start', minHeight: 34, justifyContent: 'center', marginTop: 4 }, clearHistoryFiltersText: { color: BLUE_DARK, fontSize: 11, fontWeight: '800' }, historyDaysRow: { gap: 10, paddingRight: 18, paddingBottom: 4 }, historyDayCard: { width: 258, borderWidth: 1, borderColor: '#D9DFEB', borderRadius: 17, backgroundColor: colors.surface, padding: 13, marginBottom: 13 }, historyDayHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 9, marginBottom: 2, borderBottomWidth: 1, borderBottomColor: '#E9ECF2' }, historyDayTitle: { color: BLUE_DARK, fontSize: 15, fontWeight: '800' }, historyDayDate: { color: colors.muted, fontSize: 11, marginTop: 3 }, historyDayCount: { width: 31, height: 31, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: BLUE_TINT }, historyDayCountText: { color: BLUE_DARK, fontSize: 12, fontWeight: '800' }, historyDayItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#EEF0F4' }, historyDayItemIcon: { width: 29, height: 29, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#F0F3FB' }, historyItemCopy: { flex: 1, minWidth: 0 }, historyItemTitle: { color: colors.ink, fontSize: 12, fontWeight: '800' }, historySummary: { color: '#596579', fontSize: 11, lineHeight: 15, marginTop: 3 }, historyMeta: { color: '#788194', fontSize: 11, marginTop: 5 }, historyEmpty: { minHeight: 82, alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1, borderColor: '#DDE2EC', borderRadius: 15, backgroundColor: colors.surface, padding: 14 }, historyEmptyText: { color: colors.muted, fontSize: 12, textAlign: 'center' },
  formCard: { padding: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: '#DDE2EC', borderRadius: 18, marginBottom: 18 }, leaveChoices: { flexDirection: 'row', gap: 8, marginBottom: 14 }, leaveChoice: { flex: 1, minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 6, borderWidth: 1, borderColor: '#E0E3EB', borderRadius: radii.md, backgroundColor: '#FAFAFC' }, leaveChoiceActive: { borderColor: '#AABAEF', backgroundColor: BLUE_TINT }, leaveChoiceText: { color: '#606A7A', fontSize: 12, fontWeight: '700' }, leaveChoiceTextActive: { color: BLUE_DARK, fontWeight: '800' }, dateFields: { flexDirection: 'row', gap: 10 }, dateField: { flex: 1 }, fieldLabel: { color: BLUE_DARK, fontSize: 11, letterSpacing: .65, fontWeight: '800', marginTop: 12, marginBottom: 6 }, formInput: { minHeight: 46, borderWidth: 1, borderColor: '#DDE2EC', borderRadius: radii.md, paddingHorizontal: 10, color: colors.ink, fontSize: 13, backgroundColor: '#FCFCFE' }, reasonInput: { minHeight: 95, borderWidth: 1, borderColor: '#DDE2EC', borderRadius: radii.md, padding: 11, color: colors.ink, fontSize: 14, lineHeight: 20, backgroundColor: '#FCFCFE' }, attachmentBox: { flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderStyle: 'dashed', borderColor: '#BAC7ED', borderRadius: radii.md, backgroundColor: '#F8FAFF', padding: 11, marginTop: 15 }, attachmentIcon: { width: 37, height: 37, borderRadius: 12, backgroundColor: BLUE_TINT, alignItems: 'center', justifyContent: 'center' }, chooseFileButton: { minHeight: 38, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, backgroundColor: BLUE_TINT, borderRadius: 10 }, chooseFileText: { color: BLUE_DARK, fontSize: 12, fontWeight: '800' }, statusNote: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: 11, borderRadius: radii.md, backgroundColor: '#FFF4E1', marginTop: 11 }, statusText: { flex: 1, color: '#704A12', fontSize: 12, lineHeight: 17, fontWeight: '600' }, smallDisclaimer: { color: '#697386', fontSize: 11, lineHeight: 16, marginTop: 10 },
  announcementCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: '#E0E3EB', borderRadius: 17, padding: 14, marginBottom: 10 }, announcementUnread: { borderColor: '#AABAEF', backgroundColor: '#FBFCFF' }, announcementHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, readPill: { color: '#596579', backgroundColor: '#F0F1F4', fontSize: 11, fontWeight: '800', borderRadius: radii.pill, paddingHorizontal: 9, paddingVertical: 5 }, newPill: { color: BLUE_DARK, backgroundColor: BLUE_TINT }, timeText: { color: '#6B7485', fontSize: 11, marginTop: 8 }, replyInput: { minHeight: 43, borderWidth: 1, borderColor: '#E0E3EB', borderRadius: radii.md, paddingHorizontal: 11, color: colors.ink, fontSize: 13, marginTop: 11, backgroundColor: '#FCFCFE' }, announcementActions: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 5 }, readButton: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 8 }, readButtonText: { color: BLUE_DARK, fontSize: 12, fontWeight: '800' }, readOnceText: { color: '#536C5F', fontSize: 12, fontWeight: '700' }, sendReplyButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, minHeight: 38 }, sendReplyText: { color: BLUE, fontSize: 12, fontWeight: '800' }, replySent: { padding: 11, backgroundColor: '#EEF6F1', borderRadius: radii.md, marginTop: 10 }, replySentLabel: { color: '#286A4C', fontSize: 11, fontWeight: '800', letterSpacing: .5 }, replySentText: { color: '#294F3D', fontSize: 13, lineHeight: 18, marginTop: 4 },
  pickerBackdrop: { flex: 1, justifyContent: 'flex-end' }, pickerScrim: { position: 'absolute', zIndex: 0, top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(23,31,43,0.42)' }, pickerSheet: { position: 'relative', zIndex: 1, maxHeight: '88%', borderTopLeftRadius: 25, borderTopRightRadius: 25, backgroundColor: colors.canvas, paddingTop: 9, paddingHorizontal: 18, paddingBottom: 24 }, pickerHandle: { width: 38, height: 4, borderRadius: 2, backgroundColor: '#C4C8CE', alignSelf: 'center', marginBottom: 14 }, pickerHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 11 }, pickerTitle: { color: colors.ink, fontSize: 18, fontWeight: '800' }, pickerSubtitle: { color: colors.muted, fontSize: 11, marginTop: 3 }, pickerClose: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }, pickerSampleNote: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 11, backgroundColor: '#F8F0DF', paddingHorizontal: 10, paddingVertical: 8, marginBottom: 10 }, pickerSampleText: { flex: 1, color: '#795517', fontSize: 11, lineHeight: 14 }, pickerSearchRow: { minHeight: 45, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#DDE2EC', borderRadius: 13, backgroundColor: colors.surface, paddingHorizontal: 11 }, pickerSearchInput: { flex: 1, minHeight: 43, color: colors.ink, fontSize: 13 }, pickerListCount: { color: colors.muted, fontSize: 11, fontWeight: '700', marginTop: 11, marginBottom: 4 }, pickerList: { flexShrink: 1 }, pickerStudentRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, backgroundColor: colors.surface, paddingHorizontal: 10, marginTop: 7 }, pickerAvatar: { width: 37, height: 37, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: BLUE_TINT }, pickerAvatarText: { color: BLUE_DARK, fontSize: 14, fontWeight: '800' }, pickerStudentCopy: { flex: 1, minWidth: 0 }, pickerStudentName: { color: colors.ink, fontSize: 13, fontWeight: '800' }, pickerStudentMeta: { color: colors.muted, fontSize: 11, marginTop: 3 }, pickerAddButton: { minWidth: 57, minHeight: 35, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: BLUE_TINT, paddingHorizontal: 9 }, pickerAddText: { color: BLUE_DARK, fontSize: 11, fontWeight: '800' }, pickerAddedButton: { backgroundColor: '#E5F2E9' }, pickerAddedText: { color: colors.positive }, pickerNoResults: { alignItems: 'center', paddingVertical: 24 }, pickerNoResultsTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' }, pickerNoResultsCopy: { color: colors.muted, fontSize: 11, textAlign: 'center', marginTop: 5 }, pickerShowMore: { minHeight: 41, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderTopWidth: 1, borderTopColor: '#DEE1E6', marginTop: 7 }, pickerShowMoreText: { color: BLUE_DARK, fontSize: 11, fontWeight: '800' }, pickerFooter: { color: colors.muted, fontSize: 11, lineHeight: 14, textAlign: 'center', marginTop: 7 },
  homeworkSkipped: { backgroundColor: '#F0F1F4', borderRadius: 10, paddingHorizontal: 9, paddingBottom: 9 }, skippedLabel: { color: '#69727E' },
  bottomNav: { flexDirection: 'row', minHeight: 68, paddingHorizontal: 12, paddingTop: 6, paddingBottom: 4, borderTopWidth: 1, borderTopColor: '#E1E4EC', backgroundColor: colors.surface, justifyContent: 'space-around' }, navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 13, marginHorizontal: 5 }, navItemActive: { backgroundColor: BLUE_TINT }, navLabel: { color: '#636D7E', fontSize: 12, fontWeight: '600' }, navLabelActive: { color: BLUE_DARK, fontWeight: '800' },
});
