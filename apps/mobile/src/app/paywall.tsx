/**
 * Wisdom Plus. Communicates outcomes rather than feature counts.
 * Purchases will go through Google Play Billing with server-side verification
 * (subscriptions milestone). In demo mode a toggle previews premium lessons.
 */
import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, Screen, Section, T } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { content } from '@/services/content';
import { useUserState } from '@/state/user-state';

const BENEFITS = [
  'Understand every verse, not just read it',
  'Apply timeless lessons to everyday decisions',
  'Listen on your commute with narrated lessons',
  'Guided journeys and the full library as it grows',
];

export default function Paywall() {
  const { demoPremium, setDemoPremium } = useUserState();
  return (
    <Screen edges={['bottom']}>
      <T variant="display" accessibilityRole="header">Understand the wisdom of ancient scriptures.</T>
      <T variant="body" color="textSecondary">Learn at your own pace. Apply timeless lessons to everyday life.</T>

      <Section title="With Wisdom Plus">
        {BENEFITS.map((b) => (
          <T key={b} variant="body">✓ {b}</T>
        ))}
      </Section>

      <Section title="Plans">
        <View style={{ gap: Spacing.sm }}>
          <Card>
            <T variant="heading">Annual · ₹999 / year</T>
            <T variant="caption">Best value. Cancel anytime in Google Play.</T>
          </Card>
          <Card>
            <T variant="heading">Monthly · ₹149 / month</T>
            <T variant="caption">Renews monthly until cancelled.</T>
          </Card>
          <T variant="caption">
            Illustrative launch pricing. Subscriptions will be purchased through Google Play and renew automatically until
            cancelled. Daily verses, free lessons, bookmarks and your journal stay free.
          </T>
        </View>
      </Section>

      <View style={{ marginTop: Spacing.lg, gap: Spacing.sm }}>
        {content.mode === 'demo' ? (
          <Button
            label={demoPremium ? 'Turn off premium preview' : 'Preview premium (demo)'}
            onPress={() => {
              setDemoPremium(!demoPremium);
              router.back();
            }}
          />
        ) : (
          <Button label="Subscriptions coming soon" disabled />
        )}
        <Button kind="secondary" label="Not now" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}
