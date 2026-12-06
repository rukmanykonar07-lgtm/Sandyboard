import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { colors } from '@/design/tokens';
import { SignInScreen } from '@/features/auth/SignInScreen';
import { useSession } from '@/providers/SessionProvider';

export default function IndexRoute() {
  const { state } = useSession();
  if (state.status === 'loading') {
    return (
      <View style={styles.loading} accessibilityLabel="Loading your Sandyboard account">
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (state.status === 'signed-in' || state.status === 'demo') {
    return <Redirect href="/(parent)/home" />;
  }
  return <SignInScreen />;
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas },
});
