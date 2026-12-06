import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocalSearchParams } from 'expo-router';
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
import { StatusBar } from 'expo-status-bar';
import {
  ArrowRight,
  Award,
  Atom,
  BookOpenCheck,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  FileText,
  Info,
  MessageCircleHeart,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { colors, motion, typeScale } from '@/design/tokens';
import { useSession } from '@/providers/SessionProvider';
import { useParentHome } from '@/features/home/use-parent-home';
import type { ParentRemark, ParentSyllabusProgress } from '@/features/home/home-types';
import { fullDateLabel, shortDateLabel } from '@/features/home/home-date';
import { getSyllabusPercent, summarizeSyllabusProgress } from '@/features/home/syllabus-math';
import { createDemoRemarks, formatResultAge, type DemoAssessment } from './demo-data';
import { SyllabusDetailSheet } from '@/features/home/SyllabusDetailSheet';
import type { ReportAssessment } from './report-types';
import { useParentAssessments } from './use-parent-assessments';

type AssessmentKind = 'All' | 'Tests' | 'Exams';
type TermAssessmentGroup = { key: string; termNumber: number | null; title: string; assessments: ReportAssessment[] };

export function ParentReportsScreen() {
  const routeParams = useLocalSearchParams<{ open?: string }>();
  const reducedMotion = useReducedMotion();
  const { state: sessionState } = useSession();
  const { data, isLoading, isError, isRefetching, refetch } = useParentHome();
  const [assessmentKind, setAssessmentKind] = useState<AssessmentKind>('All');
  const [selectedTerm, setSelectedTerm] = useState<number | null>(null);
  const [termPickerOpen, setTermPickerOpen] = useState(false);
  const [expandedAssessment, setExpandedAssessment] = useState<string | null>(null);
  const [detailSheet, setDetailSheet] = useState<'assessments' | 'remarks' | 'past' | 'unit' | null>(null);
  const [syllabusOpen, setSyllabusOpen] = useState(false);
  const [selectedTermGroup, setSelectedTermGroup] = useState<TermAssessmentGroup | null>(null);
  const [selectedLearnerId, setSelectedLearnerId] = useState<string | null>(null);
  const [learnerPickerOpen, setLearnerPickerOpen] = useState(false);
  const sample = sessionState.status === 'demo';
  const entrance = (delay: number) => reducedMotion ? undefined : FadeInDown.duration(motion.standard).delay(delay);

  const learner = useMemo(() => {
    if (!data?.learners.length) return null;
    return data.learners.find((item) => item.id === selectedLearnerId) ?? data.learners[0];
  }, [data?.learners, selectedLearnerId]);
  const assessmentQuery = useParentAssessments(learner?.id ?? null, sample);
  const assessments = assessmentQuery.data ?? [];
  const refreshing = isRefetching || assessmentQuery.isRefetching;
  const learnerRemarks = data?.remarks.filter((remark) => remark.learnerId === learner?.id) ?? [];
  const reportRemarks = (sample ? createDemoRemarks(new Date(), learner?.id) : learnerRemarks)
    .slice()
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt) || right.id.localeCompare(left.id));
  useEffect(() => {
    if (routeParams.open === 'remarks' && reportRemarks.length > 0) setDetailSheet('remarks');
  }, [routeParams.open, reportRemarks.length]);
  const sessions = data?.sessions.filter((session) => session.learnerId === learner?.id) ?? [];
  const attendanceSessions = sessions.filter((session) => ['present', 'absent', 'late'].includes(session.status));
  const presentCount = attendanceSessions.filter((session) => session.status === 'present' || session.status === 'late').length;
  const attendancePercent = attendanceSessions.length ? Math.round((presentCount / attendanceSessions.length) * 100) : null;
  const average = assessments[0] ? Math.round(assessments[0].overallAveragePercent) : null;
  const filteredAssessments = assessments
    .filter((item) => selectedTerm === null || item.termNumber === selectedTerm)
    .filter((item) => assessmentKind === 'All' || item.kind === assessmentKind.slice(0, -1).toLowerCase())
    .slice()
    .sort((left, right) => right.date.localeCompare(left.date) || right.id.localeCompare(left.id));
  const openTermDetails = (group: TermAssessmentGroup) => {
    setSelectedTermGroup(groupAssessmentsByTerm(filteredAssessments).find((item) => item.key === group.key) ?? group);
    setDetailSheet('unit');
  };
  const visibleAssessments = filteredAssessments.slice(0, 3);
  const remarkCounts = {
    positive: reportRemarks.filter((remark) => remark.tone === 'positive').length,
    constructive: reportRemarks.filter((remark) => remark.tone === 'constructive').length,
    neutral: reportRemarks.filter((remark) => remark.tone === 'neutral').length,
  };
  const pastComparisons = getPastResultComparisons(assessments);
  const firstName = learner?.preferredName || learner?.fullName.split(' ')[0] || 'Your child';
  const syllabus = data?.syllabus.filter((subject) => subject.id.startsWith(`${learner?.id}:`)) ?? [];
  const syllabusTotals = summarizeSyllabusProgress(syllabus);
  const syllabusPercent = syllabusTotals.percent;

  if (isLoading && !data) return <ReportLoading />;
  if (isError && !data) return <ReportError onRetry={() => void refetch()} />;
  if (!data || !learner) return <ReportError onRetry={() => void refetch()} title="No learner linked yet" copy="Once your centre links a learner to your account, their progress will appear here." />;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { void refetch(); void assessmentQuery.refetch(); }} tintColor={colors.primary} colors={[colors.primary]} />}
      >
        {sample ? (
          <Animated.View entering={entrance(0)} style={styles.sampleBanner}>
            <View style={styles.sampleMark}><Info size={15} color={colors.primaryDark} /></View>
            <Text style={styles.sampleCopy}>Sample progress · preview records only</Text>
          </Animated.View>
        ) : null}

        <Animated.View entering={entrance(35)} style={styles.topline}>
          <View style={styles.brandMark}><View /><View /><View /><View /></View>
          <Text style={styles.brand}>sandyboard</Text>
          <View style={styles.portalPill}><View style={styles.portalDot} /><Text style={styles.portalText}>LEARNING REPORT</Text></View>
        </Animated.View>

        <Animated.View entering={entrance(80)} style={styles.intro}>
          <Text style={styles.title} accessibilityRole="header">Progress, at a glance.</Text>
          <Text style={styles.eyebrow}>YOUR CHILD’S LEARNING</Text>
          <Text style={styles.subtitle}>{firstName}’s learning, with the context behind every number.</Text>
        </Animated.View>

        <Animated.View entering={entrance(130)} style={styles.learnerLine}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{initials(learner.fullName)}</Text></View>
          <View style={styles.learnerText}><Text style={styles.learnerName}>{learner.fullName}</Text><Text style={styles.learnerMeta}>{learner.gradeLabel ?? 'Learner'} · {learner.batchName ?? 'Current batch'}</Text></View>
          {data.learners.length > 1 ? <Pressable onPress={() => setLearnerPickerOpen(true)} accessibilityRole="button" accessibilityLabel={`Change child for reports. Currently showing ${learner.fullName}`} style={styles.periodPill}><Text style={styles.periodText}>Change child</Text><ChevronDown size={14} color={colors.primaryDark} /></Pressable> : null}
        </Animated.View>

        {isError && data ? <InlineNotice title="Showing saved progress" copy="We couldn’t refresh the latest records. Pull down to try again." onRetry={() => void refetch()} /> : null}
        {refreshing ? <View style={styles.refreshNote}><RefreshCw size={13} color={colors.primaryDark} /><Text style={styles.refreshText}>Checking for new updates…</Text></View> : null}

        <Animated.View entering={entrance(175)}>
          {assessments.length ? (
            <View style={styles.performanceCard}>
              <View style={styles.performanceTop}>
                <View style={styles.performanceCopy}>
                  <Text style={styles.cardKicker}>OVERALL ASSESSMENT AVERAGE</Text>
                  <Text style={styles.scoreLine}><Text style={styles.scoreNumber}>{average ?? '—'}</Text><Text style={styles.scoreUnit}> / 100</Text></Text>
                  <Text style={styles.averageContext}>Across {assessments.length} published {assessments.length === 1 ? 'result' : 'results'}</Text>
                </View>
                <View style={styles.medal}><Award size={23} color="#E7C880" strokeWidth={1.8} /></View>
              </View>
              <MomentumPanel assessments={assessments} />
              <Text style={styles.cardFootnote}>{sample ? 'Preview data · averages use this learner’s published results.' : 'Scores are normalized to 100 before averaging, so different test totals can be compared.'}</Text>
            </View>
          ) : <RecentAttendanceCard percent={data.unavailable.sessions ? null : attendancePercent} presentCount={presentCount} total={attendanceSessions.length} unavailable={data.unavailable.sessions} />}
        </Animated.View>

        <Animated.View entering={entrance(220)} style={styles.statsRow}>
          <SummaryStat icon={<BookOpenCheck size={16} color={colors.positive} />} label="SYLLABUS COVERED" value={syllabusPercent === null ? '—' : `${syllabusPercent}%`} detail={syllabusPercent === null ? 'No units shared yet' : `${syllabusTotals.completedUnits} of ${syllabusTotals.totalUnits} units`} tint={colors.positiveTint} />
          <SummaryStat icon={<FileText size={16} color={colors.primaryDark} />} label="CLASS NOTES" value={`${sessions.filter((session) => session.taughtSummary).length}`} detail="shared in recent classes" tint={colors.primaryTint} />
        </Animated.View>

        <Animated.View entering={entrance(270)} style={styles.sectionHeading}>
          <View style={styles.sectionIcon}><TrendingUp size={16} color={colors.primaryDark} /></View>
          <View style={styles.sectionHeadingCopy}><Text style={styles.sectionTitle}>Syllabus progress</Text><Text style={styles.sectionSubtitle}>Units completed in each subject</Text></View>
          <Text style={styles.smallCount}>{syllabus.length} subjects</Text>
        </Animated.View>

        {data.unavailable.syllabus ? (
          <InlineNotice title="Subject progress didn’t load" copy="Your other report sections are still available." onRetry={() => void refetch()} />
        ) : syllabus.length ? (
          <Animated.View entering={entrance(300)} style={styles.subjectCard}>
            {syllabus.map((subject, index) => <SubjectProgress key={subject.id} subject={subject} last={index === syllabus.length - 1} />)}
            <Text style={styles.sourceNote}>Coverage is based on units marked complete by the centre.</Text>
            <Pressable onPress={() => setSyllabusOpen(true)} style={styles.viewResults} accessibilityRole="button" accessibilityLabel="View detailed syllabus progress"><Text style={styles.viewResultsText}>View detailed progress</Text><ChevronRight size={16} color={colors.primaryDark} /></Pressable>
          </Animated.View>
        ) : (
          <EmptyCard icon={<BookOpenCheck size={18} color={colors.primaryDark} />} title="No syllabus has been shared" copy="When teachers add units to the class plan, you’ll see what’s covered here." />
        )}

        <Animated.View entering={entrance(350)} style={styles.sectionHeading}>
          <View style={[styles.sectionIcon, { backgroundColor: colors.cautionTint }]}><FileText size={16} color={colors.caution} /></View>
          <View style={styles.sectionHeadingCopy}><Text style={styles.sectionTitle}>Tests & exams</Text><Text style={styles.sectionSubtitle}>Scores with the assessment context</Text></View>
          <Text style={styles.smallCount}>{assessments.length ? `${assessments.length} results` : 'Centre shared'}</Text>
        </Animated.View>

        {assessmentQuery.isError ? <InlineNotice title="Assessment results didn’t load" copy="Your attendance and other report sections are still available." onRetry={() => void assessmentQuery.refetch()} /> : null}
        {assessments.length ? (
          <>
            <View style={styles.filterRow}>
              {(['All', 'Tests', 'Exams'] as AssessmentKind[]).map((kind) => <Pressable key={kind} onPress={() => { setAssessmentKind(kind); setExpandedAssessment(null); }} accessibilityRole="button" accessibilityState={{ selected: assessmentKind === kind }} style={[styles.filter, assessmentKind === kind && styles.filterActive]}><Text style={[styles.filterLabel, assessmentKind === kind && styles.filterLabelActive]}>{kind}</Text></Pressable>)}
            </View>
            <TermPicker selectedTerm={selectedTerm} open={termPickerOpen} onToggle={() => setTermPickerOpen((value) => !value)} onSelect={(term) => { setSelectedTerm(term); setTermPickerOpen(false); setExpandedAssessment(null); }} />
            <View style={styles.resultsCard}>
              <AssessmentGroups
                assessments={visibleAssessments}
                learnerName={firstName}
                expandedAssessment={expandedAssessment}
                onToggle={(id) => setExpandedAssessment(expandedAssessment === id ? null : id)}
                onOpenUnit={openTermDetails}
              />
              {!filteredAssessments.length ? <Text style={styles.noFilterResults}>No {assessmentKind === 'All' ? 'results' : assessmentKind.toLowerCase()} for {selectedTerm ? `Term ${selectedTerm}` : 'these terms'} yet.</Text> : null}
              {filteredAssessments.length > 3 ? <Pressable onPress={() => setDetailSheet('assessments')} style={styles.viewResults} accessibilityRole="button"><Text style={styles.viewResultsText}>View all results</Text><ChevronRight size={16} color={colors.primaryDark} /></Pressable> : null}
              {pastComparisons.length ? <>
                <View style={reportExtraStyles.pastResultsDivider} />
                <Pressable onPress={() => setDetailSheet('past')} style={reportExtraStyles.pastResultsToggle} accessibilityRole="button" accessibilityLabel="View past results">
                  <View style={reportExtraStyles.pastToggleIcon}><TrendingUp size={15} color={colors.primaryDark} /></View>
                  <View style={reportExtraStyles.pastToggleCopy}><Text style={reportExtraStyles.pastToggleTitle}>Compare past results</Text><Text style={reportExtraStyles.pastToggleHint}>See how repeat subjects have changed</Text></View>
                  <Text style={reportExtraStyles.pastToggleAction}>View</Text>
                  <ChevronRight size={15} color={colors.primaryDark} />
                </Pressable>
              </> : null}
            </View>
          </>
        ) : assessmentQuery.isLoading ? (
          <View style={reportExtraStyles.assessmentLoading}><ActivityIndicator size="small" color={colors.primary} /><Text style={styles.noFilterResults}>Loading published results…</Text></View>
        ) : (
          <EmptyCard icon={<CircleHelp size={18} color={colors.primaryDark} />} title="No scores have been shared yet" copy="When your centre publishes a test or exam result, it will appear here with its date and maximum score." />
        )}

        <Animated.View entering={entrance(420)} style={styles.sectionHeading}>
          <View style={[styles.sectionIcon, { backgroundColor: '#F4EEE6' }]}><FileText size={16} color="#92724A" /></View>
          <View style={styles.sectionHeadingCopy}><Text style={styles.sectionTitle}>Teacher remarks</Text><Text style={styles.sectionSubtitle}>Recent moments and next steps</Text></View>
        </Animated.View>

        {!data.unavailable.remarks && reportRemarks.length ? <View style={reportExtraStyles.remarkSummary}>
          <RemarkCount label="Bright moments" count={remarkCounts.positive} tint="#E6F6EF" color={colors.positive} />
          <RemarkCount label="Next steps" count={remarkCounts.constructive} tint="#FFF3D9" color={colors.caution} />
          <RemarkCount label="Teacher notes" count={remarkCounts.neutral} tint="#E8EEFF" color={colors.primaryDark} />
        </View> : null}

        {data.unavailable.remarks ? (
          <InlineNotice title="Teacher notes didn’t load" copy="Try refreshing to load the latest notes." onRetry={() => void refetch()} />
        ) : reportRemarks.length ? (
          <>
            <View style={styles.notesList}>{reportRemarks.slice(0, 2).map((remark) => <RemarkRow key={remark.id} remark={remark} />)}</View>
            {reportRemarks.length > 2 ? <Pressable onPress={() => setDetailSheet('remarks')} style={styles.viewResults} accessibilityRole="button" accessibilityLabel="View all teacher remarks"><Text style={styles.viewResultsText}>View all remarks · {reportRemarks.length}</Text><ChevronRight size={16} color={colors.primaryDark} /></Pressable> : null}
          </>
        ) : (
          <EmptyCard icon={<FileText size={18} color={colors.primaryDark} />} title="No teacher notes yet" copy="When your child’s teacher shares an observation, it will show up here." />
        )}
        <Text style={styles.footerNote}>Progress reflects records shared by {learner.gradeLabel ? 'your centre' : 'the centre'}. Each section shows its data source.</Text>
      </ScrollView>
      <Modal visible={detailSheet !== null} transparent animationType="slide" onRequestClose={() => setDetailSheet(null)} statusBarTranslucent>
        <View style={reportExtraStyles.detailBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDetailSheet(null)} accessibilityRole="button" accessibilityLabel="Close report details" />
          <View style={reportExtraStyles.detailSheet} accessibilityRole="dialog" accessibilityLabel={detailSheet === 'assessments' ? 'Assessment results' : detailSheet === 'remarks' ? 'Teacher remarks' : detailSheet === 'past' ? 'Past results' : `${selectedTermGroup?.title ?? 'Term'} results`}>
            <View style={reportExtraStyles.sheetGrabber} />
            <View style={reportExtraStyles.sheetHeader}>
              <View style={reportExtraStyles.sheetIcon}>{detailSheet === 'remarks' ? <MessageCircleHeart size={19} color={colors.primaryDark} /> : <ClipboardList size={19} color={colors.primaryDark} />}</View>
              <View style={reportExtraStyles.sheetHeaderCopy}>
                <Text style={reportExtraStyles.sheetTitle} accessibilityRole="header">{detailSheet === 'assessments' ? 'Assessment results' : detailSheet === 'remarks' ? 'Teacher remarks' : detailSheet === 'past' ? 'Past results' : selectedTermGroup?.title ?? 'Term results'}</Text>
                <Text style={reportExtraStyles.sheetEyebrow}>{detailSheet === 'remarks' ? 'TEACHER OBSERVATIONS' : 'TESTS & EXAMS'}</Text>
              </View>
              <Pressable onPress={() => setDetailSheet(null)} style={reportExtraStyles.sheetClose} accessibilityRole="button" accessibilityLabel="Close details"><X size={19} color={colors.ink} /></Pressable>
            </View>
            <Text style={reportExtraStyles.sheetSubtitle}>{detailSheet === 'assessments' ? `${filteredAssessments.length} ${filteredAssessments.length === 1 ? 'result' : 'results'} · newest first` : detailSheet === 'remarks' ? `${reportRemarks.length} ${reportRemarks.length === 1 ? 'remark' : 'remarks'} · newest first` : detailSheet === 'past' ? 'How repeat assessments changed over time' : selectedTermGroup ? `${selectedTermGroup.assessments.length} results` : 'Term results'}</Text>
            {detailSheet === 'assessments' ? <View style={styles.filterRow}>
              {(['All', 'Tests', 'Exams'] as AssessmentKind[]).map((kind) => <Pressable key={kind} onPress={() => { setAssessmentKind(kind); setExpandedAssessment(null); }} accessibilityRole="button" accessibilityState={{ selected: assessmentKind === kind }} style={[styles.filter, assessmentKind === kind && styles.filterActive]}><Text style={[styles.filterLabel, assessmentKind === kind && styles.filterLabelActive]}>{kind}</Text></Pressable>)}
            </View> : null}
            {detailSheet === 'assessments' ? <TermPicker selectedTerm={selectedTerm} open={termPickerOpen} onToggle={() => setTermPickerOpen((value) => !value)} onSelect={(term) => { setSelectedTerm(term); setTermPickerOpen(false); setExpandedAssessment(null); }} /> : null}
            <ScrollView style={reportExtraStyles.sheetScroll} contentContainerStyle={reportExtraStyles.sheetList} showsVerticalScrollIndicator={false}>
              {detailSheet === 'assessments' ? (
                <View style={styles.resultsCard}>
                  <AssessmentGroups
                    assessments={filteredAssessments}
                    learnerName={firstName}
                    expandedAssessment={expandedAssessment}
                    onToggle={(id) => setExpandedAssessment(expandedAssessment === id ? null : id)}
                    onOpenUnit={openTermDetails}
                  />
                  {!filteredAssessments.length ? <Text style={styles.noFilterResults}>No {assessmentKind === 'All' ? 'results' : assessmentKind.toLowerCase()} for {selectedTerm ? `Term ${selectedTerm}` : 'these terms'} yet.</Text> : null}
                </View>
              ) : detailSheet === 'remarks' ? <View style={styles.notesList}>{reportRemarks.map((remark) => <RemarkRow key={remark.id} remark={remark} />)}</View>
              : detailSheet === 'past' ? <View style={reportExtraStyles.pastResultsCard}>{pastComparisons.map((comparison, index) => <PastComparisonRow key={comparison.subject} comparison={comparison} learnerName={firstName} last={index === pastComparisons.length - 1} />)}<Text style={styles.sourceNote}>{sample ? 'Change is calculated from each subject’s latest two results in the sample roster.' : 'Change and class averages are calculated from published assessment records.'}</Text></View>
              : selectedTermGroup ? <View style={styles.resultsCard}>{selectedTermGroup.assessments.map((assessment, index) => <AssessmentRow key={assessment.id} assessment={assessment} learnerName={firstName} expanded={expandedAssessment === assessment.id} onPress={() => setExpandedAssessment(expandedAssessment === assessment.id ? null : assessment.id)} last={index === selectedTermGroup.assessments.length - 1} />)}</View> : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <SyllabusDetailSheet visible={syllabusOpen} onClose={() => setSyllabusOpen(false)} learner={learner} subjects={syllabus} />
      <Modal visible={learnerPickerOpen} transparent animationType="fade" onRequestClose={() => setLearnerPickerOpen(false)}>
        <View style={styles.modalRoot}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setLearnerPickerOpen(false)} accessibilityRole="button" accessibilityLabel="Close learner picker" />
          <View style={styles.pickerSheet}>
            <View style={styles.pickerHandle} />
            <Text style={styles.pickerTitle}>Choose a child</Text>
            <Text style={styles.pickerCopy}>Your family account has {data.learners.length} linked children. Choose whose learning you want to see.</Text>
            {data.learners.map((item) => {
              const selected = item.id === learner.id;
              return <Pressable key={item.id} onPress={() => { setSelectedLearnerId(item.id); setLearnerPickerOpen(false); }} style={styles.pickerRow} accessibilityRole="button" accessibilityState={{ selected }}>
                <View style={styles.pickerAvatar}><Text style={styles.avatarText}>{initials(item.fullName)}</Text></View>
                <View style={styles.pickerLearner}><Text style={styles.learnerName}>{item.fullName}</Text><Text style={styles.learnerMeta}>{item.gradeLabel ?? 'Learner'} · {item.batchName ?? 'Current batch'}</Text></View>
                {selected ? <Check size={18} color={colors.primaryDark} /> : null}
              </Pressable>;
            })}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function MomentumPanel({ assessments }: { assessments: ReportAssessment[] }) {
  const momentum = getAssessmentMomentum(assessments);
  if (!momentum) {
    return <View style={styles.momentumPanel}><View style={styles.momentumIcon}><TrendingUp size={16} color="#DBE7FF" /></View><View style={styles.momentumCopy}><Text style={styles.momentumTitle}>A trend will appear here</Text><Text style={styles.momentumSubtitle}>Four published results help show how learning is moving over time.</Text></View></View>;
  }

  const positive = momentum.change >= 0;
  const Icon = positive ? TrendingUp : TrendingDown;
  return (
    <View style={styles.momentumPanel} accessibilityLabel={`Recent scores changed by ${Math.abs(momentum.change)} percentage points`}>
      <View style={styles.momentumTop}>
        <View style={styles.momentumCopy}><Text style={styles.momentumTitle}>{positive ? 'A stronger recent stretch' : 'A useful moment to check in'}</Text><Text style={styles.momentumSubtitle}>Recent results compared with the earlier set</Text></View>
        <View style={[styles.momentumChange, !positive && styles.momentumChangeDown]}><Icon size={15} color={positive ? '#C9F1DC' : '#FFDAD4'} /><Text style={styles.momentumChangeText}>{positive ? '+' : '−'}{Math.abs(momentum.change)} pts</Text></View>
      </View>
      <View style={styles.momentumCompare}>
        <View style={styles.momentumPeriod}><Text style={styles.momentumPeriodLabel}>EARLIER</Text><Text style={styles.momentumValue}>{momentum.earlier}%</Text><View style={styles.momentumTrack}><View style={[styles.momentumFill, styles.momentumFillEarlier, { width: `${momentum.earlier}%` }]} /></View><Text style={styles.momentumCount}>{momentum.earlierCount} {momentum.earlierCount === 1 ? 'result' : 'results'}</Text></View>
        <View style={styles.momentumConnector}><ArrowRight size={16} color="#B9C8E9" /></View>
        <View style={styles.momentumPeriod}><Text style={styles.momentumPeriodLabel}>MORE RECENT</Text><Text style={styles.momentumValue}>{momentum.recent}%</Text><View style={styles.momentumTrack}><View style={[styles.momentumFill, { width: `${momentum.recent}%` }]} /></View><Text style={styles.momentumCount}>{momentum.recentCount} {momentum.recentCount === 1 ? 'result' : 'results'}</Text></View>
      </View>
    </View>
  );
}

