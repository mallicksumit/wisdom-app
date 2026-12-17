/** Home: the daily lesson is visible without scrolling, then continue / progress / situations. */
import { router } from 'expo-router';
import { View } from 'react-native';

import { LessonCard } from '@/components/lesson-card';
import { Card, ErrorState, Loading, Pill, Screen, Section, T } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { content } from '@/services/content';
import { useUserState } from '@/state/user-state';

function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function Today() {
  const user = useUserState();
  const data = useAsync(async () => {
    const [lessons, dailySlug, topics] = await Promise.all([
      content.listLessons(),
      content.getDailyLessonSlug(),
      content.listTopics(),
    ]);
    return { lessons, daily: lessons.find((l) => l.slug === dailySlug) ?? lessons[0], topics };
  }, []);

  return (
    <Screen>
      <T variant="caption">{greeting()}</T>
      <T variant="display" accessibilityRole="header">Wisdom, one verse at a time.</T>
      {content.mode === 'demo' && (
        <T variant="caption" style={{ marginTop: Spacing.xs }}>
          Demo mode: sample lessons drafted by AI and awaiting editorial review.
        </T>
      )}

      {data.status === 'loading' && <Loading />}
      {data.status === 'error' && <ErrorState message={data.error.message} onRetry={data.retry} />}
      {data.status === 'ready' && (
        <>
          {data.data.daily && (
            <Section title="Today's lesson">
              <LessonCard lesson={data.data.daily} emphasis />
            </Section>
          )}

          {user.lastLesson && user.lastLesson !== data.data.daily?.slug && (() => {
            const last = data.data.lessons.find((l) => l.slug === user.lastLesson);
            return last ? (
              <Section title="Continue learning">
                <LessonCard lesson={last} />
              </Section>
            ) : null;
          })()}

          <Section title="Your progress">
            <Card onPress={() => router.navigate('/journey')} accessibilityLabel="Open My Journey">
              <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
                <Stat value={user.streak} label="day streak" />
                <Stat value={Object.keys(user.completed).length} label="lessons" />
                <Stat value={user.bookmarks.length} label="saved" />
              </View>
            </Card>
          </Section>

          <Section title="Wisdom for your situation">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }}>
              {data.data.topics.slice(0, 6).map((t) => (
                <Pill
                  key={t.slug}
                  label={t.situation}
                  onPress={() => router.push({ pathname: '/topic/[slug]', params: { slug: t.slug } })}
                />
              ))}
            </View>
          </Section>

          <Section title="More lessons">
            {data.data.lessons
              .filter((l) => l.slug !== data.data.daily?.slug)
              .slice(0, 4)
              .map((l) => (
                <LessonCard key={l.slug} lesson={l} />
              ))}
          </Section>
        </>
      )}
    </Screen>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <T variant="title" color="accent">{value}</T>
      <T variant="caption">{label}</T>
    </View>
  );
}
