import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { useScaleStyle } from './SettingsContext';

export function StudyIntro({ title, description, testID, descriptionID }: {
  title: string; description: string; testID?: string; descriptionID?: string;
}) {
  const ss = useScaleStyle();
  return <View style={styles.card} testID={testID}>
    <Text accessibilityRole="header" style={[styles.title, ss(26, 38)]}>{title}</Text>
    <Text testID={descriptionID} style={[styles.body, ss(15, 26)]}>{description}</Text>
  </View>;
}

const styles = StyleSheet.create({
  card: { padding: 22, borderRadius: 24, backgroundColor: '#e3ebf5', gap: 8 },
  title: { color: '#173758', fontWeight: '700' },
  body: { color: '#304b61' },
});
