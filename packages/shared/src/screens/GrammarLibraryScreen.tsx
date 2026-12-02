import { useLayoutEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Text } from '../Text';
import { useAppData } from '../AppDataContext';
import { studyScreenContent } from '../studyScreenSettings';
import { useGrammarGuide } from '../grammarGuide';
import { useI18n } from '../i18n';
import { useScaleStyle } from '../SettingsContext';
import { useEntitlement, isLockedAt, LockBadge } from '../entitlement';
import type { RootStackParamList } from '../types';

export default function GrammarLibraryScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList, 'GrammarLibrary'>>();
  const { GRAMMAR_THEMES: themes, studyScreens } = useAppData(), guide = useGrammarGuide(), ent = useEntitlement();
  const { lang } = useI18n(), ss = useScaleStyle();
  const { library } = studyScreenContent(studyScreens, lang).copy;
  useLayoutEffect(() => nav.setOptions({ title: library.navTitle }), [nav, library.navTitle]);
  const lessons = themes.map((theme, index) => ({ ...theme, index })).filter(theme => guide?.[String(theme.id)]?.length);
  return <ScrollView style={styles.root} contentContainerStyle={styles.content}>
    {(library.eyebrow || library.heading || library.description || library.tags.length > 0) ? <View style={styles.intro}>
      {!!library.eyebrow && <Text style={[styles.eyebrow, ss(12, 21)]}>{library.eyebrow}</Text>}
      {!!library.heading && <Text accessibilityRole="header" style={[styles.title, ss(26, 38)]}>{library.heading}</Text>}
      {!!library.description && <Text style={[styles.body, ss(15, 26)]}>{library.description}</Text>}
      {library.tags.length > 0 && <View style={styles.tags}>{library.tags.map((label, index) =>
        <View key={index} style={styles.tag}><Text style={[styles.tagText, ss(13, 22)]}>{label}</Text></View>)}</View>}
    </View> : null}
    {!!library.listCaption && <Text accessibilityRole="header" style={[styles.body, ss(16, 26)]}>{library.listCaption}</Text>}
    {lessons.map(theme => {
      const locked = isLockedAt(ent, theme.index);
      return <Pressable key={theme.id} testID={`grammar-lesson-${theme.id}`} accessibilityRole="button" accessibilityLabel={theme.name}
        onPress={() => locked ? nav.navigate('Paywall') : nav.navigate('GrammarGuide', { themeId: theme.id, title: theme.name })}
        style={({ pressed }) => [styles.lesson, locked && styles.locked, pressed && styles.pressed]}>
        <View style={styles.lessonLabel}>
          <Text style={[styles.lessonTitle, ss(17, 28)]}>{theme.name}</Text>
          {!!library.lessonCaption && <Text style={[styles.body, ss(13, 21)]}>{library.lessonCaption}</Text>}
        </View>
        {locked ? <LockBadge/> : <Text style={[styles.arrow, ss(22, 30)]}>›</Text>}
      </Pressable>;
    })}
    {!lessons.length && !!library.emptyText && <Text style={[styles.body, ss(16, 28)]}>{library.emptyText}</Text>}
  </ScrollView>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f3f5f8' },
  content: { padding: 20, paddingBottom: 44, gap: 12, maxWidth: 760, width: '100%', alignSelf: 'center' },
  intro: { padding: 22, borderRadius: 24, backgroundColor: '#e3ebf5', gap: 12 },
  eyebrow: { color: '#445f83', letterSpacing: 1, fontWeight: '700' },
  title: { color: '#173758', fontWeight: '700' }, body: { color: '#304b61' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, tag: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: '#ffffffb0' }, tagText: { color: '#264c70' },
  lesson: { minHeight: 64, padding: 18, borderRadius: 18, borderWidth: 1, borderColor: '#dce4ed', backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 12 },
  lessonLabel: { flex: 1 }, lessonTitle: { color: '#193b59', fontWeight: '600' }, arrow: { color: '#3c658b' },
  locked: { opacity: .55 }, pressed: { opacity: .78 },
});
