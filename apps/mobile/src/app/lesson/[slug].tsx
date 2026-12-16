/**
 * The core product: one passage, clearly layered.
 * Original text -> transliteration -> translation -> context -> meaning ->
 * traditional understanding -> modern application -> reflection -> sources.
 */
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Share, TextInput, View } from 'react-native';

import { ListenButton } from '@/components/listen-button';
import { Button, Card, Divider, ErrorState, Loading, Pill, Screen, Section, T } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { content } from '@/services/content';
import { useUserState } from '@/state/user-state';

export default function LessonScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const theme = useTheme();
  const user = useUserState();
  const entitled = content.mode === 'demo' ? user.demoPremium : false; // live: decided server-side
  const lesson = useAsync(() => content.getLesson(slug, { entitled }), [slug, entitled]);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (lesson.status === 'ready' && lesson.data) user.markOpened(slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.status, slug]);

  if (lesson.status === 'loading') return <Loading />;
  if (lesson.status === 'error') return <ErrorState message={lesson.error.message} onRetry={lesson.retry} />;
  const l = lesson.data;
  if (!l) return <ErrorState message="This lesson isn't available." />;

  const v = l.verse;
  const bookmarked = user.isBookmarked(l.slug);
  const done = !!user.completed[l.slug];

  const share = () =>
    Share.share({
      message: `${l.title}\n\n“${v?.translation?.text ?? l.simple_meaning}”\n— ${l.book.title} ${v?.ref ?? ''}\n\nwisdom://lesson/${l.slug}`,
    });

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: v ? `${l.book.title} ${v.ref}` : l.book.title }} />

      <T variant="caption">{[l.book.title, v?.section, v ? `Verse ${v.ref}` : null].filter(Boolean).join(' · ')}</T>
      <T variant="display" accessibilityRole="header" style={{ marginTop: Spacing.xs }}>{l.title}</T>

      <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md, flexWrap: 'wrap' }}>
        <Pill label={bookmarked ? '★ Saved' : '☆ Save'} active={bookmarked} onPress={() => user.toggleBookmark(l.slug)} />
        <Pill label="Share" onPress={share} />
        {l.topics.map((t) => (
          <Pill key={t.slug} label={t.name} onPress={() => router.push({ pathname: '/topic/[slug]', params: { slug: t.slug } })} />
        ))}
      </View>

      {v && (
        <Card style={{ marginTop: Spacing.lg, backgroundColor: theme.surfaceAlt, gap: Spacing.sm }}>
          <T variant="label">Original</T>
          <T variant="original">{v.original_text}</T>
          {v.transliteration && (
            <T variant="reading" color="textSecondary" style={{ textAlign: 'center', fontStyle: 'italic', fontSize: 16 }}>
              {v.transliteration}
            </T>
          )}
          {v.translation && (
            <>
              <Divider />
              <T variant="label">Translation</T>
              <T variant="reading">{v.translation.text}</T>
            </>
          )}
        </Card>
      )}

      {!l.locked && l.audio_script && (
        <View style={{ marginTop: Spacing.lg }}>
          <ListenButton script={l.audio_script} minutes={l.estimated_minutes} language={l.language} />
        </View>
      )}

      <Block title="What is happening here" body={l.context} />
      <Block title="Simple meaning" body={l.simple_meaning} />

      {l.locked ? (
        <Card style={{ marginTop: Spacing.lg, borderColor: theme.premium, gap: Spacing.sm }}>
          <T variant="heading">Go deeper with Wisdom Plus</T>
          <T variant="body" color="textSecondary">
            Traditional understanding, a practical everyday application, a reflection question and the narrated lesson.
          </T>
          <Button label="See Wisdom Plus" onPress={() => router.push('/paywall')} />
        </Card>
      ) : (
        <>
          <Block title="Traditional understanding" body={l.deeper_meaning} />
          <Block title="In everyday life" note="A modern application, not a claim about the original meaning." body={l.modern_application} />
          {l.reflection_question && (
            <Section title="Think about this">
              <T variant="reading" style={{ fontStyle: 'italic' }}>{l.reflection_question}</T>
              <TextInput
                accessibilityLabel="Write a private reflection"
                placeholder="Write a private reflection (only you can see it)"
                placeholderTextColor={theme.textSecondary}
                multiline
                value={note}
                onChangeText={(t) => {
                  setNote(t);
                  setSaved(false);
                }}
                style={{
                  minHeight: 90,
                  borderWidth: 1,
                  borderColor: theme.border,
                  borderRadius: Radius.md,
                  padding: Spacing.md,
                  color: theme.text,
                  backgroundColor: theme.surface,
                  fontSize: 16,
                  textAlignVertical: 'top',
                }}
              />
              <Button
                kind="secondary"
                label={saved ? 'Saved to your journal' : 'Save reflection'}
                disabled={!note.trim() || saved}
                onPress={() => {
                  user.addJournal({ lessonSlug: l.slug, lessonTitle: l.title, body: note.trim() });
                  setSaved(true);
                }}
              />
            </Section>
          )}
        </>
      )}

      <View style={{ marginTop: Spacing.xl, gap: Spacing.sm }}>
        <Button label={done ? '✓ Completed' : 'Mark as complete'} disabled={done} onPress={() => user.markCompleted(l.slug)} />
        <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
          <View style={{ flex: 1 }}>
            {l.prev_slug && <Button kind="secondary" label="← Previous" onPress={() => router.replace({ pathname: '/lesson/[slug]', params: { slug: l.prev_slug! } })} />}
          </View>
          <View style={{ flex: 1 }}>
            {l.next_slug && <Button kind="secondary" label="Next →" onPress={() => router.replace({ pathname: '/lesson/[slug]', params: { slug: l.next_slug! } })} />}
          </View>
        </View>
      </View>

      {v && (
        <Section title="Sources">
          {v.original_source && <T variant="caption">Original text: {v.original_source.title} ({label(v.original_source.license)})</T>}
          {v.translation && (
            <T variant="caption">
              Translation: {v.translation.source.title}
              {v.translation.source.translator ? `, ${v.translation.source.translator}` : ''}
            </T>
          )}
          <T variant="caption">Lesson version {l.version}</T>
        </Section>
      )}
    </Screen>
  );
}

const label = (license: string) =>
  ({ public_domain: 'public domain', licensed: 'licensed', original_work: 'original work', unknown: 'licence pending' })[license] ?? license;

function Block({ title, body, note }: { title: string; body: string | null; note?: string }) {
  if (!body) return null;
  return (
    <Section title={title}>
      {note && <T variant="caption" style={{ fontStyle: 'italic' }}>{note}</T>}
      <T variant="reading">{body}</T>
    </Section>
  );
}