function RemarkCount({ label, count, tint, color }: { label: string; count: number; tint: string; color: string }) {
  return <View style={[reportExtraStyles.remarkCount, { backgroundColor: tint }]}><Text style={[reportExtraStyles.remarkCountNumber, { color }]}>{count}</Text><Text style={reportExtraStyles.remarkCountLabel}>{label}</Text></View>;
}

function SummaryStat({ icon, label, value, detail, tint }: { icon: ReactNode; label: string; value: string; detail: string; tint: string }) {
  return <View style={styles.statCard}><View style={[styles.statIcon, { backgroundColor: tint }]}>{icon}</View><Text style={styles.statLabel}>{label}</Text><Text style={styles.statValue}>{value}</Text><Text style={styles.statDetail}>{detail}</Text></View>;
}

function RecentAttendanceCard({ percent, presentCount, total, unavailable }: { percent: number | null; presentCount: number; total: number; unavailable: boolean }) {
  return <View style={styles.attendanceCard}>
    <View style={styles.attendanceCopy}>
      <Text style={styles.cardKicker}>RECENT ATTENDANCE</Text>
      <Text style={styles.scoreLine}><Text style={styles.scoreNumber}>{percent === null ? '—' : percent}</Text>{percent === null ? null : <Text style={styles.scoreUnit}>%</Text>}</Text>
      <Text style={styles.attendanceDetail}>{unavailable ? 'Attendance could not be loaded. Pull down to retry.' : total ? `${presentCount} present or late across ${total} recorded classes.` : 'No attendance has been recorded in recent classes yet.'}</Text>
    </View>
    <View style={styles.attendanceIcon}><CalendarDays size={22} color="#E2E9FB" strokeWidth={1.8} /></View>
    <Text style={styles.attendanceSource}>Based on recent marked class days · not a term total</Text>
  </View>;
}

