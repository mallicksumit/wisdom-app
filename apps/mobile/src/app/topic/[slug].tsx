import { Stack, useLocalSearchParams } from 'expo-router';

import { LessonCard } from '@/components/lesson-card';
import { EmptyState, ErrorState, Loading, Screen, Section, T } from '@/components/ui';
import { useAsync } from '@/hooks/use-async';
import { content } from '@/services/content';

export default function TopicScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const data = useAsync(async () => {
    const [topics, lessons] = await Promise.all([content.listTopics(), content.listLessons({ topic: slug })]);
    return { topic: topics.find((t) => t.slug === slug), lessons };
  }, [slug]);

  if (data.status === 'loading') return <Loading />;
  if (data.status === 'error') return <ErrorState message={data.error.message} onRetry={data.retry} />;
  const { topic, lessons } = data.data;

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: topic?.name ?? '' }} />
      <T variant="display" accessibilityRole="header">{topic?.situation ?? 'Lessons'}</T>
      <T variant="body" color="textSecondary">Passages from the scriptures that speak to this. Each one links to the original text.</T>
      <Section title={`${lessons.length} lesson${lessons.length === 1 ? '' : 's'}`}>
        {lessons.length === 0 ? (
          <EmptyState title="Lessons coming soon" body="We only show passages our editors have reviewed." />
        ) : (
          lessons.map((l) => <LessonCard key={l.slug} lesson={l} />)
        )}
      </Section>
    </Screen>
  );
}
