/** Explore: browse by tradition and book. Driven entirely by data. */
import { router } from 'expo-router';

import { Card, EmptyState, ErrorState, Loading, Screen, Section, T } from '@/components/ui';
import { useAsync } from '@/hooks/use-async';
import { content, type BookSummary } from '@/services/content';

export default function Explore() {
  const books = useAsync(() => content.listBooks(), []);

  const byTradition = new Map<string, BookSummary[]>();
  if (books.status === 'ready')
    for (const b of books.data) byTradition.set(b.tradition.name, [...(byTradition.get(b.tradition.name) ?? []), b]);

  return (
    <Screen>
      <T variant="display" accessibilityRole="header">Explore</T>
      <T variant="body" color="textSecondary">Original texts with simple explanations, from many traditions.</T>
      {books.status === 'loading' && <Loading />}
      {books.status === 'error' && <ErrorState message={books.error.message} onRetry={books.retry} />}
      {books.status === 'ready' && books.data.length === 0 && (
        <EmptyState title="No books yet" body="Published books will appear here." />
      )}
      {[...byTradition.entries()].map(([tradition, list]) => (
        <Section key={tradition} title={tradition}>
          {list.map((b) => (
            <Card
              key={b.slug}
              accessibilityLabel={`${b.title}, ${b.subtitle}`}
              onPress={() => router.push({ pathname: '/book/[slug]', params: { slug: b.slug } })}>
              <T variant="title">{b.title}</T>
              <T variant="caption">
                {b.subtitle} · {b.sections.length} {b.section_label.toLowerCase()}s · {b.verse_count} verses
                {b.is_selection ? ' · Selections' : ''}
              </T>
            </Card>
          ))}
        </Section>
      ))}
      <Section title="Coming next">
        <T variant="caption">Ramayana and Bible selections, then the Mahabharata.</T>
      </Section>
    </Screen>
  );
}
