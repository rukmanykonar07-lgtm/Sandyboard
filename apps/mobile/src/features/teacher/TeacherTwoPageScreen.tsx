import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, useRouter } from 'expo-router';
import {
  ArrowRight, Bell, BookOpenText, CalendarCheck, Check, ChevronRight, CircleCheck,
  Clock3, FileText, History, MessageSquareText, Mic, Send, ShieldCheck, UsersRound,
} from 'lucide-react-native';
import { AppText as Text } from '@/design/AppText';
import { colors, radii } from '@/design/tokens';

type Page = 'update' | 'workspace';
type DraftField = 'attendance' | 'diary' | 'syllabus' | 'homework' | 'remark';
type Draft = Record<DraftField, string>;
type HistoryItem = { id: string; date: string; title: string; detail: string; kind: string };
type Announcement = { id: string; title: string; body: string; time: string; read: boolean; replyDraft: string; replySent?: string };

const sampleTranscript = 'today aayan and shivam are absent arnav teased maira throughout the class and gravitation was started today and x topics were covered this and q3 1 to 3 question are homework';
const emptyDraft: Draft = { attendance: '', diary: '', syllabus: '', homework: '', remark: '' };

const localHistory: HistoryItem[] = [
  { id: 'h1', date: 'Yesterday · 7 Dec', title: 'Class update', detail: 'Grade 10 · Science · Diary and homework reviewed', kind: 'SAMPLE' },
  { id: 'h2', date: 'Yesterday · 7 Dec', title: 'Private student note', detail: 'Grade 10 · Follow-up saved for teacher review', kind: 'SAMPLE' },
  { id: 'h3', date: '6 Dec', title: 'Class attendance', detail: 'Grade 10 · Batch B · One absence marked', kind: 'SAMPLE' },
  { id: 'h4', date: '6 Dec', title: 'Leave request', detail: 'One day · Approved in sample history', kind: 'SAMPLE' },
];

const initialAnnouncements: Announcement[] = [
  { id: 'a1', title: 'Staff meeting', body: 'Please meet in the faculty room at 4:15 pm.', time: 'Today · 8:30 am', read: false, replyDraft: '' },
  { id: 'a2', title: 'Term plan review', body: 'Science term plans are due for review this Friday.', time: 'Yesterday', read: false, replyDraft: '' },
  { id: 'a3', title: 'Updated class schedule', body: 'The Wednesday Grade 10 session starts at 10:30 am.', time: '6 Dec', read: true, replyDraft: '' },
];

function parseTeacherNote(text: string): Draft {
  const source = text.toLowerCase();
  return {
    attendance: source.includes('absent')
      ? ['aayan', 'shivam'].filter((name) => source.includes(name)).map((name) => name === 'aayan' ? 'Aayan Deshmukh · Absent' : 'Shivam Patil · Absent').join('\n')
      : '',
    diary: source.includes('gravitation') ? 'Started Gravitation today; X topics covered (please confirm the number).' : '',
    syllabus: source.includes('gravitation') ? 'Gravitation · Started today · “X topics” needs clarification. Select the exact textbook topics before any progress is counted.' : '',
    homework: source.includes('homework') && /q\s*3/i.test(text) ? 'Q3 · Questions 1–3' : source.includes('homework') ? text.slice(Math.max(0, source.indexOf('homework') - 20)).trim() : '',
    remark: source.includes('teased') && source.includes('arnav') && source.includes('maira') ? 'Private follow-up: Arnav teased Maira throughout the class. Verify names and wording before saving.' : '',
  };
}

function todayLabel() {
  return new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' }).format(new Date());
}

