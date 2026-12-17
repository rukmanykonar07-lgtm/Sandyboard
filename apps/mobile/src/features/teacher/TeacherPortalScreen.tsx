import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, useRouter } from 'expo-router';
import {
  ArrowLeft, ArrowRight, Bell, BookOpenText, CalendarCheck, Check, ChevronRight,
  CircleCheck, ClipboardCheck, Clock3, FileText, MessageSquareText, Mic, Search,
  Send, ShieldCheck, UsersRound, Volume2,
} from 'lucide-react-native';
import { AppText as Text } from '@/design/AppText';
import { colors, radii } from '@/design/tokens';

type Tab = 'today' | 'attendance' | 'capture' | 'students' | 'more';
type MoreView = 'menu' | 'requests' | 'notifications' | 'history' | 'self-attendance' | 'remarks';
type AttendanceState = 'Present' | 'Absent' | 'Leave';

const initialRoster = [
  { id: 's1', name: 'Aayan Deshmukh', roll: '01', status: 'Present' as AttendanceState, attendance: '96%', note: 'Consistent in class' },
  { id: 's2', name: 'Shivam Patil', roll: '02', status: 'Present' as AttendanceState, attendance: '92%', note: 'Working on problem practice' },
  { id: 's3', name: 'Anaya Kulkarni', roll: '03', status: 'Present' as AttendanceState, attendance: '98%', note: 'Strong participation' },
  { id: 's4', name: 'Rahul Jadhav', roll: '04', status: 'Present' as AttendanceState, attendance: '84%', note: 'Follow up on homework' },
  { id: 's5', name: 'Meera Shah', roll: '05', status: 'Present' as AttendanceState, attendance: '100%', note: 'No follow-up needed' },
  { id: 's6', name: 'Vihaan Joshi', roll: '06', status: 'Present' as AttendanceState, attendance: '90%', note: 'Review the last exercise' },
];

const initialAnnouncements = [
  { id: 'n1', title: 'Staff meeting', body: 'Please meet in the faculty room at 4:15 pm.', time: 'Today · 8:30 am', read: false },
  { id: 'n2', title: 'Term plan review', body: 'Science term plans are due for review this Friday.', time: 'Yesterday', read: false },
  { id: 'n3', title: 'Updated class schedule', body: 'The Wednesday Grade 10 session starts at 10:30 am.', time: 'Mon, 7 Dec', read: true },
];

const classToday = [
  { time: '9:00 am', className: 'Grade 10 · Batch B', subject: 'Science · Gravitation', room: 'Room 2', state: 'In progress' },
  { time: '11:00 am', className: 'Grade 9 · Batch A', subject: 'Science · Motion', room: 'Room 1', state: 'Next' },
  { time: '2:00 pm', className: 'Grade 10 · Batch B', subject: 'Doubt-solving', room: 'Room 2', state: 'Upcoming' },
];