function SubjectProgress({ subject, last }: { subject: ParentSyllabusProgress; last: boolean }) {
  const pct = getSyllabusPercent(subject.completedUnits, subject.totalUnits);
  const tint = subject.subjectName.toLowerCase().includes('math') ? '#E8EDFF' : subject.subjectName.toLowerCase().includes('science') ? '#E8F3EC' : '#F6EFE2';
  const mark = subject.subjectName.toLowerCase().includes('math') ? <Text style={styles.mathGlyph}>∑</Text> : subject.subjectName.toLowerCase().includes('science') ? <Atom size={17} color={colors.positive} /> : <BookOpenCheck size={16} color={colors.caution} />;
  return (
    <View style={[styles.subjectRow, last && styles.subjectRowLast]}>
      <View style={[styles.subjectMark, { backgroundColor: tint }]}>{mark}</View>
      <View style={styles.subjectContent}>
        <View style={styles.subjectTitleLine}><Text style={styles.subjectName}>{subject.subjectName}</Text><Text style={styles.subjectPct}>{pct === null ? '—' : `${pct}%`}</Text></View>
        <View style={styles.progressTrack} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: pct ?? 0 }} accessibilityLabel={`${subject.subjectName} syllabus progress`}><View style={[styles.progressFill, { width: `${pct ?? 0}%` }]} /></View>
        <View style={styles.subjectMeta}><Text style={styles.unitCount}>{subject.completedUnits} of {subject.totalUnits} units</Text>{subject.currentUnit ? <Text style={styles.currentUnit} numberOfLines={1}>Now: {subject.currentUnit}</Text> : null}</View>
      </View>
    </View>
  );
}