function greeting() {
  const hour = Number(new Intl.DateTimeFormat('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date()));
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

export function TeacherTwoPageScreen() {
  if (!__DEV__) return <Redirect href="/" />;
  const router = useRouter();
  const [page, setPage] = useState<Page>('update');
  const [message, setMessage] = useState(sampleTranscript);
  const [draft, setDraft] = useState<Draft>(() => parseTeacherNote(sampleTranscript));
  const [included, setIncluded] = useState<Record<DraftField, boolean>>({ attendance: true, diary: true, syllabus: true, homework: true, remark: true });
  const [isStale, setIsStale] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [selfPresent, setSelfPresent] = useState(false);
  const [leaveStart, setLeaveStart] = useState('');
  const [leaveEnd, setLeaveEnd] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveStatus, setLeaveStatus] = useState('');
  const [history, setHistory] = useState(localHistory);
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [notice, setNotice] = useState('');

  const selectedCount = useMemo(() => (Object.keys(included) as DraftField[]).filter((field) => included[field] && draft[field].trim()).length, [draft, included]);
  const updateField = (field: DraftField, value: string) => setDraft((current) => ({ ...current, [field]: value }));

  const prepareDraft = () => {
    setDraft(parseTeacherNote(message));
    setIncluded({ attendance: true, diary: true, syllabus: true, homework: true, remark: true });
    setIsStale(false);
    setSaved(false);
    setNotice('Review each suggested record below. Names, the “X” topic count and sensitive notes need your confirmation.');
  };

  const saveUpdate = () => {
    if (!selectedCount || isSaving || isStale) return;
    setIsSaving(true);
    setNotice('Saving this sample update to local demo history…');
    setTimeout(() => {
      const date = todayLabel();
      const savedRecords = (Object.keys(included) as DraftField[])
        .filter((field) => included[field] && draft[field].trim())
        .map((field) => ({
          id: `${field}-${Date.now()}`,
          date,
          title: ({ attendance: 'Class attendance', diary: 'Class diary', syllabus: 'Syllabus review candidate', homework: 'Homework', remark: 'Private student follow-up' } as Record<DraftField, string>)[field],
          detail: draft[field].replaceAll('\n', ' · '),
          kind: 'LOCAL DEMO',
        }));
      setHistory((current) => [...savedRecords, ...current]);
      setIsSaving(false);
      setSaved(true);
      setNotice('Confirmed in this preview. It is in local demo history only; no live database record was written.');
    }, 1000);
  };

  const submitLeave = () => {
    const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
    if (!validDate(leaveStart) || !validDate(leaveEnd) || leaveEnd < leaveStart || !leaveReason.trim()) {
      setLeaveStatus('Enter valid start and end dates (YYYY-MM-DD) and a reason.');
      return;
    }
    setLeaveStatus(`Pending review · ${leaveStart}${leaveEnd === leaveStart ? '' : ` to ${leaveEnd}`} · Local demo only`);
    setHistory((current) => [{ id: `leave-${Date.now()}`, date: todayLabel(), title: 'Leave application', detail: `${leaveStart} to ${leaveEnd} · Pending review`, kind: 'LOCAL DEMO' }, ...current]);
    setNotice('Leave request added to the local preview. No administrator was notified.');
  };

  const sendReply = (id: string) => {
    setAnnouncements((current) => current.map((item) => item.id === id
      ? { ...item, read: true, replySent: item.replyDraft.trim() || undefined, replyDraft: '' }
      : item));
    setNotice('Announcement marked read. Any reply is shown only in this local preview.');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.page}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.brandMark}><View style={styles.markSquare} /><View style={[styles.markSquare, styles.markAccent]} /><View style={[styles.markSquare, styles.markAccent]} /><View style={styles.markSquare} /></View>
            <View style={styles.flex}><Text style={styles.brand}>sandyboard</Text><Text style={styles.brandSub}>TEACHER SPACE</Text></View>
            <View style={styles.demoPill}><Text style={styles.demoPillText}>DEMO</Text></View>
          </View>
          <View style={styles.demoBanner}><ShieldCheck size={15} color={colors.primaryDark} /><Text style={styles.bannerText}>Sample teacher workspace · Actions stay on this device preview</Text></View>
          {notice ? <View style={styles.notice}><CircleCheck size={16} color={colors.positive} /><Text style={styles.noticeText}>{notice}</Text></View> : null}

          {page === 'update' ? <>
            <View style={styles.greeting}><View style={styles.flex}><Text style={styles.eyebrow}>{todayLabel().toUpperCase()}</Text><Text style={styles.title}>{greeting()}, Riya</Text><Text style={styles.subheading}>Let’s capture what happened in class.</Text></View><View style={styles.avatar}><Text style={styles.avatarText}>R</Text></View></View>
            <View style={styles.classContext}><View style={styles.contextIcon}><BookOpenText size={18} color={colors.primaryDark} /></View><View style={styles.flex}><Text style={styles.cardTitle}>Grade 10 · Batch B</Text><Text style={styles.cardCopy}>Science · Gravitation · Today’s class</Text></View><ChevronRight size={17} color={colors.muted} /></View>

            <View style={styles.capturePanel}>
              <View style={styles.capturePanelTop}><View style={styles.micBadge}><Mic size={20} color={colors.white} /></View><View style={styles.flex}><Text style={styles.cardTitle}>Speak your class update</Text><Text style={styles.cardCopy}>Voice capture is not connected in this build.</Text></View><View style={styles.comingSoon}><Text style={styles.comingSoonText}>SOON</Text></View></View>
              <View style={styles.voiceHint}><Text style={styles.voiceHintText}>For now, type or paste the whole note. Later, speech-to-text will fill this same review flow.</Text></View>
              <Text style={styles.fieldLabel}>YOUR NOTE · EDIT ANYTIME</Text>
              <TextInput accessibilityLabel="Whole class update note" multiline value={message} onChangeText={(value) => { setMessage(value); setIsStale(true); setSaved(false); }} textAlignVertical="top" style={styles.messageInput} />
              <Pressable accessibilityRole="button" onPress={prepareDraft} style={styles.prepareButton}><Text style={styles.prepareButtonText}>{isStale ? 'Refresh suggested records' : 'Prepare / refresh suggestions'}</Text><ArrowRight size={16} color={colors.primaryDark} /></Pressable>
            </View>

            <View style={styles.sectionHeader}><View><Text style={styles.sectionTitle}>Suggested records</Text><Text style={styles.sectionSub}>Check the details and choose what to include.</Text></View><View style={styles.countPill}><Text style={styles.countText}>{selectedCount} selected</Text></View></View>
            {isStale ? <View style={styles.staleNotice}><Clock3 size={15} color={colors.caution} /><Text style={styles.staleText}>The note changed. Refresh suggestions before confirming so nothing stale is saved.</Text></View> : null}

            <SuggestionCard title="Class attendance" subtitle="Grade 10 · Batch B · Today" icon={<UsersRound size={17} color={colors.primaryDark} />} selected={included.attendance} onToggle={() => setIncluded((current) => ({ ...current, attendance: !current.attendance }))} value={draft.attendance} onChangeText={(value) => updateField('attendance', value)} placeholder="Add each learner and attendance status" busy={isSaving} />
            <View style={[styles.previewCard, isSaving && styles.busyCard]}>
              <View style={styles.previewHeader}><View style={styles.cardIcon}><MessageSquareText size={17} color={colors.primaryDark} /></View><View style={styles.flex}><Text style={styles.cardTitle}>Class diary</Text><Text style={styles.cardCopy}>Parent diary preview · Draft for today</Text></View><SelectButton selected={included.diary} onPress={() => setIncluded((current) => ({ ...current, diary: !current.diary }))} /></View>
              <View style={styles.diaryPreview}><View style={styles.diaryPreviewTop}><Text style={styles.diarySubject}>SCIENCE · GRADE 10 · BATCH B</Text><Text style={styles.draftTag}>DRAFT</Text></View><Text style={styles.diaryTopic}>Gravitation</Text><Text style={styles.diaryDate}>{todayLabel()}</Text><TextInput accessibilityLabel="Edit class diary preview" multiline value={draft.diary} onChangeText={(value) => updateField('diary', value)} placeholder="Write what the class learned" textAlignVertical="top" style={styles.diaryInput} /></View>
              {isSaving ? <SavingOverlay /> : null}
            </View>
            <View style={styles.previewCard}>
              <View style={styles.previewHeader}><View style={styles.cardIcon}><BookOpenText size={17} color={colors.primaryDark} /></View><View style={styles.flex}><Text style={styles.cardTitle}>Syllabus progress review</Text><Text style={styles.cardCopy}>Teacher review · Not counted yet</Text></View><SelectButton selected={included.syllabus} onPress={() => setIncluded((current) => ({ ...current, syllabus: !current.syllabus }))} /></View>
              <View style={styles.progressPreview}><View style={styles.progressTrack}><View style={styles.progressFill} /></View><Text style={styles.progressCaption}>Progress stays unchanged until you confirm exact topics.</Text></View>
              <TextInput accessibilityLabel="Edit suggested syllabus record" multiline value={draft.syllabus} onChangeText={(value) => updateField('syllabus', value)} placeholder="Choose an exact topic and teaching status" textAlignVertical="top" style={styles.suggestionInput} />
              <Text style={styles.warningCopy}>“X topics” is unclear. Progress must stay unchanged until you select exact topics and confirm them in syllabus review.</Text>
              <Pressable accessibilityRole="button" onPress={() => router.push('/teacher/syllabus')} style={styles.inlineLink}><Text style={styles.inlineLinkText}>Open term plan and diary review</Text><ArrowRight size={15} color={colors.primaryDark} /></Pressable>
              {isSaving ? <SavingOverlay /> : null}
            </View>
            <SuggestionCard title="Homework" subtitle="Assignment preview · Not part of syllabus completion" icon={<FileText size={17} color={colors.primaryDark} />} selected={included.homework} onToggle={() => setIncluded((current) => ({ ...current, homework: !current.homework }))} value={draft.homework} onChangeText={(value) => updateField('homework', value)} placeholder="Describe the homework" busy={isSaving} />
            <View style={styles.privateCard}>
              <View style={styles.previewHeader}><View style={[styles.cardIcon, styles.privateIcon]}><ShieldCheck size={17} color={colors.caution} /></View><View style={styles.flex}><Text style={styles.cardTitle}>Private student follow-up</Text><Text style={styles.cardCopy}>Staff-only preview · Never included in parent diary</Text></View><SelectButton selected={included.remark} onPress={() => setIncluded((current) => ({ ...current, remark: !current.remark }))} /></View>
              <TextInput accessibilityLabel="Edit private student follow-up note" multiline value={draft.remark} onChangeText={(value) => updateField('remark', value)} placeholder="Use a factual, specific observation. Confirm names before saving." textAlignVertical="top" style={styles.suggestionInput} />
              <Text style={styles.warningCopy}>Sensitive learner note. Check the facts and school safeguarding process; keep it private unless separately approved for sharing.</Text>
              {isSaving ? <SavingOverlay /> : null}
            </View>

            <Pressable accessibilityRole="button" onPress={() => { setManualMode(true); setDraft(emptyDraft); setIncluded({ attendance: true, diary: true, syllabus: false, homework: true, remark: true }); setMessage(''); setIsStale(false); setSaved(false); setNotice('Manual entry is ready. Fill only the categories you need.'); }} style={styles.manualButton}><Text style={styles.manualButtonText}>{manualMode ? 'Manual entry selected' : 'Start a manual update instead'}</Text><ArrowRight size={15} color={colors.primaryDark} /></Pressable>
            <Pressable accessibilityRole="button" disabled={!selectedCount || isSaving || isStale} onPress={saveUpdate} style={[styles.primaryButton, (!selectedCount || isSaving || isStale) && styles.buttonDisabled]}>
              {isSaving ? <ActivityIndicator size="small" color={colors.white} /> : saved ? <Check size={17} color={colors.white} /> : <Send size={16} color={colors.white} />}
              <Text style={styles.primaryButtonText}>{isSaving ? 'Confirming update…' : saved ? 'Update confirmed in demo' : `Confirm ${selectedCount} selected record${selectedCount === 1 ? '' : 's'}`}</Text>
            </Pressable>
            <View style={styles.privacyBox}><ShieldCheck size={16} color={colors.positive} /><Text style={styles.privacyText}>Nothing is sent automatically. Confirmed items are local preview records; the live database is not connected to these actions.</Text></View>
          </> : <>
            <Text style={styles.eyebrow}>{todayLabel().toUpperCase()}</Text><Text style={styles.title}>My workspace</Text><Text style={styles.subheading}>Your attendance, past work, requests and school updates.</Text>
            <View style={styles.selfCard}>
              <View style={[styles.selfIcon, selfPresent && styles.selfIconDone]}><CalendarCheck size={20} color={selfPresent ? colors.positive : colors.primaryDark} /></View>
              <View style={styles.flex}><Text style={styles.cardTitle}>{selfPresent ? 'You’re marked present' : 'Mark yourself present'}</Text><Text style={styles.cardCopy}>{selfPresent ? 'Today · Recorded in this preview' : 'Record your workday check-in.'}</Text></View>
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: selfPresent }} disabled={selfPresent} onPress={() => { setSelfPresent(true); setHistory((current) => [{ id: `self-${Date.now()}`, date: todayLabel(), title: 'Teacher attendance', detail: 'Present · Today · Local demo', kind: 'LOCAL DEMO' }, ...current]); setNotice('Your check-in is recorded in this local preview only.'); }} style={[styles.smallAction, selfPresent && styles.smallActionDone]}><Text style={[styles.smallActionText, selfPresent && styles.smallActionDoneText]}>{selfPresent ? 'Present' : 'Check in'}</Text></Pressable>
            </View>

            <Section title="Work history" subtitle="Recent activity across attendance, diary, homework, syllabus and notes." icon={<History size={18} color={colors.primaryDark} />} />
            <View style={styles.historyCard}>{history.map((item) => <View key={item.id} style={styles.historyRow}><View style={styles.historyIcon}><CircleCheck size={16} color={colors.positive} /></View><View style={styles.flex}><Text style={styles.historyDate}>{item.date}</Text><Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.cardCopy} numberOfLines={2}>{item.detail}</Text></View><Text style={styles.sampleTag}>{item.kind}</Text></View>)}</View>

            <Section title="Apply for leave" subtitle="Submit dates and a reason for admin review." icon={<CalendarCheck size={18} color={colors.primaryDark} />} />
            <View style={styles.formCard}>
              <Text style={styles.fieldLabel}>FROM · YYYY-MM-DD</Text><TextInput accessibilityLabel="Leave start date" value={leaveStart} onChangeText={setLeaveStart} placeholder="2026-12-10" autoCapitalize="none" style={styles.formInput} />
              <Text style={styles.fieldLabel}>TO · YYYY-MM-DD</Text><TextInput accessibilityLabel="Leave end date" value={leaveEnd} onChangeText={setLeaveEnd} placeholder="2026-12-10" autoCapitalize="none" style={styles.formInput} />
              <Text style={styles.fieldLabel}>REASON</Text><TextInput accessibilityLabel="Leave reason" multiline value={leaveReason} onChangeText={setLeaveReason} placeholder="Add a short reason for your admin." textAlignVertical="top" style={styles.reasonInput} />
              <Pressable accessibilityRole="button" onPress={submitLeave} style={styles.outlineButton}><Text style={styles.outlineButtonText}>Submit leave application</Text><ArrowRight size={15} color={colors.primaryDark} /></Pressable>
              {leaveStatus ? <View style={styles.statusNote}><Clock3 size={15} color={colors.caution} /><Text style={styles.statusText}>{leaveStatus}</Text></View> : null}
              <Text style={styles.smallDisclaimer}>Preview only: no admin is notified and no real approval status is available.</Text>
            </View>

            <Section title="Announcements and alerts" subtitle="Read school notices and draft a response." icon={<Bell size={18} color={colors.primaryDark} />} />
            {announcements.map((item) => <View key={item.id} style={[styles.announcementCard, !item.read && styles.announcementUnread]}>
              <View style={styles.announcementHeader}><Text style={styles.cardTitle}>{item.title}</Text><Text style={[styles.readPill, !item.read && styles.newPill]}>{item.read ? 'READ' : 'NEW'}</Text></View>
              <Text style={styles.cardCopy}>{item.body}</Text><Text style={styles.timeText}>{item.time}</Text>
              {item.replySent ? <View style={styles.replySent}><Check size={14} color={colors.positive} /><Text style={styles.replySentText}>Your reply: {item.replySent}</Text></View> : <>
                <TextInput accessibilityLabel={`Reply to ${item.title}`} value={item.replyDraft} onChangeText={(value) => setAnnouncements((current) => current.map((notice) => notice.id === item.id ? { ...notice, replyDraft: value } : notice))} placeholder="Reply to this notice (optional)" style={styles.replyInput} />
                <Pressable accessibilityRole="button" onPress={() => sendReply(item.id)} style={styles.replyButton}><Text style={styles.replyButtonText}>{item.replyDraft.trim() ? 'Save reply in preview' : 'Mark as read'}</Text><ChevronRight size={15} color={colors.primaryDark} /></Pressable>
              </>}
            </View>)}
            <Pressable accessibilityRole="button" onPress={() => router.push('/teacher/syllabus')} style={styles.termLink}><View style={styles.cardIcon}><BookOpenText size={17} color={colors.primaryDark} /></View><View style={styles.flex}><Text style={styles.cardTitle}>Term plan and diary review</Text><Text style={styles.cardCopy}>Review exact topic matches before confirming progress.</Text></View><ChevronRight size={17} color={colors.muted} /></Pressable>
            <View style={styles.privacyBox}><ShieldCheck size={16} color={colors.positive} /><Text style={styles.privacyText}>This is a local sample workspace. Check-ins, leave requests, replies and history do not write to Supabase.</Text></View>
          </>}
        </ScrollView>
        <View style={styles.bottomNav}>
          <NavItem label="Daily update" active={page === 'update'} icon={<MessageSquareText size={19} color={page === 'update' ? colors.primary : colors.muted} />} onPress={() => { setPage('update'); setNotice(''); }} />
          <NavItem label="My workspace" active={page === 'workspace'} icon={<UsersRound size={19} color={page === 'workspace' ? colors.primary : colors.muted} />} onPress={() => { setPage('workspace'); setNotice(''); }} />
        </View>
      </View>
    </SafeAreaView>
  );
}

