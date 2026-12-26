import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Stack, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { COLORS } from '../constants/styles';

function AppNavigator() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const firstSegment = segments[0] as string | undefined;

  const notificationListener = useRef<Notifications.Subscription | null>(null);
  const responseListener = useRef<Notifications.Subscription | null>(null);

  // 1. Auth Guard (cek sesi login + izinkan akses ke notifications/detail/explore)
  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = firstSegment === '(auth)';
    const inAppGroup = firstSegment === '(app)';
    const isAllowedRoute =
      firstSegment === 'detail' ||
      firstSegment === 'explore' ||
      firstSegment === 'notifications' ||
      firstSegment === 'edit-profile' ||
      firstSegment === 'tracker' ||
      firstSegment === 'tournaments' ||
      firstSegment === 'match-detail' ||
      firstSegment === 'tournament-detail';

    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login' as never);
    } else if (user && !inAppGroup && !isAllowedRoute) {
      router.replace('/(app)' as never);
    }
  }, [user, isLoading, firstSegment, router]);

  // 2. Notification Listeners (Modul 6: Foreground, Background, Cold-Start)
  useEffect(() => {
    if (isLoading || !user) return;

    // Cold-start: aplikasi dibuka dari notifikasi saat sebelumnya mati total
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (!response) return;
      const data = response.notification.request.content.data;
      if (data?.screen && typeof data.screen === 'string') {
        router.push(data.screen as never);
      }
    });

    // Foreground: notifikasi masuk saat aplikasi sedang terbuka
    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        console.log('Foreground notification received:', notification.request.content);
      });

    // Background / Tap: user menekan banner notifikasi dari tray
    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content.data;
        if (data?.screen && typeof data.screen === 'string') {
          router.push(data.screen as never);
        }
      });

    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, [isLoading, user, router]);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)/login" />
        <Stack.Screen name="(app)/index" />
        <Stack.Screen name="(app)/dashboard-lama" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="detail" />
        <Stack.Screen name="explore" />
        <Stack.Screen name="edit-profile" />
        <Stack.Screen name="tracker" />
        <Stack.Screen name="tournaments" />
        <Stack.Screen name="match-detail" />
        <Stack.Screen name="tournament-detail" />
      </Stack>

      {isLoading && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: COLORS.background,
          }}
        >
          <ActivityIndicator size="large" color={COLORS.red} />
          <Text style={{ color: COLORS.muted, marginTop: 12 }}>
            Checking saved session...
          </Text>
        </View>
      )}
    </View>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <AppNavigator />
    </AuthProvider>
  );
}