import type { LessonCard as LessonCardData } from '@wisdom/shared';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Card, T } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useUserState } from '@/state/user-state';

export function LessonCard({ lesson, emphasis }: { lesson: LessonCardData; emphasis?: boolean }) {
  const { completed } = useUserState();
  const done = !!completed[lesson.slug];
  const meta = [`${lesson.book_title} ${lesson.ref ?? ''}`.trim(), `${lesson.estimated_minutes} min`];
  return (
    <Card
      accessibilityLabel={`${lesson.title}. ${meta.join(', ')}${lesson.is_premium ? ', Wisdom Plus' : ''}${done ? ', completed' : ''}`}
      onPress={() => router.push({ pathname: '/lesson/[slug]', params: { slug: lesson.slug } })}>
      <View style={{ flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' }}>
        <T variant="caption" style={{ flex: 1 }}>{meta.join(' · ')}</T>
        {lesson.is_premium && <T variant="caption" color="premium" style={{ fontWeight: '700' }}>PLUS</T>}
        {done && <T variant="caption" color="accent">✓ Done</T>}
      </View>
      <T variant={emphasis ? 'title' : 'heading'}>{lesson.title}</T>
      {emphasis && <T variant="body" color="textSecondary" numberOfLines={3}>{lesson.teaser}</T>}
    </Card>
  );
}