function AssessmentRow({ assessment, learnerName, expanded, onPress, last }: { assessment: ReportAssessment; learnerName: string; expanded: boolean; onPress: () => void; last: boolean }) {
  const score = assessment.scorePercent;
  const classScore = assessment.classAveragePercent;
  const delta = Math.round(score - classScore);
  return (
    <View style={[styles.assessmentWrap, last && styles.assessmentLast]}>
      <Pressable onPress={onPress} style={styles.assessmentRow} accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={`${assessment.subject}, ${assessment.title}, scored ${assessment.score} out of ${assessment.maximumScore}`}>
        <View style={[styles.assessmentDate, reportExtraStyles.assessmentDateWrap]}><Text style={reportExtraStyles.assessmentAge}>{formatResultAge(assessment.date).toUpperCase()}</Text><Text style={reportExtraStyles.assessmentDateText}>{shortDateLabel(assessment.date)}</Text></View>
        <View style={styles.assessmentInfo}><Text style={styles.assessmentTitle}>{assessment.title}</Text><Text style={styles.assessmentKind}>{assessment.kind === 'exam' ? 'Exam' : 'Test'} · {assessment.subject}</Text></View>
        <View style={styles.assessmentScore}><Text style={styles.assessmentMark}>{assessment.score}<Text style={styles.assessmentOutOf}>/{assessment.maximumScore}</Text></Text><View style={[styles.deltaPill, delta >= 0 ? styles.deltaUp : styles.deltaDown]}><Text style={[styles.deltaText, delta >= 0 ? styles.deltaTextUp : styles.deltaTextDown]}>{delta >= 0 ? '+' : ''}{delta} pts</Text></View></View>
        <ChevronDown size={15} color={colors.muted} style={expanded ? { transform: [{ rotate: '180deg' }] } : undefined} />
      </Pressable>
      {expanded ? <View style={styles.assessmentDetail}><Text style={styles.detailDate}>Shared {fullDateLabel(assessment.date)} · {formatResultAge(assessment.date).toLowerCase()}</Text><Text style={styles.detailContext}>{learnerName}’s score {score}% · batch average {classScore}%</Text><View style={styles.detailTrack}><View style={[styles.detailChildFill, { width: `${score}%` }]} /><View style={[styles.detailBatchMarker, { left: `${classScore}%` }]} /></View><Text style={styles.detailCaveat}>Compared with the average for this assessment only.</Text></View> : null}
    </View>
  );
}

