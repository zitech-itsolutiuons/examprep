import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useRef, useState, type ComponentProps } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ActionButton, Icon } from "../components/app-ui";
import { useStudy } from "../providers/study-context";

type WelcomeSlide = {
  title: string;
  description: string;
  icon: ComponentProps<typeof Icon>["name"];
  badgeIcon: ComponentProps<typeof Icon>["name"];
  badge: string;
  tone: "violet" | "mint" | "coral";
};

const WELCOME_SLIDES: WelcomeSlide[] = [
  {
    title: "Study offline. Stay ready.",
    description:
      "Download question packs with your admin-issued token, then practice without an internet connection.",
    icon: "download-outline",
    badgeIcon: "cloud-off-outline",
    badge: "Offline ready",
    tone: "violet",
  },
  {
    title: "Keep every resource close.",
    description:
      "Connect only when downloading. Questions, answers, and practice history stay on this device.",
    icon: "cloud-check-outline",
    badgeIcon: "shield-check-outline",
    badge: "On-device",
    tone: "mint",
  },
  {
    title: "Review. Improve. Repeat.",
    description:
      "Answer the full set, then see corrections and explanations for every question.",
    icon: "file-document-check-outline",
    badgeIcon: "chart-line",
    badge: "Progress in view",
    tone: "coral",
  },
];

export default function WelcomeScreen() {
  const { palette, theme, completeOnboarding } = useStudy();
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<WelcomeSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isCompleting, setIsCompleting] = useState(false);

  function updateActiveIndex(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    setActiveIndex(Math.max(0, Math.min(WELCOME_SLIDES.length - 1, nextIndex)));
  }

  function goToSlide(index: number) {
    setActiveIndex(index);
    listRef.current?.scrollToIndex({ index, animated: true });
  }

  async function finishOnboarding() {
    setIsCompleting(true);
    const completed = await completeOnboarding();
    setIsCompleting(false);
    if (completed) router.replace("/");
  }

  async function handlePrimary() {
    if (activeIndex < WELCOME_SLIDES.length - 1) {
      goToSlide(activeIndex + 1);
      return;
    }
    await finishOnboarding();
  }

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={[styles.root, { backgroundColor: palette.canvas }]}
    >
      <StatusBar style={theme === "dark" ? "light" : "dark"} />
      <View style={styles.topRow}>
        <View style={styles.brand}>
          <View style={[styles.brandMark, { backgroundColor: palette.accentStrong }]}>
            <Icon name="book-open-page-variant" size={20} color="#FFFFFF" />
          </View>
          <Text style={[styles.brandName, { color: palette.text }]}>ExamPrep</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Skip welcome"
          disabled={isCompleting}
          onPress={finishOnboarding}
          style={styles.skipButton}
        >
          <Text style={[styles.skipText, { color: palette.muted }]}>Skip</Text>
        </Pressable>
      </View>

      <FlatList
        ref={listRef}
        data={WELCOME_SLIDES}
        extraData={activeIndex}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        horizontal
        keyExtractor={(item) => item.title}
        onMomentumScrollEnd={updateActiveIndex}
        pagingEnabled
        renderItem={({ item }) => (
          <WelcomeSlideContent slide={item} width={width} palette={palette} />
        )}
        showsHorizontalScrollIndicator={false}
        snapToInterval={width}
        decelerationRate="fast"
        disableIntervalMomentum
        style={styles.carousel}
      />

      <View style={styles.controls}>
        <View style={styles.dots} accessibilityRole="tablist">
          {WELCOME_SLIDES.map((slide, index) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Show welcome display ${index + 1}`}
              accessibilityState={{ selected: activeIndex === index }}
              key={slide.title}
              onPress={() => goToSlide(index)}
              style={styles.dotButton}
            >
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor:
                      activeIndex === index ? palette.accentStrong : palette.line,
                  },
                ]}
              />
            </Pressable>
          ))}
        </View>
        <ActionButton
          label={
            isCompleting
              ? "Starting..."
              : activeIndex === WELCOME_SLIDES.length - 1
                ? "Get started"
                : "Next"
          }
          icon={activeIndex === WELCOME_SLIDES.length - 1 ? "arrow-right" : "arrow-right"}
          onPress={handlePrimary}
          disabled={isCompleting}
          style={styles.primaryButton}
        />
        <Text style={[styles.footer, { color: palette.muted }]}>
          Powered by{" "}
          <Text style={[styles.footerBrand, { color: palette.accentStrong }]}>
            ZITECHURITY IT SOLUTIONS
          </Text>
        </Text>
      </View>
    </SafeAreaView>
  );
}

function WelcomeSlideContent({
  slide,
  width,
  palette,
}: {
  slide: WelcomeSlide;
  width: number;
  palette: ReturnType<typeof useStudy>["palette"];
}) {
  const tone =
    slide.tone === "mint"
      ? { background: palette.mint, foreground: palette.mintStrong }
      : slide.tone === "coral"
        ? { background: palette.coralSoft, foreground: palette.coralStrong }
        : { background: palette.accentSoft, foreground: palette.accentStrong };

  return (
    <View style={[styles.slide, { width }]}>
      <View style={[styles.visual, { backgroundColor: tone.background }]}>
        <View style={[styles.visualHalo, { borderColor: tone.foreground }]} />
        <View style={[styles.visualIcon, { backgroundColor: palette.surface }]}>
          <Icon name={slide.icon} size={74} color={tone.foreground} />
        </View>
        <View style={[styles.badge, { backgroundColor: palette.surface }]}>
          <Icon name={slide.badgeIcon} size={17} color={tone.foreground} />
          <Text style={[styles.badgeText, { color: palette.text }]}>{slide.badge}</Text>
        </View>
        <View style={[styles.visualDot, { backgroundColor: tone.foreground }]} />
      </View>
      <View style={styles.copy}>
        <Text style={[styles.title, { color: palette.text }]}>{slide.title}</Text>
        <Text style={[styles.description, { color: palette.muted }]}>
          {slide.description}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
  },
  topRow: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  brandMark: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  brandName: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  skipButton: {
    minWidth: 48,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  skipText: {
    fontSize: 12,
    fontWeight: "700",
  },
  carousel: {
    flex: 1,
  },
  slide: {
    flex: 1,
    paddingHorizontal: 18,
  },
  visual: {
    minHeight: 280,
    flex: 1,
    maxHeight: 390,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: 24,
  },
  visualHalo: {
    position: "absolute",
    width: 242,
    height: 242,
    borderWidth: 1,
    borderRadius: 121,
    opacity: 0.22,
  },
  visualIcon: {
    width: 150,
    height: 150,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 75,
  },
  badge: {
    position: "absolute",
    right: 18,
    bottom: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  visualDot: {
    position: "absolute",
    left: 27,
    top: 25,
    width: 13,
    height: 13,
    borderRadius: 7,
  },
  copy: {
    paddingTop: 26,
    paddingBottom: 16,
  },
  title: {
    fontSize: 30,
    lineHeight: 35,
    fontWeight: "700",
    letterSpacing: -1,
  },
  description: {
    marginTop: 10,
    fontSize: 13,
    lineHeight: 20,
  },
  controls: {
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  dots: {
    minHeight: 30,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  dotButton: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  primaryButton: {
    width: "100%",
    minHeight: 52,
  },
  footer: {
    marginTop: 10,
    fontSize: 9,
    textAlign: "center",
  },
  footerBrand: {
    fontWeight: "700",
  },
});