function SelectButton({ selected, onPress }: { selected: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.selectButton, selected && styles.selectButtonOn]}><Text style={[styles.selectButtonText, selected && styles.selectButtonTextOn]}>{selected ? 'INCLUDE' : 'SKIP'}</Text></Pressable>;
}

function SuggestionCard({ title, subtitle, icon, selected, onToggle, value, onChangeText, placeholder, busy }: { title: string; subtitle: string; icon: React.ReactNode; selected: boolean; onToggle: () => void; value: string; onChangeText: (value: string) => void; placeholder: string; busy: boolean }) {
  return <View style={[styles.previewCard, busy && styles.busyCard]}>
    <View style={styles.previewHeader}><View style={styles.cardIcon}>{icon}</View><View style={styles.flex}><Text style={styles.cardTitle}>{title}</Text><Text style={styles.cardCopy}>{subtitle}</Text></View><SelectButton selected={selected} onPress={onToggle} /></View>
    <TextInput accessibilityLabel={`Edit ${title}`} multiline value={value} onChangeText={onChangeText} placeholder={placeholder} textAlignVertical="top" style={styles.suggestionInput} />
    {busy ? <SavingOverlay /> : null}
  </View>;
}

function SavingOverlay() {
  return <View pointerEvents="none" style={styles.savingOverlay}><ActivityIndicator size="small" color={colors.primaryDark} /><Text style={styles.savingText}>Saving to preview…</Text></View>;
}

