import { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StudyProvider } from "../providers/study-context";
import { useStudy } from "../providers/study-context";

export default function RootLayout() {
  return (
    <StudyProvider>
      <AppNavigator />
    </StudyProvider>
  );
}

function AppNavigator() {
  const router = useRouter();
  const segments = useSegments();
  const { storageReady, onboardingComplete } = useStudy();

  useEffect(() => {
    if (!storageReady) return;
    const isWelcomeRoute = segments[0] === "welcome";
    if (!onboardingComplete && !isWelcomeRoute) {
      router.replace("/welcome");
    } else if (onboardingComplete && isWelcomeRoute) {
      router.replace("/");
    }
  }, [onboardingComplete, router, segments, storageReady]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="welcome" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="practice/[subjectId]" />
    </Stack>
  );
}