function AssessmentGroups({ assessments, learnerName, expandedAssessment, onToggle, onOpenUnit }: { assessments: ReportAssessment[]; learnerName: string; expandedAssessment: string | null; onToggle: (id: string) => void; onOpenUnit: (group: TermAssessmentGroup) => void }) {
  const groups = groupAssessmentsByTerm(assessments);
  return <>{groups.map((group, groupIndex) => <View key={group.key} style={[styles.unitGroup, groupIndex === groups.length - 1 && styles.unitGroupLast]}>
    <Pressable onPress={() => onOpenUnit(group)} accessibilityRole="button" accessibilityLabel={`View ${group.title} results`} style={styles.unitGroupHeading}>
      <View style={styles.unitGroupLabel}><Text style={styles.unitGroupSubject}>ASSESSMENT PERIOD</Text><Text style={styles.unitGroupCode}>{group.assessments.length} {group.assessments.length === 1 ? 'result' : 'results'}</Text></View>
      <Text style={styles.unitGroupTitle}>{group.title}</Text>
      {group.termNumber === null ? <Text style={styles.unitGroupNote}>The centre hasn’t assigned this result to a term yet.</Text> : null}
    </Pressable>
    {group.assessments.map((assessment, index) => <AssessmentRow key={assessment.id} assessment={assessment} learnerName={learnerName} expanded={expandedAssessment === assessment.id} onPress={() => onToggle(assessment.id)} last={index === group.assessments.length - 1} />)}
  </View>)}</>;
}

function RemarkRow({ remark }: { remark: ParentRemark }) {
  const positive = remark.tone === 'positive';
  const tag = positive ? 'A bright moment' : remark.tone === 'constructive' ? 'A next step' : 'Teacher note';
  return <View style={styles.noteRow}><View style={[styles.noteDot, { backgroundColor: positive ? colors.positive : colors.caution }]} /><View style={styles.noteBody}><View style={styles.noteHead}><Text style={[styles.noteTag, { color: positive ? colors.positive : colors.caution }]}>{tag}</Text><Text style={styles.noteDate}>{shortDateLabel(remark.createdAt.slice(0, 10), { day: 'numeric', month: 'short' })}</Text></View><Text style={styles.noteMessage}>{remark.message}</Text></View></View>;
}

type PastComparison = {
  subject: string;
  latest: ReportAssessment;
  previousDate: string;
  previousScore: number;
  previousMaximumScore: number;
  previousPercent: number;
  previousClassAverage: number;
  latestPercent: number;
  latestClassAverage: number;
  change: number;
};

function PastComparisonRow({ comparison, learnerName, last }: { comparison: PastComparison; learnerName: string; last: boolean }) {
  const { latest, previousDate, previousScore, previousMaximumScore, previousPercent, previousClassAverage, latestPercent, latestClassAverage, change } = comparison;
  const changeLabel = `${change > 0 ? '+' : ''}${change} percentage ${Math.abs(change) === 1 ? 'point' : 'points'} ${change > 0 ? 'up' : change < 0 ? 'down' : 'unchanged'}`;
  return <View style={[reportExtraStyles.comparisonRow, last && reportExtraStyles.comparisonLast]}>
    <View style={reportExtraStyles.comparisonHeading}><Text style={reportExtraStyles.comparisonSubject}>{comparison.subject}</Text><Text style={[reportExtraStyles.comparisonChange, change >= 0 ? styles.deltaTextUp : styles.deltaTextDown]}>{changeLabel}</Text></View>
    <View style={reportExtraStyles.comparisonScoreRow}><Text style={reportExtraStyles.comparisonLabel}>Previous · {formatResultAge(previousDate).toLowerCase()}</Text><Text style={reportExtraStyles.comparisonValue}>{previousScore}/{previousMaximumScore} · {previousPercent}%</Text></View>
    <View style={reportExtraStyles.comparisonTrack}><View style={[reportExtraStyles.comparisonFill, reportExtraStyles.comparisonPrevious, { width: `${previousPercent}%` }]} /></View>
    <View style={reportExtraStyles.comparisonScoreRow}><Text style={reportExtraStyles.comparisonLabel}>Latest · {formatResultAge(latest.date).toLowerCase()}</Text><Text style={reportExtraStyles.comparisonValue}>{latest.score}/{latest.maximumScore} · {latestPercent}%</Text></View>
    <View style={reportExtraStyles.comparisonTrack}><View style={[reportExtraStyles.comparisonFill, { width: `${latestPercent}%` }]} /></View>
    <Text style={reportExtraStyles.comparisonContext}>{learnerName} · Batch average {previousClassAverage}% → {latestClassAverage}%</Text>
  </View>;
}

function EmptyCard({ icon, title, copy }: { icon: ReactNode; title: string; copy: string }) {
  return <View style={styles.emptyCard}><View style={styles.emptyIcon}>{icon}</View><View style={styles.emptyCopy}><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyDescription}>{copy}</Text></View></View>;
}

function InlineNotice({ title, copy, onRetry }: { title: string; copy: string; onRetry: () => void }) {
  return <View style={styles.inlineNotice}><View style={styles.noticeText}><Text style={styles.noticeTitle}>{title}</Text><Text style={styles.noticeCopy}>{copy}</Text></View><Pressable onPress={onRetry} accessibilityRole="button" accessibilityLabel="Retry loading reports"><RefreshCw size={17} color={colors.primaryDark} /></Pressable></View>;
}

function ReportLoading() {
  return <SafeAreaView style={styles.loadingPage}><ActivityIndicator color={colors.primary} /><Text style={styles.loadingText}>Gathering the latest progress…</Text></SafeAreaView>;
}

