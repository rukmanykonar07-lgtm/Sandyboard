import { Tabs, Redirect } from 'expo-router';
import { BookOpen, ChartNoAxesCombined, House, WalletCards } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/design/tokens';
import { useSession } from '@/providers/SessionProvider';
import { ParentLearnerProvider } from '@/providers/ParentLearnerProvider';

export default function ParentTabs() {
  const { state } = useSession();
  const insets = useSafeAreaInsets();
  if (state.status === 'loading') return null;
  if (state.status !== 'signed-in' && state.status !== 'demo') return <Redirect href="/" />;

  return (
    <ParentLearnerProvider>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600', marginTop: 2 },
        tabBarStyle: {
          height: 62 + Math.max(insets.bottom, 8),
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 8),
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          borderTopWidth: 1,
          elevation: 0,
        },
        tabBarItemStyle: { minHeight: 44 },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{ title: 'Home', tabBarAccessibilityLabel: 'Home tab', tabBarIcon: ({ color, size }) => <House size={size} color={color} strokeWidth={2} /> }}
      />
      <Tabs.Screen
        name="diary"
        options={{ title: 'Diary', tabBarAccessibilityLabel: 'Diary tab', tabBarIcon: ({ color, size }) => <BookOpen size={size} color={color} strokeWidth={1.9} /> }}
      />
      <Tabs.Screen
        name="reports"
        options={{ title: 'Reports', tabBarAccessibilityLabel: 'Reports tab', tabBarIcon: ({ color, size }) => <ChartNoAxesCombined size={size} color={color} strokeWidth={1.9} /> }}
      />
      <Tabs.Screen
        name="fees"
        options={{ title: 'Fees', tabBarAccessibilityLabel: 'Fees tab', tabBarIcon: ({ color, size }) => <WalletCards size={size} color={color} strokeWidth={1.9} /> }}
      />
    </Tabs>
    </ParentLearnerProvider>
  );
}
