/** Discover: start from a life situation, not a book. Every result is a real passage. */
import { router } from 'expo-router';

import { Card, ErrorState, Loading, Screen, Section, T } from '@/components/ui';
import { useAsync } from '@/hooks/use-async';
import { content } from '@/services/content';

export default function Discover() {
  const data = useAsync(async () => {
    const [topics, lessons] = await Promise.all([content.listTopics(), content.listLessons()]);
    const counts = new Map<string, number>();
    for (const l of lessons) for (const t of l.topic_slugs) counts.set(t, (counts.get(t) ?? 0) + 1);
    return topics.map((t) => ({ ...t, count: counts.get(t.slug) ?? 0 }));
  }, []);

  return (
    <Screen>
      <T variant="display" accessibilityRole="header">What are you facing?</T>
      <T variant="body" color="textSecondary">Choose a situation to find passages that speak to it.</T>
      {data.status === 'loading' && <Loading />}
      {data.status === 'error' && <ErrorState message={data.error.message} onRetry={data.retry} />}
      {data.status === 'ready' && (
        <Section title="Life situations">
          {data.data
            .slice()
            .sort((a, b) => Number(b.count > 0) - Number(a.count > 0) || a.sort_order - b.sort_order)
            .map((t) => (
              <Card
                key={t.slug}
                accessibilityLabel={`${t.situation}. ${t.count} lessons`}
                onPress={() => router.push({ pathname: '/topic/[slug]', params: { slug: t.slug } })}>
                <T variant="heading">{t.situation}</T>
                <T variant="caption">{t.count ? `${t.count} lesson${t.count > 1 ? 's' : ''}` : 'Lessons coming soon'}</T>
              </Card>
            ))}
        </Section>
      )}
    </Screen>
  );
}