function ReportError({ onRetry, title = 'Reports couldn’t load', copy = 'Check your connection and try again. Your learner’s information stays private.' }: { onRetry: () => void; title?: string; copy?: string }) {
  return <SafeAreaView style={styles.loadingPage}><View style={styles.errorIcon}><Info size={20} color={colors.primaryDark} /></View><Text style={styles.errorTitle}>{title}</Text><Text style={styles.errorCopy}>{copy}</Text><Pressable onPress={onRetry} style={styles.retryButton} accessibilityRole="button"><Text style={styles.retryText}>Try again</Text><ArrowRight size={15} color="#fff" /></Pressable></SafeAreaView>;
}

function initials(name: string): string { return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase(); }

function groupAssessmentsByTerm(assessments: ReportAssessment[]) {
  const groups = new Map<string, TermAssessmentGroup>();
  for (const assessment of assessments) {
    const key = `term-${assessment.termNumber ?? 'unassigned'}`;
    const group = groups.get(key) ?? { key, termNumber: assessment.termNumber, title: assessment.termNumber === null ? 'Term not assigned' : `Term ${assessment.termNumber}`, assessments: [] };
    group.assessments.push(assessment);
    groups.set(key, group);
  }
  return [...groups.values()].sort((left, right) => {
    if (left.termNumber === null) return 1;
    if (right.termNumber === null) return -1;
    return left.termNumber - right.termNumber;
  });
}

function TermPicker({ selectedTerm, open, onToggle, onSelect }: { selectedTerm: number | null; open: boolean; onToggle: () => void; onSelect: (term: number | null) => void }) {
  const choices: Array<{ label: string; value: number | null }> = [
    { label: 'All terms', value: null },
    { label: 'Term 1', value: 1 },
    { label: 'Term 2', value: 2 },
    { label: 'Term 3', value: 3 },
    { label: 'Term 4', value: 4 },
  ];
  const label = selectedTerm === null ? 'All terms' : `Term ${selectedTerm}`;
  return <View style={styles.termPickerWrap}>
    <Pressable onPress={onToggle} style={styles.termPickerButton} accessibilityRole="button" accessibilityLabel={`Assessment term: ${label}. ${open ? 'Close' : 'Choose'} term`} accessibilityState={{ expanded: open }}>
      <View><Text style={styles.termPickerEyebrow}>SHOW RESULTS FOR</Text><Text style={styles.termPickerLabel}>{label}</Text></View>
      <ChevronDown size={17} color={colors.primaryDark} style={open ? { transform: [{ rotate: '180deg' }] } : undefined} />
    </Pressable>
    {open ? <View style={styles.termPickerOptions}>{choices.map((choice) => {
      const selected = choice.value === selectedTerm;
      return <Pressable key={choice.label} onPress={() => onSelect(choice.value)} style={[styles.termPickerOption, selected && styles.termPickerOptionActive]} accessibilityRole="button" accessibilityState={{ selected }}>
        <Text style={[styles.termPickerOptionLabel, selected && styles.termPickerOptionLabelActive]}>{choice.label}</Text>
        {selected ? <Check size={15} color={colors.primaryDark} /> : null}
      </Pressable>;
    })}</View> : null}
  </View>;
}

function getAssessmentMomentum(assessments: ReportAssessment[]) {
  const ordered = [...assessments].sort((left, right) => left.date.localeCompare(right.date) || left.id.localeCompare(right.id));
  if (ordered.length < 4) return null;
  const splitAt = Math.floor(ordered.length / 2);
  const earlier = ordered.slice(0, splitAt);
  const recent = ordered.slice(splitAt);
  const mean = (values: ReportAssessment[]) => Math.round(values.reduce((total, item) => total + item.scorePercent, 0) / values.length);
  const earlierAverage = mean(earlier);
  const recentAverage = mean(recent);
  return { earlier: earlierAverage, recent: recentAverage, change: recentAverage - earlierAverage, earlierCount: earlier.length, recentCount: recent.length };
}

function getPastResultComparisons(assessments: DemoAssessment[]): PastComparison[] {
  const seen = new Set<string>();
  return assessments.flatMap((latest) => {
    if (seen.has(latest.subject)) return [];
    seen.add(latest.subject);
    if (latest.previousDate === null || latest.previousScore === null || latest.previousMaximumScore === null || latest.previousScorePercent === null || latest.previousClassAveragePercent === null || latest.changePercentagePoints === null) return [];
    return [{
      subject: latest.subject,
      latest,
      previousDate: latest.previousDate,
      previousScore: latest.previousScore,
      previousMaximumScore: latest.previousMaximumScore,
      previousPercent: Math.round(latest.previousScorePercent),
      previousClassAverage: Math.round(latest.previousClassAveragePercent),
      latestPercent: Math.round(latest.scorePercent),
      latestClassAverage: Math.round(latest.classAveragePercent),
      change: Math.round(latest.changePercentagePoints),
    }];
  });
}