export function TeacherPortalScreen() {
  if (!__DEV__) return <Redirect href="/" />;
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('today');
  const [moreView, setMoreView] = useState<MoreView>('menu');
  const [roster, setRoster] = useState(initialRoster);
  const [attendanceSaved, setAttendanceSaved] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [remarkDraft, setRemarkDraft] = useState('');
  const [remarks, setRemarks] = useState<string[]>(['Rahul Jadhav · Homework follow-up · Yesterday']);
  const [transcript, setTranscript] = useState('');
  const [captureMode, setCaptureMode] = useState<'choose' | 'draft' | 'saved'>('choose');
  const [requestText, setRequestText] = useState('');
  const [requests, setRequests] = useState<string[]>(['Leave request · Pending review · 18 Dec']);
  const [markedSelfPresent, setMarkedSelfPresent] = useState(false);
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [notice, setNotice] = useState('');

  const filteredRoster = useMemo(() => {
    const query = search.trim().toLowerCase();
    return roster.filter((learner) => learner.name.toLowerCase().includes(query) || learner.roll.includes(query));
  }, [roster, search]);
  const absentCount = roster.filter((learner) => learner.status === 'Absent').length;
  const unreadCount = announcements.filter((item) => !item.read).length;
  const chosenStudent = roster.find((learner) => learner.id === selectedStudent);

  const startVoiceDemo = () => {
    setTranscript('Aayan and Shivam absent. We covered universal law of gravitation and free fall. Homework: solve questions 3 to 5.');
    setCaptureMode('draft');
    setNotice('Sample voice note transcribed for this demo. Nothing was recorded or uploaded.');
  };

  const confirmCapture = () => {
    if (!transcript.trim()) return;
    setCaptureMode('saved');
    setNotice('Sample update saved to this demo’s local work history. It was not sent to the database.');
  };

  const saveAttendance = () => {
    setAttendanceSaved(true);
    setNotice(`Sample attendance saved: ${absentCount} absent, ${roster.filter((learner) => learner.status === 'Leave').length} on leave.`);
  };

  const sendRequest = () => {
    if (!requestText.trim()) return;
    setRequests((current) => [`${requestText.trim()} · Pending review · Just now`, ...current]);
    setRequestText('');
    setNotice('Sample request added locally as pending.');
  };

  const addRemark = () => {
    if (!remarkDraft.trim() || !chosenStudent) return;
    setRemarks((current) => [`${chosenStudent.name} · ${remarkDraft.trim()} · Just now`, ...current]);
    setRemarkDraft('');
    setNotice('Sample private remark saved locally.');
  };

  const openMore = (view: MoreView) => {
    setMoreView(view);
    setTab('more');
    setNotice('');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.page}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.topbar}>
            {moreView !== 'menu' && tab === 'more' ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Back to teacher tools" onPress={() => setMoreView('menu')} style={styles.backButton}><ArrowLeft size={18} color={colors.ink} /></Pressable>
            ) : <View style={styles.brandMark}><View style={styles.markSquare} /><View style={[styles.markSquare, styles.markAccent]} /><View style={[styles.markSquare, styles.markAccent]} /><View style={styles.markSquare} /></View>}
            <View style={styles.topTitle}><Text style={styles.brand}>sandyboard</Text><Text style={styles.portal}>TEACHER WORKSPACE</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel={`${unreadCount} unread notifications`} onPress={() => openMore('notifications')} style={styles.bellButton}><Bell size={19} color={colors.ink} />{unreadCount ? <View style={styles.bellDot} /> : null}</Pressable>
          </View>

          <View style={styles.demoBanner}><ShieldCheck size={15} color={colors.primaryDark} /><Text style={styles.demoBannerText}>DEMO · Sample records only · Nothing here writes to the live database</Text></View>

          {notice ? <View style={styles.notice}><CircleCheck size={16} color={colors.positive} /><Text style={styles.noticeText}>{notice}</Text></View> : null}

          {tab === 'today' ? <>
            <View style={styles.greeting}><View><Text style={styles.eyebrow}>MONDAY · 7 DECEMBER</Text><Text style={styles.heading}>Good morning, Riya</Text><Text style={styles.subheading}>Here’s your teaching day at a glance.</Text></View><View style={styles.avatar}><Text style={styles.avatarText}>R</Text></View></View>
            <Pressable onPress={() => openMore('self-attendance')} style={[styles.selfAttendance, markedSelfPresent && styles.selfAttendanceDone]}><View style={styles.selfIcon}><CalendarCheck size={19} color={markedSelfPresent ? colors.positive : colors.primaryDark} /></View><View style={styles.flex}><Text style={styles.cardTitle}>{markedSelfPresent ? 'You’re marked present' : 'Mark your attendance'}</Text><Text style={styles.cardCopy}>{markedSelfPresent ? 'Today · Recorded just now' : 'Your workday attendance has not been recorded yet.'}</Text></View><ChevronRight size={18} color={colors.muted} /></Pressable>
            <View style={styles.sectionRow}><Text style={styles.sectionTitle}>Today’s classes</Text><Text style={styles.sectionMeta}>3 sessions</Text></View>
            {classToday.map((session, index) => <View key={`${session.time}-${session.subject}`} style={styles.classCard}><View style={[styles.timeline, index === classToday.length - 1 && styles.timelineLast]}><View style={[styles.timelineDot, index === 0 && styles.timelineDotActive]} /></View><View style={styles.classBody}><View style={styles.classHead}><Text style={styles.classTime}>{session.time}</Text><Text style={[styles.statePill, index === 0 && styles.statePillActive]}>{session.state}</Text></View><Text style={styles.cardTitle}>{session.className}</Text><Text style={styles.cardCopy}>{session.subject} · {session.room}</Text>{index === 0 ? <View style={styles.classActions}><ActionChip title="Take attendance" icon={<ClipboardCheck size={14} color={colors.primaryDark} />} onPress={() => { setTab('attendance'); setNotice(''); }} /><ActionChip title="Add class update" icon={<MessageSquareText size={14} color={colors.primaryDark} />} onPress={() => { setTab('capture'); setCaptureMode('choose'); setNotice(''); }} /></View> : null}</View></View>)}
            <View style={styles.sectionRow}><Text style={styles.sectionTitle}>Quick actions</Text></View>
            <View style={styles.quickGrid}><QuickAction title="Attendance" detail={`${absentCount} marked absent`} icon={<ClipboardCheck size={18} color={colors.primaryDark} />} onPress={() => { setTab('attendance'); setNotice(''); }} /><QuickAction title="Class update" detail="Type or try voice demo" icon={<MessageSquareText size={18} color={colors.primaryDark} />} onPress={() => { setTab('capture'); setCaptureMode('choose'); setNotice(''); }} /><QuickAction title="Term syllabus" detail="Plan and review topics" icon={<BookOpenText size={18} color={colors.primaryDark} />} onPress={() => router.push('/teacher/syllabus')} /><QuickAction title="Students" detail={`${roster.length} in today’s sample`} icon={<UsersRound size={18} color={colors.primaryDark} />} onPress={() => { setTab('students'); setNotice(''); }} /></View>
            <View style={styles.sectionRow}><Text style={styles.sectionTitle}>Needs your attention</Text><Text style={styles.sectionMeta}>{unreadCount + 1}</Text></View>
            <Pressable style={styles.attentionCard} onPress={() => openMore('notifications')}><View style={styles.attentionIcon}><Bell size={17} color={colors.caution} /></View><View style={styles.flex}><Text style={styles.cardTitle}>Term plan review due Friday</Text><Text style={styles.cardCopy}>Science · Grade 10</Text></View><ChevronRight size={17} color={colors.muted} /></Pressable>
          </> : null}

          {tab === 'attendance' ? <>
            <PageHeading eyebrow="CLASSROOM" title="Take attendance" subtitle="Grade 10 · Batch B · Science" />
            <View style={styles.infoStrip}><ShieldCheck size={16} color={colors.primaryDark} /><Text style={styles.infoText}>Everyone starts as present. Change only exceptions, then review before saving.</Text></View>
            <View style={styles.attendanceSummary}><Summary value={`${roster.length - absentCount - roster.filter((item) => item.status === 'Leave').length}`} label="PRESENT" tone="green" /><Summary value={`${absentCount}`} label="ABSENT" tone="red" /><Summary value={`${roster.filter((item) => item.status === 'Leave').length}`} label="LEAVE" tone="amber" /></View>
            {roster.map((learner) => <View key={learner.id} style={styles.rosterRow}><View style={styles.initials}><Text style={styles.initialsText}>{learner.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</Text></View><View style={styles.flex}><Text style={styles.cardTitle}>{learner.name}</Text><Text style={styles.cardCopy}>Roll {learner.roll}</Text></View><View style={styles.statusChoices}>{(['Present', 'Absent', 'Leave'] as const).map((status) => <Pressable key={status} accessibilityRole="button" accessibilityState={{ selected: learner.status === status }} onPress={() => { setAttendanceSaved(false); setRoster((current) => current.map((item) => item.id === learner.id ? { ...item, status } : item)); }} style={[styles.statusChoice, learner.status === status && (status === 'Present' ? styles.presentSelected : status === 'Absent' ? styles.absentSelected : styles.leaveSelected)]}><Text style={[styles.statusChoiceText, learner.status === status && styles.statusChoiceTextSelected]}>{status === 'Present' ? 'P' : status === 'Absent' ? 'A' : 'L'}</Text></Pressable>)}</View></View>)}
            <Pressable accessibilityRole="button" onPress={saveAttendance} style={styles.primaryButton}><Check size={17} color={colors.white} /><Text style={styles.primaryButtonText}>{attendanceSaved ? 'Attendance saved in demo' : 'Review and save attendance'}</Text></Pressable>
            <Text style={styles.disclaimer}>Demo only. Real attendance saving and correction history need a configured teacher account and database records.</Text>
          </> : null}

          {tab === 'capture' ? <>
            <PageHeading eyebrow="DAILY CAPTURE" title={captureMode === 'saved' ? 'Update saved' : 'Add a class update'} subtitle="Prepare a draft, review every category, then confirm." />
            {captureMode === 'choose' ? <>
              <View style={styles.captureContext}><Text style={styles.cardTitle}>Grade 10 · Batch B</Text><Text style={styles.cardCopy}>Science · Gravitation · Today, 9:00 am</Text></View>
              <Pressable accessibilityRole="button" onPress={startVoiceDemo} style={styles.voiceButton}><View style={styles.voiceIcon}><Mic size={22} color={colors.white} /></View><View style={styles.flex}><Text style={styles.voiceTitle}>Try a sample voice note</Text><Text style={styles.voiceCopy}>See how spoken notes become a reviewable draft.</Text></View><ArrowRight size={18} color={colors.primaryDark} /></Pressable>
              <View style={styles.orRow}><View style={styles.orLine} /><Text style={styles.orText}>OR TYPE AN UPDATE</Text><View style={styles.orLine} /></View>
              <TextInput multiline value={transcript} onChangeText={setTranscript} placeholder="Describe attendance, what was taught, homework, or a student follow-up…" placeholderTextColor={colors.muted} style={styles.captureInput} />
              <Pressable accessibilityRole="button" onPress={() => { setCaptureMode('draft'); setNotice('Review the sample suggestions and confirm only the details you want to keep.'); }} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>Prepare draft for review</Text><ArrowRight size={16} color={colors.primaryDark} /></Pressable>
              <View style={styles.privacyBox}><ShieldCheck size={16} color={colors.positive} /><Text style={styles.privacyText}>Nothing is posted automatically. Review and confirm each suggested record first.</Text></View>
            </> : captureMode === 'draft' ? <>
              <View style={styles.captureContext}><Text style={styles.eyebrow}>SAMPLE TRANSCRIPT · EDIT BEFORE CONFIRMING</Text><TextInput multiline value={transcript} onChangeText={setTranscript} style={styles.transcriptInput} accessibilityLabel="Edit sample transcript" /></View>
              <Text style={styles.sectionTitle}>Suggested records</Text>
              {transcript.toLowerCase().includes('absent') ? <DraftCard icon={<UsersRound size={17} color={colors.primaryDark} />} category="ATTENDANCE" title="Aayan and Shivam · absent" detail="Check the student names and mark before saving." /> : null}
              {transcript.trim() ? <DraftCard icon={<BookOpenText size={17} color={colors.primaryDark} />} category="DIARY + SYLLABUS" title="Universal law of gravitation and free fall" detail="Topic match is a suggestion; confirm it in Diary review." /> : null}
              {transcript.toLowerCase().includes('homework') ? <DraftCard icon={<FileText size={17} color={colors.primaryDark} />} category="HOMEWORK" title="Solve questions 3 to 5" detail="Keep homework separate from taught syllabus coverage." /> : null}
              <View style={styles.reviewNotice}><Clock3 size={15} color={colors.caution} /><Text style={styles.reviewNoticeText}>This is a simulated transcript. Microphone recording and speech recognition are not connected in this demo.</Text></View>
              <Pressable accessibilityRole="button" onPress={confirmCapture} style={styles.primaryButton}><Check size={17} color={colors.white} /><Text style={styles.primaryButtonText}>Confirm sample update</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={() => setCaptureMode('choose')} style={styles.textButton}><Text style={styles.textButtonText}>Back and edit</Text></Pressable>
            </> : <View style={styles.successCard}><View style={styles.successIcon}><Check size={24} color={colors.positive} /></View><Text style={styles.sectionTitle}>Saved to sample history</Text><Text style={styles.cardCopy}>Your confirmed draft is visible in Work history in this demo. No live records were changed.</Text><Pressable onPress={() => openMore('history')} style={styles.inlineLink}><Text style={styles.inlineLinkText}>View work history</Text><ArrowRight size={15} color={colors.primaryDark} /></Pressable></View>}
          </> : null}

          {tab === 'students' ? <>
            <PageHeading eyebrow="MY CLASS" title={chosenStudent ? chosenStudent.name : 'Students'} subtitle={chosenStudent ? 'Grade 10 · Batch B · Science' : 'Search learners in your assigned class.'} />
            {chosenStudent ? <>
              <Pressable onPress={() => setSelectedStudent(null)} style={styles.backLink}><ArrowLeft size={15} color={colors.primaryDark} /><Text style={styles.inlineLinkText}>Back to class list</Text></Pressable>
              <View style={styles.profileCard}><View style={styles.profileAvatar}><Text style={styles.profileAvatarText}>{chosenStudent.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</Text></View><Text style={styles.profileName}>{chosenStudent.name}</Text><Text style={styles.cardCopy}>Roll {chosenStudent.roll} · Grade 10 Batch B</Text><View style={styles.profileStats}><Summary value={chosenStudent.attendance} label="ATTENDANCE" tone="green" /><Summary value="6 / 8" label="SYLLABUS" tone="blue" /><Summary value="2" label="DIARIES" tone="amber" /></View></View>
              <Text style={styles.fieldLabel}>PRIVATE TEACHER REMARK</Text><TextInput multiline value={remarkDraft} onChangeText={setRemarkDraft} placeholder="Write a factual observation for authorized review…" placeholderTextColor={colors.muted} style={styles.remarkInput} /><Pressable onPress={addRemark} style={[styles.secondaryButton, !remarkDraft.trim() && styles.buttonMuted]}><Text style={styles.secondaryButtonText}>Save sample remark</Text><Send size={15} color={colors.primaryDark} /></Pressable>
              <Text style={styles.sectionTitle}>Recent teacher notes</Text>{remarks.map((remark, index) => <View key={`${remark}-${index}`} style={styles.historyRow}><MessageSquareText size={16} color={colors.muted} /><Text style={styles.historyText}>{remark}</Text></View>)}
              <Text style={styles.disclaimer}>Student details and remarks here are fictional demo data.</Text>
            </> : <>
              <View style={styles.searchBar}><Search size={17} color={colors.muted} /><TextInput value={search} onChangeText={setSearch} placeholder="Search name or roll number" placeholderTextColor={colors.muted} style={styles.searchInput} accessibilityLabel="Search students" /></View>
              {filteredRoster.map((learner) => <Pressable key={learner.id} onPress={() => setSelectedStudent(learner.id)} style={styles.studentRow}><View style={styles.initials}><Text style={styles.initialsText}>{learner.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</Text></View><View style={styles.flex}><Text style={styles.cardTitle}>{learner.name}</Text><Text style={styles.cardCopy}>Roll {learner.roll} · Attendance {learner.attendance}</Text></View><ChevronRight size={17} color={colors.muted} /></Pressable>)}
              {!filteredRoster.length ? <Text style={styles.emptyText}>No learner matches that search.</Text> : null}
            </>}
          </> : null}

          {tab === 'more' ? <>
            {moreView === 'menu' ? <>
              <PageHeading eyebrow="TEACHER TOOLS" title="More for your day" subtitle="Requests, messages and your teaching record." />
              <MoreRow icon={<BookOpenText size={18} color={colors.primaryDark} />} title="Term syllabus" detail="Plan topics and review diary matches" onPress={() => router.push('/teacher/syllabus')} />
              <MoreRow icon={<MessageSquareText size={18} color={colors.primaryDark} />} title="Student remarks" detail={`${remarks.length} sample notes`} onPress={() => { setTab('students'); setSelectedStudent(null); }} />
              <MoreRow icon={<FileText size={18} color={colors.primaryDark} />} title="Requests" detail={`${requests.length} requests · leave and other requests`} onPress={() => setMoreView('requests')} />
              <MoreRow icon={<Bell size={18} color={colors.primaryDark} />} title="Announcements" detail={`${unreadCount} unread`} onPress={() => setMoreView('notifications')} />
              <MoreRow icon={<Clock3 size={18} color={colors.primaryDark} />} title="Work history" detail="Attendance, diaries and reviewed updates" onPress={() => setMoreView('history')} />
              <MoreRow icon={<CalendarCheck size={18} color={colors.primaryDark} />} title="My attendance" detail={markedSelfPresent ? 'Present today' : 'Not marked today'} onPress={() => setMoreView('self-attendance')} />
            </> : null}

            {moreView === 'requests' ? <>
              <PageHeading eyebrow="STAFF REQUESTS" title="Requests" subtitle="Leave or ask your centre team for support." />
              <Text style={styles.fieldLabel}>NEW REQUEST</Text><TextInput multiline value={requestText} onChangeText={setRequestText} placeholder="Example: Leave request for 18 December" placeholderTextColor={colors.muted} style={styles.remarkInput} /><Pressable onPress={sendRequest} style={[styles.secondaryButton, !requestText.trim() && styles.buttonMuted]}><Text style={styles.secondaryButtonText}>Submit sample request</Text><Send size={15} color={colors.primaryDark} /></Pressable>
              <Text style={styles.sectionTitle}>Request history</Text>{requests.map((item, index) => <View key={`${item}-${index}`} style={styles.historyRow}><FileText size={16} color={colors.muted} /><Text style={styles.historyText}>{item}</Text></View>)}
              <Text style={styles.disclaimer}>Requests are stored only in this local demo; no administrator is notified.</Text>
            </> : null}

            {moreView === 'notifications' ? <>
              <PageHeading eyebrow="UPDATES" title="Announcements" subtitle="Messages for your teacher account." />
              {announcements.map((item) => <Pressable key={item.id} onPress={() => setAnnouncements((current) => current.map((noticeItem) => noticeItem.id === item.id ? { ...noticeItem, read: true } : noticeItem))} style={[styles.announcementCard, !item.read && styles.announcementUnread]}><View style={styles.announcementHead}><Text style={styles.cardTitle}>{item.title}</Text>{!item.read ? <View style={styles.unreadPill}><Text style={styles.unreadText}>NEW</Text></View> : <Check size={15} color={colors.positive} />}</View><Text style={styles.cardCopy}>{item.body}</Text><Text style={styles.timeText}>{item.time} · Tap to mark read</Text></Pressable>)}
            </> : null}

            {moreView === 'history' ? <>
              <PageHeading eyebrow="YOUR RECORD" title="Work history" subtitle="A dated record of teacher updates and corrections." />
              <View style={styles.historyDate}><Text style={styles.eyebrow}>MONDAY · 7 DECEMBER</Text></View>
              {captureMode === 'saved' ? <View style={styles.historyRow}><CircleCheck size={17} color={colors.positive} /><View style={styles.flex}><Text style={styles.cardTitle}>Class update confirmed</Text><Text style={styles.cardCopy}>Grade 10 · Science · Sample demo · 9:42 am</Text></View><Text style={styles.acceptedPill}>SAMPLE</Text></View> : null}
              {attendanceSaved ? <View style={styles.historyRow}><CircleCheck size={17} color={colors.positive} /><View style={styles.flex}><Text style={styles.cardTitle}>Attendance saved</Text><Text style={styles.cardCopy}>Grade 10 Batch B · {absentCount} absent</Text></View><Text style={styles.acceptedPill}>SAMPLE</Text></View> : null}
              <View style={styles.historyRow}><BookOpenText size={17} color={colors.primaryDark} /><View style={styles.flex}><Text style={styles.cardTitle}>Term plan published</Text><Text style={styles.cardCopy}>Science · Gravitation · 8 selected topics</Text></View><Text style={styles.acceptedPill}>DEMO</Text></View>
              <View style={styles.historyRow}><MessageSquareText size={17} color={colors.muted} /><View style={styles.flex}><Text style={styles.cardTitle}>Diary review</Text><Text style={styles.cardCopy}>Partial teaching kept for teacher review</Text></View><Text style={styles.pendingPill}>REVIEW</Text></View>
              <Text style={styles.disclaimer}>History in this screen is illustrative. It is not an audit log of live database records.</Text>
            </> : null}

            {moreView === 'self-attendance' ? <>
              <PageHeading eyebrow="STAFF ATTENDANCE" title="My attendance" subtitle="Record your presence for today’s workday." />
              <View style={styles.selfCheckCard}><View style={[styles.selfCheckIcon, markedSelfPresent && styles.selfCheckIconDone]}><CalendarCheck size={24} color={markedSelfPresent ? colors.positive : colors.primaryDark} /></View><Text style={styles.profileName}>{markedSelfPresent ? 'Present today' : 'Not marked yet'}</Text><Text style={styles.cardCopy}>Monday, 7 December · Coaching centre</Text>{markedSelfPresent ? <Text style={styles.timeText}>Recorded just now · Demo only</Text> : <Pressable onPress={() => { setMarkedSelfPresent(true); setNotice('Sample self-attendance marked present locally.'); }} style={styles.primaryButton}><Check size={17} color={colors.white} /><Text style={styles.primaryButtonText}>Mark me present</Text></Pressable>}</View>
              <Text style={styles.disclaimer}>A live self-attendance record needs a configured staff identity and attendance policy.</Text>
            </> : null}
          </> : null}
        </ScrollView>

        <View style={styles.bottomNav}>
          <NavItem label="Today" active={tab === 'today'} icon={<CalendarCheck size={19} color={tab === 'today' ? colors.primary : colors.muted} />} onPress={() => { setTab('today'); setMoreView('menu'); setNotice(''); }} />
          <NavItem label="Attendance" active={tab === 'attendance'} icon={<ClipboardCheck size={19} color={tab === 'attendance' ? colors.primary : colors.muted} />} onPress={() => { setTab('attendance'); setMoreView('menu'); setNotice(''); }} />
          <NavItem label="Capture" active={tab === 'capture'} icon={<MessageSquareText size={19} color={tab === 'capture' ? colors.primary : colors.muted} />} onPress={() => { setTab('capture'); setCaptureMode('choose'); setMoreView('menu'); setNotice(''); }} />
          <NavItem label="Students" active={tab === 'students'} icon={<UsersRound size={19} color={tab === 'students' ? colors.primary : colors.muted} />} onPress={() => { setTab('students'); setMoreView('menu'); setNotice(''); }} />
          <NavItem label="More" active={tab === 'more'} icon={<Volume2 size={19} color={tab === 'more' ? colors.primary : colors.muted} />} onPress={() => { setTab('more'); setMoreView('menu'); setNotice(''); }} />
        </View>
      </View>
    </SafeAreaView>
  );
}

function PageHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return <View style={styles.pageHeading}><Text style={styles.eyebrow}>{eyebrow}</Text><Text style={styles.heading}>{title}</Text><Text style={styles.subheading}>{subtitle}</Text></View>;
}

