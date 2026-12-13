import { Text as NativeText, StyleSheet, type TextProps } from 'react-native';

const familiesByWeight: Record<string, string> = {
  '100': 'Inter_400Regular', '200': 'Inter_400Regular', '300': 'Inter_400Regular',
  '400': 'Inter_400Regular', normal: 'Inter_400Regular',
  '500': 'Inter_500Medium',
  '600': 'Inter_600SemiBold',
  '700': 'Inter_700Bold', bold: 'Inter_700Bold',
  '800': 'Inter_800ExtraBold', '900': 'Inter_800ExtraBold',
};

export function AppText(props: TextProps) {
  const flattened = StyleSheet.flatten(props.style);
  const weight = String(flattened?.fontWeight ?? '400');
  return <NativeText {...props} style={[props.style, { fontFamily: flattened?.fontFamily ?? familiesByWeight[weight] ?? 'Inter_400Regular' }]} />;
}