const reportExtraStyles = StyleSheet.create({
  assessmentLoading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingVertical: 16, marginBottom: 18 },
  assessmentDateWrap: { width: 64 },
  assessmentAge: { color: colors.primaryDark, fontSize: 7, lineHeight: 9, textAlign: 'center', fontWeight: '800' },
  assessmentDateText: { color: colors.ink, fontSize: 9, lineHeight: 12, textAlign: 'center', fontWeight: '700', marginTop: 2 },
  pastResultsToggle: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#EEF1FA', borderRadius: 15, padding: 11, marginBottom: 9 },
  pastToggleIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#DFE5F9' },
  pastToggleCopy: { flex: 1 },
  pastToggleTitle: { color: colors.ink, fontSize: 11, fontWeight: '800' },
  pastToggleHint: { color: colors.muted, fontSize: 9, marginTop: 2 },
  pastToggleAction: { color: colors.primaryDark, fontSize: 10, fontWeight: '800' },
  pastResultsDivider: { height: 1, backgroundColor: colors.line, marginVertical: 7 },
  pastResultsCard: { backgroundColor: colors.surface, paddingHorizontal: 10, paddingTop: 3, paddingBottom: 2 },
  comparisonRow: { paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#ECEAE3' },
  comparisonLast: { borderBottomWidth: 0 },
  comparisonHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 },
  comparisonSubject: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  comparisonChange: { fontSize: 9, fontWeight: '800' },
  comparisonScoreRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 5 },
  comparisonLabel: { color: colors.muted, fontSize: 9 },
  comparisonValue: { color: colors.ink, fontSize: 9, fontWeight: '800' },
  comparisonTrack: { height: 5, borderRadius: 99, overflow: 'hidden', backgroundColor: '#E7E8EB', marginTop: 5 },
  comparisonFill: { height: '100%', borderRadius: 99, backgroundColor: colors.primary },
  comparisonPrevious: { backgroundColor: '#9CA9C5' },
  comparisonContext: { color: colors.muted, fontSize: 8, marginTop: 8 },
  pastRemarksToggle: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 14, paddingHorizontal: 13, paddingVertical: 10, marginTop: -10, marginBottom: 19 },
  pastRemarksTitle: { color: colors.ink, fontSize: 10, fontWeight: '800' },
  pastRemarksHint: { color: colors.muted, fontSize: 9, marginTop: 2 },
  pastRemarksAction: { color: colors.primaryDark, fontSize: 10, fontWeight: '800', marginLeft: 'auto' },
  remarkSummary: { flexDirection: 'row', gap: 7, marginTop: -2, marginBottom: 10 },
  remarkCount: { flex: 1, minHeight: 55, borderRadius: 14, justifyContent: 'center', paddingHorizontal: 10 },
  remarkCountNumber: { fontSize: 17, lineHeight: 20, fontWeight: '800' },
  remarkCountLabel: { color: colors.ink, fontSize: 10, fontWeight: '700', marginTop: 2 },
  detailBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(24, 34, 30, 0.42)' },
  detailSheet: { maxHeight: '92%', backgroundColor: colors.canvas, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 10, paddingHorizontal: 20, paddingBottom: 18 },
  sheetGrabber: { width: 38, height: 4, borderRadius: 4, backgroundColor: '#C7C9C2', alignSelf: 'center', marginBottom: 14 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  sheetIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#E3EBFF', alignItems: 'center', justifyContent: 'center' },
  sheetHeaderCopy: { flex: 1 }, sheetEyebrow: { color: colors.primaryDark, fontSize: 10, letterSpacing: 0.9, fontWeight: '800' },
  sheetTitle: { color: colors.ink, fontSize: 20, letterSpacing: -0.45, fontWeight: '800', marginTop: 3 },
  sheetClose: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  sheetSubtitle: { color: colors.muted, fontSize: 12, fontWeight: '600', marginTop: 11, marginBottom: 10 },
  sheetScroll: { flexShrink: 1 }, sheetList: { paddingBottom: 8 },
});

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas }, page: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 },
  sampleBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#EFF2FF', borderRadius: 13, paddingHorizontal: 12, paddingVertical: 9, marginBottom: 14 }, sampleMark: { width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E1E7FF' }, sampleCopy: { flex: 1, fontSize: 11, color: colors.primaryDark, fontWeight: '700' },
  topline: { flexDirection: 'row', alignItems: 'center', minHeight: 30 }, brandMark: { width: 20, height: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 2, marginRight: 8 }, brand: { color: colors.ink, fontWeight: '800', fontSize: 15, letterSpacing: -0.5 },
  portalPill: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#EEF1FA', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 99 }, portalDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary }, portalText: { fontSize: 9, letterSpacing: 0.6, fontWeight: '800', color: colors.primaryDark },
  intro: { marginTop: 25, marginBottom: 16 }, eyebrow: { color: colors.primaryDark, fontSize: 10, fontWeight: '800', letterSpacing: 1.1, marginTop: 5 }, title: { ...typeScale.pageTitle, color: colors.ink }, subtitle: { ...typeScale.body, color: colors.muted, marginTop: 5, maxWidth: 330 },
  learnerLine: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 10, marginBottom: 16 }, avatar: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: colors.primaryDark, fontSize: 12, fontWeight: '800' }, learnerText: { flex: 1, marginLeft: 10 }, learnerName: { fontSize: 13, fontWeight: '700', color: colors.ink }, learnerMeta: { color: colors.muted, fontSize: 11, marginTop: 3 }, periodPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F3F4F8', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 7 }, periodText: { fontSize: 10, color: colors.primaryDark, fontWeight: '700' },
  performanceCard: { overflow: 'hidden', backgroundColor: colors.hero, borderRadius: 24, padding: 18, marginBottom: 12 }, performanceTop: { flexDirection: 'row', justifyContent: 'space-between' }, performanceCopy: { flex: 1 }, cardKicker: { color: '#C6D3F4', fontSize: 9, letterSpacing: 1, fontWeight: '800' }, scoreLine: { marginTop: 5 }, scoreNumber: { color: '#fff', fontSize: 39, lineHeight: 44, fontWeight: '800', letterSpacing: -1.5 }, scoreUnit: { color: '#CFD9F3', fontSize: 12, fontWeight: '600' }, averageContext: { color: '#C9D5EF', fontSize: 11, marginTop: 2 }, medal: { width: 42, height: 42, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }, cardFootnote: { color: '#D1DBEF', fontSize: 10, lineHeight: 15, marginTop: 10 },
  momentumPanel: { marginTop: 14, paddingTop: 13, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.15)' }, momentumTop: { flexDirection: 'row', alignItems: 'center', gap: 10 }, momentumIcon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' }, momentumCopy: { flex: 1 }, momentumTitle: { color: colors.white, fontSize: 13, lineHeight: 18, fontWeight: '800' }, momentumSubtitle: { color: '#C7D3EE', fontSize: 10, lineHeight: 15, marginTop: 2 }, momentumChange: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 99, backgroundColor: 'rgba(67,151,111,0.28)', paddingHorizontal: 9, paddingVertical: 6 }, momentumChangeDown: { backgroundColor: 'rgba(190,93,81,0.3)' }, momentumChangeText: { color: '#ECF5FF', fontSize: 10, fontWeight: '800' }, momentumCompare: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 13 }, momentumPeriod: { flex: 1 }, momentumPeriodLabel: { color: '#C6D3EF', fontSize: 8, fontWeight: '800', letterSpacing: 0.8 }, momentumValue: { color: colors.white, fontSize: 19, lineHeight: 23, fontWeight: '800', marginTop: 3 }, momentumTrack: { height: 5, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 99, overflow: 'hidden', marginTop: 5 }, momentumFill: { height: '100%', backgroundColor: '#70AFFF', borderRadius: 99 }, momentumFillEarlier: { backgroundColor: '#9EAED0' }, momentumCount: { color: '#C6D3EF', fontSize: 9, marginTop: 4 }, momentumConnector: { width: 25, height: 25, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  attendanceCard: { position: 'relative', overflow: 'hidden', backgroundColor: colors.hero, borderRadius: 24, padding: 18, minHeight: 146, marginBottom: 12 }, attendanceCopy: { maxWidth: '78%' }, attendanceIcon: { position: 'absolute', right: 16, top: 16, width: 42, height: 42, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }, attendanceDetail: { color: '#E1E7F3', fontSize: 11, lineHeight: 16, marginTop: 3 }, attendanceSource: { color: '#C4D0E7', fontSize: 9, marginTop: 10 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 23 }, statCard: { flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 17, padding: 12 }, statIcon: { width: 29, height: 29, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 9 }, statLabel: { color: colors.muted, fontSize: 8, letterSpacing: 0.6, fontWeight: '800' }, statValue: { color: colors.ink, fontWeight: '800', fontSize: 24, letterSpacing: -0.8, marginTop: 4 }, statDetail: { color: colors.muted, fontSize: 10, marginTop: 3 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 11, marginTop: 7 }, sectionIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }, sectionHeadingCopy: { flex: 1 }, sectionTitle: { ...typeScale.sectionTitle, color: colors.ink }, sectionSubtitle: { ...typeScale.caption, color: colors.muted, marginTop: 3 }, smallCount: { color: colors.muted, fontSize: 11, fontWeight: '700' }, subjectCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 20, paddingHorizontal: 14, paddingTop: 2, marginBottom: 22 }, subjectRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, paddingVertical: 13, borderBottomColor: '#ECEAE3', borderBottomWidth: 1 }, subjectRowLast: { borderBottomWidth: 0 }, subjectMark: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, mathGlyph: { color: colors.primaryDark, fontSize: 18, fontWeight: '800' }, subjectContent: { flex: 1 }, subjectTitleLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, subjectName: { color: colors.ink, fontSize: 13, fontWeight: '800' }, subjectPct: { color: colors.primaryDark, fontSize: 13, fontWeight: '800' }, progressTrack: { height: 7, backgroundColor: '#E9EAF0', borderRadius: 99, overflow: 'hidden', marginTop: 8 }, progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 99 }, subjectMeta: { flexDirection: 'row', justifyContent: 'space-between', gap: 7, marginTop: 6 }, unitCount: { color: colors.muted, fontSize: 10 }, currentUnit: { flex: 1, color: colors.muted, fontSize: 10, textAlign: 'right' }, sourceNote: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 1, marginBottom: 12 },
  filterRow: { flexDirection: 'row', gap: 7, marginBottom: 9 }, filter: { minWidth: 52, alignItems: 'center', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }, filterActive: { borderColor: colors.primaryDark, backgroundColor: colors.primaryDark }, filterLabel: { color: colors.muted, fontSize: 10, fontWeight: '700' }, filterLabelActive: { color: '#fff' }, termPickerWrap: { marginBottom: 10, zIndex: 2 }, termPickerButton: { minHeight: 53, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 13, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }, termPickerEyebrow: { color: colors.muted, fontSize: 8, letterSpacing: 0.7, fontWeight: '800' }, termPickerLabel: { color: colors.ink, fontSize: 12, fontWeight: '800', marginTop: 3 }, termPickerOptions: { marginTop: 5, padding: 5, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }, termPickerOption: { minHeight: 39, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, borderRadius: 10 }, termPickerOptionActive: { backgroundColor: colors.primaryTint }, termPickerOptionLabel: { color: colors.ink, fontSize: 11, fontWeight: '600' }, termPickerOptionLabelActive: { color: colors.primaryDark, fontWeight: '800' }, resultsCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 19, paddingHorizontal: 13, marginBottom: 22 }, unitGroup: { paddingTop: 4, paddingBottom: 3, borderBottomWidth: 1, borderBottomColor: '#ECEAE3' }, unitGroupLast: { borderBottomWidth: 0 }, unitGroupHeading: { paddingTop: 10, paddingBottom: 3 }, unitGroupLabel: { flexDirection: 'row', alignItems: 'center', gap: 7 }, unitGroupSubject: { color: colors.muted, fontSize: 8, letterSpacing: 0.7, fontWeight: '800' }, unitGroupCode: { color: colors.primaryDark, fontSize: 8, fontWeight: '800' }, unitGroupTitle: { color: colors.ink, fontSize: 13, lineHeight: 17, fontWeight: '800', marginTop: 3 }, unitGroupNote: { color: colors.muted, fontSize: 9, lineHeight: 13, marginTop: 3 }, assessmentWrap: { borderBottomWidth: 1, borderBottomColor: '#ECEAE3' }, assessmentLast: { borderBottomWidth: 0 }, assessmentRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 12 }, assessmentDate: { width: 36, height: 40, borderRadius: 11, backgroundColor: '#F3F2EC', alignItems: 'center', justifyContent: 'center' }, assessmentMonth: { color: colors.muted, fontSize: 8, fontWeight: '800', letterSpacing: 0.4 }, assessmentDay: { color: colors.ink, fontSize: 15, fontWeight: '800', marginTop: 1 }, assessmentInfo: { flex: 1 }, assessmentSubject: { color: colors.ink, fontSize: 11, fontWeight: '800' }, assessmentTitle: { color: colors.ink, fontSize: 12, lineHeight: 16, fontWeight: '700' }, assessmentKind: { color: colors.primaryDark, fontSize: 9, fontWeight: '700', marginTop: 3 }, assessmentScore: { alignItems: 'flex-end' }, assessmentMark: { color: colors.ink, fontSize: 14, fontWeight: '800' }, assessmentOutOf: { color: colors.muted, fontSize: 9, fontWeight: '600' }, deltaPill: { borderRadius: 99, paddingHorizontal: 5, paddingVertical: 2, marginTop: 3 }, deltaUp: { backgroundColor: colors.positiveTint }, deltaDown: { backgroundColor: colors.absentTint }, deltaText: { fontSize: 8, fontWeight: '800' }, deltaTextUp: { color: colors.positive }, deltaTextDown: { color: colors.absent }, assessmentDetail: { backgroundColor: '#F7F7F2', borderRadius: 12, padding: 10, marginBottom: 11 }, detailDate: { fontSize: 9, color: colors.muted }, detailContext: { color: colors.ink, fontSize: 10, fontWeight: '700', marginTop: 4 }, detailTrack: { position: 'relative', height: 6, backgroundColor: '#E3E5E8', borderRadius: 99, marginTop: 9, marginBottom: 7 }, detailChildFill: { height: 6, backgroundColor: colors.primary, borderRadius: 99 }, detailBatchMarker: { position: 'absolute', width: 2, height: 11, top: -2.5, backgroundColor: colors.caution }, detailCaveat: { color: colors.muted, fontSize: 8 }, viewResults: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, minHeight: 42 }, viewResultsText: { color: colors.primaryDark, fontSize: 11, fontWeight: '800' }, noFilterResults: { color: colors.muted, textAlign: 'center', paddingVertical: 20, fontSize: 11 },
  moreButton: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 2 }, moreText: { color: colors.primaryDark, fontSize: 10, fontWeight: '700' }, notesList: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 18, paddingHorizontal: 14, marginBottom: 18 }, noteRow: { flexDirection: 'row', gap: 10, paddingVertical: 12, borderBottomColor: '#ECEAE3', borderBottomWidth: 1 }, noteDot: { width: 6, borderRadius: 4, alignSelf: 'stretch' }, noteBody: { flex: 1 }, noteHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, noteTag: { fontSize: 9, fontWeight: '800' }, noteDate: { fontSize: 9, color: colors.muted }, noteMessage: { fontSize: 11, color: colors.ink, lineHeight: 17, marginTop: 5 }, emptyCard: { flexDirection: 'row', gap: 11, alignItems: 'flex-start', padding: 14, borderRadius: 17, borderColor: colors.line, borderWidth: 1, backgroundColor: colors.surface, marginBottom: 19 }, emptyIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryTint, borderRadius: 11 }, emptyCopy: { flex: 1 }, emptyTitle: { color: colors.ink, fontSize: 11, fontWeight: '800' }, emptyDescription: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 4 }, inlineNotice: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 15, borderWidth: 1, borderColor: '#E8D9BE', backgroundColor: colors.cautionTint, marginVertical: 8 }, noticeText: { flex: 1 }, noticeTitle: { color: colors.ink, fontSize: 11, fontWeight: '800' }, noticeCopy: { color: colors.muted, fontSize: 10, lineHeight: 14, marginTop: 3 },
  diaryLink: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, borderRadius: 15, backgroundColor: '#E9EDFC', marginBottom: 11 }, diaryLinkText: { color: colors.primaryDark, fontSize: 11, fontWeight: '800' }, footerNote: { color: colors.muted, fontSize: 9, lineHeight: 13, textAlign: 'center', marginHorizontal: 18, marginBottom: 8 }, refreshNote: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }, refreshText: { color: colors.muted, fontSize: 10 }, loadingPage: { flex: 1, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center', padding: 28 }, loadingText: { color: colors.muted, fontSize: 12, marginTop: 12 }, errorIcon: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }, errorTitle: { color: colors.ink, fontSize: 18, fontWeight: '800', textAlign: 'center' }, errorCopy: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center', maxWidth: 290, marginTop: 7 }, retryButton: { minHeight: 42, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primaryDark, borderRadius: 13, marginTop: 17 }, retryText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  modalRoot: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(22, 31, 27, 0.38)' }, pickerSheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 30, backgroundColor: colors.canvas }, pickerHandle: { width: 38, height: 4, borderRadius: 2, backgroundColor: '#D1D0C8', alignSelf: 'center', marginBottom: 17 }, pickerTitle: { color: colors.ink, fontSize: 18, fontWeight: '800' }, pickerCopy: { color: colors.muted, fontSize: 11, marginTop: 4, marginBottom: 12 }, pickerRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 11, borderRadius: 14, backgroundColor: colors.surface, marginTop: 7 }, pickerAvatar: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }, pickerLearner: { flex: 1 },
});

