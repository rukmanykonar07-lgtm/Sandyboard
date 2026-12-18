import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { AppText as Text } from '@/design/AppText';
import { useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, Mail, ShieldCheck } from 'lucide-react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { z } from 'zod';
import { colors, motion, radii, spacing } from '@/design/tokens';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useSession } from '@/providers/SessionProvider';

const emailSchema = z.string().trim().email();

export function SignInScreen() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { requestEmailCode, verifyEmailCode, startDemo } = useSession();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const validEmail = useMemo(() => emailSchema.safeParse(email).success, [email]);

  async function sendCode() {
    setMessage(null);
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setMessage('Enter a valid email address to continue.');
      return;
    }

    setBusy(true);
    try {
      await requestEmailCode(parsed.data);
      setEmail(parsed.data);
      setStep('code');
    } catch {
      setMessage('We couldn’t send a code. Check the address and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function confirmCode() {
    setMessage(null);
    if (!/^\d{6}$/.test(code)) {
      setMessage('Enter the six-digit code from your email.');
      return;
    }

    setBusy(true);
    try {
      await verifyEmailCode(email, code);
      router.replace('/(parent)/home');
    } catch {
      setMessage('That code didn’t match or has expired. Request a new one and try again.');
    } finally {
      setBusy(false);
    }
  }

  const entrance = (delay: number) =>
    reducedMotion ? undefined : FadeInDown.duration(motion.standard).delay(delay);

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={entrance(0)} style={styles.brandRow}>
          <View style={styles.brandMark} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View style={styles.markSquare} />
            <View style={[styles.markSquare, styles.markSquareAccent]} />
            <View style={[styles.markSquare, styles.markSquareAccent]} />
            <View style={styles.markSquare} />
          </View>
          <Text style={styles.brandName}>sandyboard</Text>
          <View style={styles.portalPill}><Text style={styles.portalPillText}>PARENT</Text></View>
        </Animated.View>

        <Animated.View entering={entrance(60)} style={styles.intro}>
          <Text style={styles.eyebrow}>A LITTLE CLOSER, EVERY DAY</Text>
          <Text style={styles.title}>
            {step === 'email' ? 'Stay close to\ntheir day.' : 'Check your\ninbox.'}
          </Text>
          <Text style={styles.subtitle}>
            {step === 'email'
              ? 'Attendance, class notes and the small moments that add up.'
              : `Enter the six-digit code we sent to ${email}.`}
          </Text>
        </Animated.View>

        <Animated.View entering={entrance(120)} style={styles.formCard}>
          {step === 'email' ? (
            <>
              <Text style={styles.label}>Email address</Text>
              <View style={styles.inputWrap}>
                <Mail size={19} color={colors.muted} strokeWidth={1.8} />
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value);
                    setMessage(null);
                  }}
                  placeholder="you@example.com"
                  placeholderTextColor="#8D958E"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="send"
                  onSubmitEditing={sendCode}
                  accessibilityLabel="Email address"
                  accessibilityHint="Use the email address your coaching centre invited"
                  editable={!busy}
                />
              </View>
              <Text style={styles.helper}>Use the email address your centre has on file.</Text>
              <PrimaryButton
                title="Send me a code"
                icon={<ArrowRight size={18} color={colors.white} strokeWidth={2.2} />}
                busy={busy}
                disabled={!validEmail || !isSupabaseConfigured}
                onPress={sendCode}
              />
            </>
          ) : (
            <>
              <Pressable
                onPress={() => {
                  setStep('email');
                  setCode('');
                  setMessage(null);
                }}
                style={styles.backButton}
                accessibilityRole="button"
                accessibilityLabel="Change email address"
              >
                <ArrowLeft size={17} color={colors.primaryDark} />
                <Text style={styles.backText}>Change email</Text>
              </Pressable>
              <Text style={styles.label}>Six-digit code</Text>
              <TextInput
                style={styles.codeInput}
                value={code}
                onChangeText={(value) => {
                  setCode(value.replace(/\D/g, '').slice(0, 6));
                  setMessage(null);
                }}
                placeholder="000000"
                placeholderTextColor="#A4AAA5"
                keyboardType="number-pad"
                maxLength={6}
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                accessibilityLabel="Six-digit email code"
                editable={!busy}
              />
              <PrimaryButton
                title="Verify and continue"
                icon={<ArrowRight size={18} color={colors.white} strokeWidth={2.2} />}
                busy={busy}
                disabled={code.length !== 6}
                onPress={confirmCode}
              />
              <Pressable onPress={sendCode} disabled={busy} style={styles.resendButton}>
                <Text style={styles.resendText}>Send a new code</Text>
              </Pressable>
            </>
          )}

          {message ? (
            <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
              {message}
            </Text>
          ) : null}
          {!isSupabaseConfigured ? (
            <Text style={styles.configHint}>
              Add the project URL and publishable key to the local environment to enable sign-in.
            </Text>
          ) : null}
        </Animated.View>

        <Animated.View entering={entrance(180)} style={styles.securityNote}>
          <View style={styles.securityIcon}><ShieldCheck size={18} color={colors.positive} /></View>
          <Text style={styles.securityCopy}>Only your centre can link your account to a learner.</Text>
        </Animated.View>

        {__DEV__ ? (
          <View style={styles.demoChoices}>
            <Pressable
              onPress={() => {
                startDemo();
                router.replace('/(parent)/home');
              }}
              style={({ pressed }) => [styles.demoButton, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Open sample parent account"
            >
              <Text style={styles.demoTitle}>Explore a sample parent view</Text>
              <Text style={styles.demoCopy}>Clearly labelled sample records · only on this development build</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                startDemo();
                router.replace('/teacher');
              }}
              style={({ pressed }) => [styles.teacherDemoButton, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Open sample teacher workspace"
            >
              <Text style={styles.teacherDemoTitle}>Explore the teacher workspace</Text>
              <Text style={styles.teacherDemoCopy}>Fictional class and student records · demo only</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                startDemo();
                // Expo's generated route types refresh when the dev server scans app/admin.
                router.replace('/admin' as never);
              }}
              style={({ pressed }) => [styles.teacherDemoButton, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Open sample admin portal"
            >
              <Text style={styles.teacherDemoTitle}>Explore the admin overview</Text>
              <Text style={styles.teacherDemoCopy}>Fictional centre operations · demo only · no database writes</Text>
            </Pressable>
          </View>
        ) : null}

        <Text style={styles.footer}>A calmer way to stay in the loop.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function PrimaryButton({
  title,
  icon,
  busy,
  disabled,
  onPress,
}: {
  title: string;
  icon: React.ReactNode;
  busy: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={busy || disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.primaryButton,
        (busy || disabled) && styles.disabledButton,
        pressed && !disabled && styles.pressed,
      ]}
    >
      {busy ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryButtonText}>{title}</Text>}
      {!busy ? icon : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  page: {
    flexGrow: 1,
    paddingHorizontal: 26,
    paddingTop: Platform.OS === 'web' ? 30 : 18,
    paddingBottom: 26,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 9 },
  brandMark: {
    width: 29,
    height: 29,
    borderRadius: 10,
    backgroundColor: colors.hero,
    padding: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
    alignContent: 'center',
    justifyContent: 'center',
  },
  markSquare: { width: 6, height: 6, borderRadius: 2, backgroundColor: '#F7F4E9' },
  markSquareAccent: { backgroundColor: '#AFC0FF' },
  brandName: { color: colors.ink, fontSize: 18, fontWeight: '700', letterSpacing: -0.5 },
  portalPill: { marginLeft: 3, backgroundColor: colors.primaryTint, borderRadius: radii.pill, paddingHorizontal: 9, paddingVertical: 5 },
  portalPillText: { color: colors.primaryDark, fontSize: 11, fontWeight: '800', letterSpacing: 0.9 },
  intro: { marginTop: 52, marginBottom: 28 },
  eyebrow: { color: colors.primaryDark, fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginBottom: 13 },
  title: { color: colors.ink, fontSize: 40, lineHeight: 45, letterSpacing: -1.7, fontWeight: '700' },
  subtitle: { color: colors.muted, fontSize: 16, lineHeight: 24, marginTop: 13, maxWidth: 390 },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderColor: colors.line,
    borderWidth: 1,
    padding: 20,
    shadowColor: colors.shadow,
    shadowOpacity: 0.04,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 1,
  },
  label: { color: colors.ink, fontSize: 14, fontWeight: '600', marginBottom: 8 },
  inputWrap: {
    minHeight: 54,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 11,
  },
  input: { flex: 1, minHeight: 52, color: colors.ink, fontSize: 16, outlineStyle: 'none' as never },
  helper: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 9, marginBottom: 18 },
  codeInput: {
    minHeight: 60,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: '#FFFFFF',
    color: colors.ink,
    fontSize: 25,
    fontWeight: '700',
    letterSpacing: 8,
    textAlign: 'center',
    marginBottom: 18,
    outlineStyle: 'none' as never,
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: 15,
    paddingHorizontal: 18,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 11,
  },
  primaryButtonText: { color: colors.white, fontSize: 15, fontWeight: '700', letterSpacing: 0.1 },
  disabledButton: { opacity: 0.45 },
  pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  backButton: { minHeight: 44, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8, marginLeft: -6, paddingHorizontal: 6 },
  backText: { color: colors.primaryDark, fontSize: 14, fontWeight: '600' },
  resendButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  resendText: { color: colors.primaryDark, fontWeight: '600', fontSize: 14 },
  error: { color: colors.absent, fontSize: 13, lineHeight: 19, marginTop: 12 },
  configHint: { color: colors.caution, fontSize: 12, lineHeight: 18, marginTop: 12 },
  securityNote: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6, marginTop: 20 },
  securityIcon: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.positiveTint, alignItems: 'center', justifyContent: 'center' },
  securityCopy: { flex: 1, color: colors.muted, fontSize: 13, lineHeight: 19 },
  demoChoices: { gap: 9 },
  demoButton: { marginTop: 26, minHeight: 62, borderRadius: 16, paddingHorizontal: 15, paddingVertical: 12, borderWidth: 1, borderColor: '#CFD5F2', backgroundColor: '#F0F2FC' },
  demoTitle: { color: colors.primaryDark, fontSize: 14, fontWeight: '700' },
  demoCopy: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 3 },
  teacherDemoButton: { minHeight: 58, borderRadius: 16, paddingHorizontal: 15, paddingVertical: 11, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  teacherDemoTitle: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  teacherDemoCopy: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  footer: { color: '#879087', fontSize: 12, textAlign: 'center', marginTop: 'auto', paddingTop: 28 },
});