function Section({ title, subtitle, icon }: { title: string; subtitle: string; icon: React.ReactNode }) {
  return <View style={styles.sectionHeader}><View style={styles.sectionTitleBlock}><View style={styles.sectionIcon}>{icon}</View><View style={styles.flex}><Text style={styles.sectionTitle}>{title}</Text><Text style={styles.sectionSub}>{subtitle}</Text></View></View></View>;
}

function NavItem({ label, active, icon, onPress }: { label: string; active: boolean; icon: React.ReactNode; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress} style={styles.navItem}>{icon}<Text style={[styles.navLabel, active && styles.navLabelActive]}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas }, page: { flex: 1 }, content: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 6, paddingBottom: 30 },
  header: { minHeight: 50, flexDirection: 'row', alignItems: 'center', marginBottom: 10 }, brandMark: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.primaryTint, padding: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 3, marginRight: 10 }, markSquare: { width: 6, height: 6, backgroundColor: colors.primaryDark, borderRadius: 2 }, markAccent: { backgroundColor: '#93A3F4' }, flex: { flex: 1 }, brand: { color: colors.ink, fontSize: 15, fontWeight: '800' }, brandSub: { color: colors.primaryDark, fontSize: 9, letterSpacing: 1, fontWeight: '800', marginTop: 2 }, demoPill: { backgroundColor: colors.primaryTint, borderRadius: radii.pill, paddingHorizontal: 9, paddingVertical: 5 }, demoPillText: { color: colors.primaryDark, fontSize: 9, letterSpacing: .7, fontWeight: '800' },
  demoBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: radii.md, backgroundColor: colors.primaryTint, padding: 10, marginBottom: 16 }, bannerText: { flex: 1, color: colors.primaryDark, fontSize: 10, lineHeight: 15, fontWeight: '700' }, notice: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 11, marginBottom: 13, borderRadius: radii.md, backgroundColor: colors.positiveTint }, noticeText: { flex: 1, color: colors.positive, fontSize: 11, lineHeight: 16, fontWeight: '600' },
  greeting: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, marginTop: 3 }, eyebrow: { color: colors.primaryDark, fontSize: 9, letterSpacing: 1, fontWeight: '800', marginBottom: 6 }, title: { color: colors.ink, fontSize: 27, lineHeight: 33, fontWeight: '800', letterSpacing: -.7 }, subheading: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 4 }, avatar: { width: 46, height: 46, borderRadius: 17, backgroundColor: '#F1D5AD', alignItems: 'center', justifyContent: 'center', marginLeft: 10 }, avatarText: { color: '#64441F', fontSize: 18, fontWeight: '800' },
  classContext: { flexDirection: 'row', alignItems: 'center', gap: 11, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, padding: 13, marginBottom: 13 }, contextIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }, cardTitle: { color: colors.ink, fontSize: 13, lineHeight: 18, fontWeight: '700' }, cardCopy: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 3 },
  capturePanel: { borderRadius: radii.lg, padding: 15, backgroundColor: '#FFFDF9', borderWidth: 1, borderColor: '#E9E0D2', marginBottom: 21 }, capturePanelTop: { flexDirection: 'row', alignItems: 'center', gap: 10 }, micBadge: { width: 40, height: 40, borderRadius: 15, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, comingSoon: { paddingHorizontal: 7, paddingVertical: 4, backgroundColor: '#F3F0E9', borderRadius: radii.pill }, comingSoonText: { color: colors.muted, fontSize: 8, fontWeight: '800', letterSpacing: .5 }, voiceHint: { backgroundColor: '#F5F2EB', borderRadius: radii.md, paddingHorizontal: 11, paddingVertical: 9, marginTop: 11 }, voiceHintText: { color: colors.muted, fontSize: 10, lineHeight: 15 }, fieldLabel: { color: colors.muted, fontSize: 9, letterSpacing: .7, fontWeight: '800', marginTop: 13, marginBottom: 7 }, messageInput: { minHeight: 96, borderWidth: 1, borderColor: colors.line, borderRadius: radii.md, backgroundColor: colors.surface, color: colors.ink, fontSize: 12, lineHeight: 18, padding: 11 }, prepareButton: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, borderRadius: radii.md, backgroundColor: colors.primaryTint, marginTop: 10 }, prepareButtonText: { color: colors.primaryDark, fontSize: 11, fontWeight: '800' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, marginTop: 6 }, sectionTitleBlock: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }, sectionIcon: { width: 37, height: 37, borderRadius: 13, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }, sectionTitle: { color: colors.ink, fontSize: 16, lineHeight: 21, fontWeight: '800', letterSpacing: -.2 }, sectionSub: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 2 }, countPill: { paddingHorizontal: 8, paddingVertical: 5, backgroundColor: colors.primaryTint, borderRadius: radii.pill, marginLeft: 8 }, countText: { color: colors.primaryDark, fontSize: 9, fontWeight: '800' }, staleNotice: { flexDirection: 'row', gap: 8, backgroundColor: colors.cautionTint, borderRadius: radii.md, padding: 10, marginBottom: 11 }, staleText: { flex: 1, color: colors.caution, fontSize: 10, lineHeight: 15, fontWeight: '600' },
  previewCard: { position: 'relative', overflow: 'hidden', backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radii.lg, padding: 13, marginBottom: 10 }, privateCard: { position: 'relative', overflow: 'hidden', backgroundColor: '#FFFCF6', borderColor: '#E9DDCA', borderWidth: 1, borderRadius: radii.lg, padding: 13, marginBottom: 10 }, previewHeader: { flexDirection: 'row', alignItems: 'center', gap: 9 }, cardIcon: { width: 35, height: 35, borderRadius: 12, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }, privateIcon: { backgroundColor: colors.cautionTint }, selectButton: { minWidth: 57, alignItems: 'center', borderRadius: radii.pill, paddingHorizontal: 8, paddingVertical: 6, backgroundColor: '#F1F1ED' }, selectButtonOn: { backgroundColor: colors.positiveTint }, selectButtonText: { color: colors.muted, fontSize: 8, fontWeight: '800', letterSpacing: .35 }, selectButtonTextOn: { color: colors.positive }, suggestionInput: { minHeight: 56, borderWidth: 1, borderColor: colors.line, borderRadius: radii.md, paddingHorizontal: 10, paddingVertical: 9, color: colors.ink, backgroundColor: '#FFFEFC', fontSize: 11, lineHeight: 16, marginTop: 11 }, warningCopy: { color: colors.caution, fontSize: 9, lineHeight: 14, marginTop: 8 }, inlineLink: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10 }, inlineLinkText: { color: colors.primaryDark, fontSize: 10, fontWeight: '800' }, busyCard: { opacity: .5, borderColor: '#BFC7FA' }, savingOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(240,241,246,0.68)', borderColor: '#BFC7FA', borderWidth: 2, borderRadius: radii.lg }, savingText: { color: colors.primaryDark, fontSize: 10, fontWeight: '800' }, manualButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 12, backgroundColor: colors.primaryTint, borderRadius: radii.md, marginBottom: 10 }, manualButtonText: { color: colors.primaryDark, fontSize: 11, fontWeight: '700' },
  diaryPreview: { padding: 11, borderRadius: radii.md, backgroundColor: '#FBFAF5', borderWidth: 1, borderColor: '#ECE8DD', marginTop: 11 }, diaryPreviewTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }, diarySubject: { color: colors.primaryDark, fontSize: 8, fontWeight: '800', letterSpacing: .45 }, draftTag: { color: colors.caution, fontSize: 8, fontWeight: '800', backgroundColor: colors.cautionTint, paddingHorizontal: 7, paddingVertical: 4, borderRadius: radii.pill }, diaryTopic: { color: colors.ink, fontSize: 14, fontWeight: '800', marginTop: 9 }, diaryDate: { color: colors.muted, fontSize: 9, marginTop: 2 }, diaryInput: { minHeight: 58, borderWidth: 1, borderColor: colors.line, borderRadius: radii.md, paddingHorizontal: 9, paddingVertical: 8, color: colors.ink, backgroundColor: colors.surface, fontSize: 10, lineHeight: 15, marginTop: 9 }, progressPreview: { padding: 10, borderRadius: radii.md, backgroundColor: '#F8F8F5', marginTop: 11 }, progressTrack: { height: 7, backgroundColor: '#E2E4E8', borderRadius: radii.pill, overflow: 'hidden' }, progressFill: { height: 7, width: '0%', backgroundColor: colors.positive, borderRadius: radii.pill }, progressCaption: { color: colors.muted, fontSize: 9, lineHeight: 14, marginTop: 6 },
  primaryButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 15, borderRadius: radii.md, backgroundColor: colors.primary, marginTop: 7 }, primaryButtonText: { color: colors.white, fontSize: 12, fontWeight: '800' }, buttonDisabled: { opacity: .45 }, privacyBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 11, backgroundColor: colors.positiveTint, borderRadius: radii.md, marginTop: 12 }, privacyText: { flex: 1, color: colors.positive, fontSize: 9, lineHeight: 14, fontWeight: '600' },
  selfCard: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, padding: 13, marginTop: 17, marginBottom: 23 }, selfIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }, selfIconDone: { backgroundColor: colors.positiveTint }, smallAction: { paddingHorizontal: 11, paddingVertical: 8, backgroundColor: colors.primaryTint, borderRadius: radii.md }, smallActionText: { color: colors.primaryDark, fontSize: 10, fontWeight: '800' }, smallActionDone: { backgroundColor: colors.positiveTint }, smallActionDoneText: { color: colors.positive },
  historyCard: { paddingHorizontal: 12, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radii.lg, marginBottom: 23 }, historyRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line }, historyIcon: { width: 30, height: 30, borderRadius: 11, backgroundColor: colors.positiveTint, alignItems: 'center', justifyContent: 'center' }, historyDate: { color: colors.primaryDark, fontSize: 8, fontWeight: '800', letterSpacing: .3, marginBottom: 3 }, sampleTag: { color: colors.muted, fontSize: 7, fontWeight: '800', letterSpacing: .4, backgroundColor: '#F1F1ED', borderRadius: radii.pill, paddingHorizontal: 6, paddingVertical: 4, overflow: 'hidden' },
  formCard: { padding: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radii.lg, marginBottom: 22 }, formInput: { minHeight: 42, borderWidth: 1, borderColor: colors.line, borderRadius: radii.md, paddingHorizontal: 10, color: colors.ink, fontSize: 11 }, reasonInput: { minHeight: 70, borderWidth: 1, borderColor: colors.line, borderRadius: radii.md, padding: 10, color: colors.ink, fontSize: 11, lineHeight: 16 }, outlineButton: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 11, borderWidth: 1, borderColor: '#CCD3F4', borderRadius: radii.md, backgroundColor: colors.primaryTint, marginTop: 12 }, outlineButtonText: { color: colors.primaryDark, fontSize: 10, fontWeight: '800' }, statusNote: { flexDirection: 'row', gap: 7, alignItems: 'center', padding: 9, borderRadius: radii.md, backgroundColor: colors.cautionTint, marginTop: 10 }, statusText: { flex: 1, color: colors.caution, fontSize: 9, lineHeight: 14, fontWeight: '600' }, smallDisclaimer: { color: colors.muted, fontSize: 9, lineHeight: 14, marginTop: 10 },
  announcementCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radii.lg, padding: 13, marginBottom: 9 }, announcementUnread: { backgroundColor: '#FBFBFF', borderColor: '#C5CDF7' }, announcementHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, readPill: { color: colors.muted, backgroundColor: '#F1F1ED', fontSize: 8, fontWeight: '800', borderRadius: radii.pill, paddingHorizontal: 7, paddingVertical: 4 }, newPill: { color: colors.primaryDark, backgroundColor: colors.primaryTint }, timeText: { color: colors.muted, fontSize: 9, marginTop: 8 }, replyInput: { minHeight: 38, borderWidth: 1, borderColor: colors.line, borderRadius: radii.md, paddingHorizontal: 10, color: colors.ink, fontSize: 10, marginTop: 10 }, replyButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 9 }, replyButtonText: { color: colors.primaryDark, fontSize: 10, fontWeight: '800' }, replySent: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, padding: 9, backgroundColor: colors.positiveTint, borderRadius: radii.md, marginTop: 9 }, replySentText: { flex: 1, color: colors.positive, fontSize: 10, lineHeight: 15 }, termLink: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: radii.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, marginTop: 10 },
  bottomNav: { flexDirection: 'row', minHeight: 60, paddingHorizontal: 7, paddingTop: 7, paddingBottom: 4, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.surface, justifyContent: 'space-around' }, navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 }, navLabel: { color: colors.muted, fontSize: 9, fontWeight: '600' }, navLabelActive: { color: colors.primaryDark, fontWeight: '800' },
});
