/** My Journey: progress, saved lessons and the private journal. Streaks are present but not the focus. */
import { router } from 'expo-router';
import { View } from 'react-native';

import { LessonCard } from '@/components/lesson-card';
import { Button, Card, EmptyState, Screen, Section, T } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { content } from '@/services/content';
import { useUserState } from '@/state/user-state';

export default function Journey() {
  const user = useUserState();
  const lessons = useAsync(() => content.listLessons(), []);
  const saved = lessons.status === 'ready' ? lessons.data.filter((l) => user.bookmarks.includes(l.slug)) : [];
  const minutes = Math.round(user.listenedSeconds / 60);

  return (
    <Screen>
      <T variant="display" accessibilityRole="header">My Journey</T>

      <Section title="Progress">
        <Card>
          <T variant="body">
            {Object.keys(user.completed).length} lessons completed · {minutes} min listened · {user.streak}-day streak
          </T>
          <T variant="caption">A little each day matters more than a long streak.</T>
        </Card>
      </Section>

      <Section title="Saved verses">
        {saved.length === 0 ? (
          <EmptyState title="Nothing saved yet" body="Tap Save on any lesson to keep it here." />
        ) : (
          saved.map((l) => <LessonCard key={l.slug} lesson={l} />)
        )}
      </Section>

      <Section title="Reflection journal · private">
        {user.journal.length === 0 ? (
          <EmptyState title="Your journal is empty" body="Write a reflection at the end of any lesson. Only you can see it." />
        ) : (
          user.journal.map((j) => (
            <Card
              key={j.id}
              onPress={j.lessonSlug ? () => router.push({ pathname: '/lesson/[slug]', params: { slug: j.lessonSlug! } }) : undefined}>
              <T variant="caption">
                {new Date(j.createdAt).toLocaleDateString()}
                {j.lessonTitle ? ` · ${j.lessonTitle}` : ''}
              </T>
              <T variant="body">{j.body}</T>
            </Card>
          ))
        )}
      </Section>

      <Section title="Account">
        <View style={{ gap: Spacing.sm }}>
          <T variant="caption">
            Sign in with Google to sync your progress across devices. (Coming in the authentication milestone.)
          </T>
          <Button kind="secondary" label="Wisdom Plus" onPress={() => router.push('/paywall')} />
        </View>
      </Section>
    </Screen>
  );
}