function ActionChip({ title, icon, onPress }: { title: string; icon: React.ReactNode; onPress: () => void }) {
  return <Pressable onPress={onPress} style={styles.actionChip}>{icon}<Text style={styles.actionChipText}>{title}</Text></Pressable>;
}

function QuickAction({ title, detail, icon, onPress }: { title: string; detail: string; icon: React.ReactNode; onPress: () => void }) {
  return <Pressable onPress={onPress} style={styles.quickCard}><View style={styles.quickIcon}>{icon}</View><Text style={styles.quickTitle}>{title}</Text><Text style={styles.quickDetail}>{detail}</Text></Pressable>;
}

function Summary({ value, label, tone }: { value: string; label: string; tone: 'green' | 'red' | 'amber' | 'blue' }) {
  return <View style={styles.summaryCard}><Text style={[styles.summaryValue, tone === 'green' ? styles.green : tone === 'red' ? styles.red : tone === 'amber' ? styles.amber : styles.blue]}>{value}</Text><Text style={styles.summaryLabel}>{label}</Text></View>;
}

function DraftCard({ icon, category, title, detail }: { icon: React.ReactNode; category: string; title: string; detail: string }) {
  return <View style={styles.draftCard}><View style={styles.draftHead}><View style={styles.draftIcon}>{icon}</View><Text style={styles.eyebrow}>{category}</Text><View style={styles.reviewPill}><Text style={styles.reviewPillText}>REVIEW</Text></View></View><Text style={styles.cardTitle}>{title}</Text><Text style={styles.cardCopy}>{detail}</Text></View>;
}

