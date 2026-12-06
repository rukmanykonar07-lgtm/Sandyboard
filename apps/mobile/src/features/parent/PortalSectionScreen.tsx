import { Redirect } from 'expo-router';
import { BookOpenText, ChartNoAxesCombined, WalletCards } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/design/AppText';
import { colors, radii } from '@/design/tokens';

type Props = {
  eyebrow: string;
  title: string;
  description: string;
  note: string;
  icon: 'diary' | 'reports' | 'fees';
};

const icons = {
  diary: BookOpenText,
  reports: ChartNoAxesCombined,
  fees: WalletCards,
} as const;

export function PortalSectionScreen({ eyebrow, title, description, note, icon }: Props) {
  if (!__DEV__) return <Redirect href="/(parent)/home" />;
  const Icon = icons[icon];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.brand}>sandyboard</Text>
        <Text style={styles.eyebrow}>{eyebrow} · IN PROGRESS</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
        <View style={styles.card}>
          <View style={styles.iconWrap}><Icon size={22} color={colors.primaryDark} /></View>
          <Text style={styles.cardTitle}>A real screen, built on real records</Text>
          <Text style={styles.cardCopy}>{note}</Text>
          <Text style={styles.status}>This section is not available outside development builds yet.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 32, flexGrow: 1 },
  brand: { color: colors.ink, fontSize: 18, fontWeight: '700', letterSpacing: -0.5, marginBottom: 42 },
  eyebrow: { color: colors.primaryDark, fontSize: 10, fontWeight: '800', letterSpacing: 1.1, marginBottom: 13 },
  title: { color: colors.ink, fontSize: 34, lineHeight: 39, letterSpacing: -1.1, fontWeight: '700', maxWidth: 360 },
  description: { color: colors.muted, fontSize: 15, lineHeight: 23, marginTop: 11, maxWidth: 430 },
  card: { marginTop: 30, backgroundColor: colors.surface, borderRadius: radii.lg, borderColor: colors.line, borderWidth: 1, padding: 20 },
  iconWrap: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  cardTitle: { color: colors.ink, fontSize: 17, lineHeight: 23, fontWeight: '700' },
  cardCopy: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 8 },
  status: { color: colors.primaryDark, fontSize: 12, fontWeight: '600', lineHeight: 18, marginTop: 18, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.line },
});
