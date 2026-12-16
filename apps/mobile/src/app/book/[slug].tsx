import { Stack, useLocalSearchParams } from 'expo-router';

import { LessonCard } from '@/components/lesson-card';
import { EmptyState, ErrorState, Loading, Screen, Section, T } from '@/components/ui';
import { useAsync } from '@/hooks/use-async';
import { content } from '@/services/content';

export default function BookScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const data = useAsync(async () => {
    const [books, lessons] = await Promise.all([content.listBooks(), content.listLessons({ book: slug })]);
    return { book: books.find((b) => b.slug === slug), lessons };
  }, [slug]);

  if (data.status === 'loading') return <Loading />;
  if (data.status === 'error') return <ErrorState message={data.error.message} onRetry={data.retry} />;
  const { book, lessons } = data.data;
  if (!book) return <ErrorState message="Book not found." />;

  const bySection = new Map<string, typeof lessons>();
  for (const l of lessons) bySection.set(l.section_title ?? '', [...(bySection.get(l.section_title ?? '') ?? []), l]);

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: book.title }} />
      <T variant="display" accessibilityRole="header">{book.title}</T>
      <T variant="caption">{book.subtitle} · {book.tradition.name}</T>
      <Section title="Introduction">
        <T variant="reading">{book.introduction}</T>
      </Section>
      {lessons.length === 0 && <EmptyState title="Lessons coming soon" body="This book's lessons are being prepared and reviewed." />}
      {[...bySection.entries()].map(([section, list]) => (
        <Section key={section} title={section}>
          {list.map((l) => (
            <LessonCard key={l.slug} lesson={l} />
          ))}
        </Section>
      ))}
    </Screen>
  );
}
