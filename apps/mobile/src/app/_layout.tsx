import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { UserStateProvider, useUserState } from '@/state/user-state';

SplashScreen.preventAutoHideAsync();

function HideSplashWhenReady() {
  const { ready } = useUserState();
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);
  return null;
}

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const c = Colors[scheme];
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, primary: c.accent, background: c.background, card: c.background, text: c.text, border: c.border },
  };

  return (
    <ThemeProvider value={theme}>
      <UserStateProvider>
        <HideSplashWhenReady />
        <Stack screenOptions={{ headerTintColor: c.accent, headerShadowVisible: false, headerBackButtonDisplayMode: 'minimal' }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="lesson/[slug]" options={{ title: '' }} />
          <Stack.Screen name="book/[slug]" options={{ title: '' }} />
          <Stack.Screen name="topic/[slug]" options={{ title: '' }} />
          <Stack.Screen name="paywall" options={{ presentation: 'modal', title: 'Wisdom Plus' }} />
        </Stack>
      </UserStateProvider>
    </ThemeProvider>
  );
}