function MoreRow({ icon, title, detail, onPress }: { icon: React.ReactNode; title: string; detail: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={styles.moreRow}><View style={styles.moreIcon}>{icon}</View><View style={styles.flex}><Text style={styles.cardTitle}>{title}</Text><Text style={styles.cardCopy}>{detail}</Text></View><ChevronRight size={18} color={colors.muted} /></Pressable>;
}

function NavItem({ label, active, icon, onPress }: { label: string; active: boolean; icon: React.ReactNode; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress} style={styles.navItem}>{icon}<Text style={[styles.navLabel, active && styles.navLabelActive]}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  page: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, maxWidth: 760, width: '100%', alignSelf: 'center' },
  topbar: { flexDirection: 'row', alignItems: 'center', minHeight: 52, marginBottom: 12 },
  brandMark: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.primaryTint, padding: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 3, marginRight: 11 },
  markSquare: { width: 6, height: 6, backgroundColor: colors.primaryDark, borderRadius: 2 },
  markAccent: { backgroundColor: '#93A3F4' },
  topTitle: { flex: 1 },
  brand: { color: colors.ink, fontWeight: '800', fontSize: 15, letterSpacing: -0.3 },
  portal: { color: colors.primaryDark, fontSize: 11, letterSpacing: 1, fontWeight: '800', marginTop: 2 },
  backButton: { height: 36, width: 36, borderRadius: 13, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', marginRight: 10, borderWidth: 1, borderColor: colors.line },
  bellButton: { width: 38, height: 38, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  bellDot: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: colors.absent, right: 7, top: 7, borderWidth: 1, borderColor: colors.surface },
  demoBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: radii.md, backgroundColor: colors.primaryTint, paddingHorizontal: 12, paddingVertical: 9, marginBottom: 16 },
  demoBannerText: { color: colors.primaryDark, fontSize: 11, fontWeight: '700', flex: 1 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.positiveTint, padding: 12, borderRadius: radii.md, marginBottom: 14 },
  noticeText: { color: colors.positive, fontSize: 12, lineHeight: 17, fontWeight: '600', flex: 1 },
  greeting: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 18 },
  eyebrow: { color: colors.primaryDark, fontSize: 11, lineHeight: 14, letterSpacing: 1, fontWeight: '800', marginBottom: 7 },
  heading: { color: colors.ink, fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: -0.8 },
  subheading: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 5 },
  avatar: { height: 48, width: 48, borderRadius: 18, backgroundColor: '#F1D5AD', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#64441F', fontSize: 18, fontWeight: '800' },
  selfAttendance: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radii.lg, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 },
  selfAttendanceDone: { backgroundColor: colors.positiveTint, borderColor: '#C8E1D1' },
  selfIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  cardTitle: { color: colors.ink, fontSize: 14, lineHeight: 19, fontWeight: '700' },
  cardCopy: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 3 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11, marginTop: 5 },
  sectionTitle: { color: colors.ink, fontSize: 17, lineHeight: 23, fontWeight: '800', letterSpacing: -0.25 },
  sectionMeta: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  classCard: { flexDirection: 'row', minHeight: 92 },
  timeline: { width: 25, alignItems: 'center', borderLeftWidth: 1, borderLeftColor: '#D9DBD3', marginLeft: 6 },
  timelineLast: { borderLeftColor: 'transparent' },
  timelineDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#C8CDC6', borderWidth: 2, borderColor: colors.canvas, marginLeft: -1, marginTop: 5 },
  timelineDotActive: { backgroundColor: colors.primary, width: 12, height: 12, borderRadius: 6, marginTop: 4 },
  classBody: { flex: 1, paddingHorizontal: 12, paddingTop: 1, paddingBottom: 18 },
  classHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 },
  classTime: { color: colors.primaryDark, fontWeight: '800', fontSize: 11 },
  statePill: { color: colors.muted, backgroundColor: '#ECEDE8', paddingHorizontal: 8, paddingVertical: 4, borderRadius: radii.pill, fontSize: 11, fontWeight: '700' },
  statePillActive: { color: colors.positive, backgroundColor: colors.positiveTint },
  classActions: { flexDirection: 'row', gap: 7, marginTop: 10, flexWrap: 'wrap' },
  actionChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primaryTint, paddingHorizontal: 10, paddingVertical: 7, borderRadius: radii.pill },
  actionChipText: { color: colors.primaryDark, fontWeight: '700', fontSize: 11 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  quickCard: { width: '48%', flexGrow: 1, minWidth: 135, padding: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radii.md },
  quickIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  quickTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  quickDetail: { color: colors.muted, fontSize: 11, lineHeight: 15, marginTop: 4 },
  attentionCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.cautionTint, borderRadius: radii.md, padding: 12, marginBottom: 18 },
  attentionIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#F1E2BC', alignItems: 'center', justifyContent: 'center' },
  pageHeading: { marginTop: 11, marginBottom: 21 },
  infoStrip: { flexDirection: 'row', gap: 9, alignItems: 'center', backgroundColor: colors.primaryTint, borderRadius: radii.md, padding: 12, marginBottom: 14 },
  infoText: { flex: 1, color: colors.primaryDark, fontSize: 11, lineHeight: 16, fontWeight: '600' },
  attendanceSummary: { flexDirection: 'row', gap: 9, marginBottom: 14 },
  summaryCard: { flex: 1, backgroundColor: colors.surface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, paddingVertical: 12, paddingHorizontal: 10 },
  summaryValue: { fontSize: 19, lineHeight: 24, fontWeight: '800' },
  summaryLabel: { color: colors.muted, fontSize: 11, letterSpacing: 0.7, fontWeight: '800', marginTop: 3 },
  green: { color: colors.positive }, red: { color: colors.absent }, amber: { color: colors.caution }, blue: { color: colors.primaryDark },
  rosterRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, padding: 10, marginBottom: 8 },
  initials: { height: 36, width: 36, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EEF0E9' },
  initialsText: { color: colors.ink, fontWeight: '800', fontSize: 11 },
  statusChoices: { flexDirection: 'row', gap: 4 },
  statusChoice: { width: 29, height: 29, borderRadius: 10, backgroundColor: '#F0F0EC', alignItems: 'center', justifyContent: 'center' },
  presentSelected: { backgroundColor: colors.positiveTint }, absentSelected: { backgroundColor: colors.absentTint }, leaveSelected: { backgroundColor: colors.cautionTint },
  statusChoiceText: { color: colors.muted, fontSize: 11, fontWeight: '800' },
  statusChoiceTextSelected: { color: colors.ink },
  primaryButton: { minHeight: 48, backgroundColor: colors.primary, borderRadius: 16, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 9, marginTop: 15 },
  primaryButtonText: { color: colors.white, fontSize: 13, fontWeight: '800' },
  disclaimer: { color: colors.muted, fontSize: 11, lineHeight: 15, marginTop: 12, marginBottom: 16 },
  captureContext: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radii.lg, padding: 15, marginBottom: 14 },
  voiceButton: { backgroundColor: colors.primaryTint, borderRadius: radii.lg, padding: 15, flexDirection: 'row', alignItems: 'center', gap: 12 },
  voiceIcon: { height: 44, width: 44, borderRadius: 15, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  voiceTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' }, voiceCopy: { color: colors.muted, fontSize: 11, lineHeight: 15, marginTop: 4 },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 19 },
  orLine: { height: 1, flex: 1, backgroundColor: colors.line },
  orText: { color: colors.muted, fontSize: 11, letterSpacing: 0.8, fontWeight: '800' },
  captureInput: { minHeight: 130, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radii.md, padding: 14, color: colors.ink, fontSize: 13, lineHeight: 20, textAlignVertical: 'top' },
  secondaryButton: { minHeight: 45, paddingHorizontal: 14, borderRadius: 15, borderColor: colors.line, borderWidth: 1, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 10 },
  secondaryButtonText: { color: colors.primaryDark, fontSize: 12, fontWeight: '800' },
  buttonMuted: { opacity: 0.5 },
  privacyBox: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.positiveTint, padding: 12, borderRadius: radii.md, marginTop: 17 },
  privacyText: { color: colors.positive, flex: 1, fontSize: 11, lineHeight: 15, fontWeight: '600' },
  transcriptInput: { color: colors.ink, fontSize: 13, lineHeight: 19, marginTop: 8, minHeight: 68, textAlignVertical: 'top' },
  draftCard: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radii.md, padding: 13, marginTop: 9 },
  draftHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 9 },
  draftIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  reviewPill: { marginLeft: 'auto', backgroundColor: colors.cautionTint, borderRadius: radii.pill, paddingHorizontal: 7, paddingVertical: 4 },
  reviewPillText: { color: colors.caution, fontSize: 11, letterSpacing: 0.6, fontWeight: '800' },
  reviewNotice: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.cautionTint, borderRadius: radii.md, padding: 11, marginTop: 12 },
  reviewNoticeText: { flex: 1, color: colors.caution, fontSize: 11, lineHeight: 15, fontWeight: '600' },
  textButton: { alignItems: 'center', padding: 12 }, textButtonText: { color: colors.primaryDark, fontSize: 12, fontWeight: '700' },
  successCard: { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.line, alignItems: 'center', padding: 22, marginTop: 14 },
  successIcon: { width: 50, height: 50, borderRadius: 18, backgroundColor: colors.positiveTint, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  inlineLink: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 14 }, inlineLinkText: { color: colors.primaryDark, fontSize: 12, fontWeight: '800' },
  backLink: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -8, marginBottom: 13 },
  profileCard: { backgroundColor: colors.surface, borderRadius: radii.lg, borderColor: colors.line, borderWidth: 1, padding: 18, alignItems: 'center', marginBottom: 19 },
  profileAvatar: { width: 56, height: 56, borderRadius: 20, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center', marginBottom: 9 },
  profileAvatarText: { color: colors.primaryDark, fontWeight: '800', fontSize: 16 },
  profileName: { color: colors.ink, fontSize: 18, lineHeight: 24, fontWeight: '800', marginBottom: 3 },
  profileStats: { flexDirection: 'row', gap: 7, width: '100%', marginTop: 15 },
  fieldLabel: { color: colors.muted, fontSize: 11, letterSpacing: 0.8, fontWeight: '800', marginBottom: 8, marginTop: 6 },
  remarkInput: { minHeight: 90, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radii.md, padding: 13, color: colors.ink, fontSize: 12, lineHeight: 18, textAlignVertical: 'top' },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: colors.line },
  historyText: { color: colors.ink, fontSize: 12, lineHeight: 18, flex: 1 },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 45, paddingHorizontal: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 14, marginBottom: 10 },
  searchInput: { flex: 1, height: 42, color: colors.ink, fontSize: 12 },
  studentRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: radii.md, padding: 11, borderWidth: 1, borderColor: colors.line, marginBottom: 7 },
  emptyText: { textAlign: 'center', color: colors.muted, fontSize: 12, padding: 28 },
  moreRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  moreIcon: { width: 39, height: 39, borderRadius: 14, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  announcementCard: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radii.md, padding: 14, marginBottom: 9 },
  announcementUnread: { borderColor: '#C5CDF7', backgroundColor: '#FBFBFF' },
  announcementHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  unreadPill: { backgroundColor: colors.primaryTint, paddingHorizontal: 7, paddingVertical: 4, borderRadius: radii.pill },
  unreadText: { color: colors.primaryDark, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  timeText: { color: colors.muted, fontSize: 11, marginTop: 8 },
  historyDate: { paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.line },
  acceptedPill: { color: colors.positive, fontSize: 11, fontWeight: '800', backgroundColor: colors.positiveTint, paddingHorizontal: 7, paddingVertical: 4, borderRadius: radii.pill },
  pendingPill: { color: colors.caution, fontSize: 11, fontWeight: '800', backgroundColor: colors.cautionTint, paddingHorizontal: 7, paddingVertical: 4, borderRadius: radii.pill },
  selfCheckCard: { backgroundColor: colors.surface, borderRadius: radii.lg, borderColor: colors.line, borderWidth: 1, padding: 22, alignItems: 'center' },
  selfCheckIcon: { width: 58, height: 58, borderRadius: 20, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  selfCheckIconDone: { backgroundColor: colors.positiveTint },
  bottomNav: { flexDirection: 'row', minHeight: 62, paddingHorizontal: 5, paddingTop: 8, paddingBottom: 5, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.surface, justifyContent: 'space-around' },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  navLabel: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  navLabelActive: { color: colors.primaryDark, fontWeight: '800' },
});
