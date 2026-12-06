import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

export default function App() {
  return (
    <View style={styles.app}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.eyebrow}>SANDYBOARD · PARENT</Text>
        <Text style={styles.title}>Good morning</Text>
        <Text style={styles.subtitle}>A clear view of your child’s learning starts here.</Text>

        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>Connect your class to continue</Text>
          <Text style={styles.noticeBody}>
            Sign in with the invitation from your coaching centre. Sandyboard will show records only after your account is linked to a learner.
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Your child’s day</Text>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Learning updates will appear here</Text>
          <Text style={styles.emptyBody}>Attendance, today’s diary and homework will load from your centre’s live records.</Text>
        </View>

        <Text style={styles.sectionTitle}>Stay in the loop</Text>
        <View style={styles.row}>
          <View style={styles.dot} />
          <Text style={styles.rowText}>No published updates yet</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: '#F5F3EB',
  },
  page: {
    paddingHorizontal: 24,
    paddingTop: 30,
    paddingBottom: 40,
    gap: 12,
  },
  eyebrow: {
    color: '#405BD4',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  title: {
    color: '#24312B',
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.7,
    marginTop: 12,
  },
  subtitle: {
    color: '#647269',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 14,
  },
  notice: {
    backgroundColor: '#293E86',
    borderRadius: 24,
    padding: 22,
    marginBottom: 14,
  },
  noticeTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '700',
    marginBottom: 8,
  },
  noticeBody: {
    color: '#E5EAFE',
    fontSize: 14,
    lineHeight: 21,
  },
  sectionTitle: {
    color: '#24312B',
    fontSize: 19,
    fontWeight: '700',
    marginTop: 10,
  },
  emptyCard: {
    backgroundColor: '#FFFEFA',
    borderColor: '#E3E1D8',
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  emptyTitle: {
    color: '#24312B',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  emptyBody: {
    color: '#647269',
    fontSize: 14,
    lineHeight: 21,
  },
  row: {
    alignItems: 'center',
    backgroundColor: '#FFFEFA',
    borderColor: '#E3E1D8',
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 16,
  },
  dot: {
    backgroundColor: '#405BD4',
    borderRadius: 5,
    height: 10,
    width: 10,
  },
  rowText: {
    color: '#647269',
    fontSize: 14,
  },
});
