/**
 * Lesson narration. Plays the recorded narration when the lesson has one;
 * until the audio pipeline has produced files, it previews the narration
 * script with on-device text-to-speech so the listening flow can be tested.
 */
import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { Pill, T, Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useUserState } from '@/state/user-state';

const RATES = [0.75, 1, 1.25, 1.5] as const;

export function ListenButton({ script, minutes, language }: { script: string; minutes: number; language: string }) {
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState<(typeof RATES)[number]>(1);
  const startedAt = useRef<number | null>(null);
  const { addListening } = useUserState();

  const stopTracking = () => {
    if (startedAt.current) addListening(Math.round((Date.now() - startedAt.current) / 1000));
    startedAt.current = null;
    setPlaying(false);
  };

  useEffect(() => () => void Speech.stop(), []);

  const play = (r = rate) => {
    Speech.stop();
    startedAt.current = Date.now();
    setPlaying(true);
    Speech.speak(script, { language, rate: r, onDone: stopTracking, onStopped: stopTracking, onError: stopTracking });
  };

  return (
    <View style={{ gap: Spacing.sm }}>
      <Button
        icon={playing ? '■' : '▶'}
        label={playing ? 'Stop listening' : `Listen to this lesson · ${minutes} min`}
        onPress={() => (playing ? Speech.stop() : play())}
      />
      <View style={{ flexDirection: 'row', gap: Spacing.sm, justifyContent: 'center', alignItems: 'center' }}>
        <T variant="caption">Speed</T>
        {RATES.map((r) => (
          <Pill
            key={r}
            label={`${r}x`}
            active={r === rate}
            onPress={() => {
              setRate(r);
              if (playing) play(r);
            }}
          />
        ))}
      </View>
    </View>
  );
}
