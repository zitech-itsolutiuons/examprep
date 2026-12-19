import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { type ComponentProps, type PropsWithChildren } from "react";
import {
  Pressable,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import type { Subject } from "../lib/study-data";
import { useStudy } from "../providers/study-context";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

export function Icon({
  name,
  size = 20,
  color,
}: {
  name: IconName;
  size?: number;
  color: string;
}) {
  return <MaterialCommunityIcons name={name} size={size} color={color} />;
}

export function AppPage({
  children,
  includeBottomInset = false,
}: PropsWithChildren<{ includeBottomInset?: boolean }>) {
  const {
    palette,
    theme,
    isOnline,
    toggleConnection,
    toggleTheme,
    notice,
    setNotice,
    profile,
  } = useStudy();

  return (
    <View style={[styles.root, { backgroundColor: palette.canvas }]}>
      <SafeAreaView
        edges={includeBottomInset ? ["top", "bottom"] : ["top"]}
        style={[styles.safeArea, { backgroundColor: palette.canvas }]}
      >
        <StatusBar style={theme === "dark" ? "light" : "dark"} />
        <View style={[styles.topBar, { backgroundColor: palette.surface, borderBottomColor: palette.line }]}>
          <View style={styles.brand}>
            <View style={[styles.brandMark, { backgroundColor: palette.accentStrong }]}>
              <Icon name="book-open-page-variant" size={20} color="#FFFFFF" />
            </View>
            <Text style={[styles.brandName, { color: palette.text }]}>ExamPrep</Text>
          </View>
          <View style={styles.topActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isOnline ? "Disconnect from downloads" : "Connect to download resources"}
              onPress={toggleConnection}
              style={[styles.connectionPill, { borderColor: palette.line }]}
            >
              <Icon
                name={isOnline ? "wifi" : "cloud-off-outline"}
                size={14}
                color={isOnline ? palette.mintStrong : palette.muted}
              />
              <Text style={[styles.connectionText, { color: palette.muted }]}>
                {isOnline ? "Downloads only" : "Offline"}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              onPress={toggleTheme}
              style={[styles.iconButton, { backgroundColor: palette.surfaceRaised }]}
            >
              <Icon
                name={theme === "light" ? "weather-night" : "white-balance-sunny"}
                size={19}
                color={palette.text}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                profile.pictureUri
                  ? "Open profile with saved picture"
                  : `Open profile. Preview initial ${profile.name.trim().charAt(0).toUpperCase() || "A"}`
              }
              onPress={() => router.push("/profile")}
              style={[styles.avatar, { backgroundColor: palette.coralSoft }]}
            >
              {profile.pictureUri ? (
                <Image
                  accessibilityLabel="Profile picture"
                  alt="Profile picture"
                  source={{ uri: profile.pictureUri }}
                  style={styles.avatarImage}
                />
              ) : (
                <Text style={[styles.avatarText, { color: palette.coralStrong }]}>
                  {profile.name.trim().charAt(0).toUpperCase() || "A"}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          style={{ backgroundColor: palette.canvas }}
        >
          {notice ? (
            <View style={[styles.notice, { backgroundColor: palette.accentSoft }]}>
              <Icon name="information-outline" size={18} color={palette.accentStrong} />
              <Text style={[styles.noticeText, { color: palette.text }]}>{notice}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss message"
                onPress={() => setNotice("")}
                style={styles.noticeClose}
              >
                <Icon name="close" size={17} color={palette.muted} />
              </Pressable>
            </View>
          ) : null}
          {children}
          <View style={styles.disclaimer}>
            <Icon name="information-outline" size={15} color={palette.muted} />
            <Text style={[styles.disclaimerText, { color: palette.muted }]}>
              Connect only to download. Question packs and practice history stay on this device; study activity is never synced.
            </Text>
          </View>
          <View style={[styles.footer, { borderTopColor: palette.line }]}>
            <Text style={[styles.footerText, { color: palette.muted }]}>
              Powered by{" "}
              <Text style={[styles.footerBrand, { color: palette.accentStrong }]}>
                ZITECHURITY IT SOLUTIONS
              </Text>
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

export function PageIntro({
  eyebrow = "YOUR STUDY SPACE",
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  const { palette } = useStudy();
  return (
    <View style={styles.pageIntro}>
      <Text style={[styles.eyebrow, { color: palette.accentStrong }]}>{eyebrow}</Text>
      <Text style={[styles.pageTitle, { color: palette.text }]}>{title}</Text>
      {description ? (
        <Text style={[styles.pageDescription, { color: palette.muted }]}>{description}</Text>
      ) : null}
    </View>
  );
}

export function ActionButton({
  label,
  accessibilityLabel = label,
  onPress,
  icon,
  variant = "primary",
  disabled = false,
  style,
}: {
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
  icon?: IconName;
  variant?: "primary" | "outline" | "text";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { palette, theme } = useStudy();
  const backgroundColor =
    variant === "primary" ? palette.accentStrong : variant === "outline" ? palette.surface : "transparent";
  const foregroundColor =
    variant === "primary" ? (theme === "dark" ? "#211B3F" : "#FFFFFF") : palette.accentStrong;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.actionButton,
        {
          backgroundColor,
          borderColor: variant === "outline" ? palette.line : "transparent",
          opacity: disabled ? 0.48 : 1,
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={17} color={foregroundColor} /> : null}
      <Text style={[styles.actionLabel, { color: foregroundColor }]}>{label}</Text>
    </Pressable>
  );
}

export function SectionHeading({ title, detail }: { title: string; detail?: string }) {
  const { palette } = useStudy();
  return (
    <View style={styles.sectionHeading}>
      <Text style={[styles.sectionTitle, { color: palette.text }]}>{title}</Text>
      {detail ? <Text style={[styles.sectionDetail, { color: palette.muted }]}>{detail}</Text> : null}
    </View>
  );
}

export function SubjectRow({
  subject,
  downloaded,
  downloadEnabled,
  downloading = false,
  showPractice = true,
  onDownload,
  onPractice,
}: {
  subject: Subject;
  downloaded: boolean;
  downloadEnabled: boolean;
  downloading?: boolean;
  showPractice?: boolean;
  onDownload: () => void;
  onPractice?: () => void;
}) {
  const { palette } = useStudy();
  const toneBackground =
    subject.tone === "violet" ? palette.accentSoft : subject.tone === "coral" ? palette.coralSoft : palette.mint;
  const toneColor =
    subject.tone === "violet" ? palette.violetInk : subject.tone === "coral" ? palette.coralStrong : palette.mintStrong;
  const iconName: IconName =
    subject.id === "math" ? "compass-outline" : subject.id === "english" ? "notebook-outline" : "laptop";

  return (
    <View style={[styles.subjectRow, { borderBottomColor: palette.line }]}>
      <View style={[styles.subjectMark, { backgroundColor: toneBackground }]}>
        <Icon name={iconName} size={21} color={toneColor} />
      </View>
      <View style={styles.subjectDetails}>
        <View style={styles.subjectTitleLine}>
          <Text style={[styles.subjectTitle, { color: palette.text }]} numberOfLines={1}>
            {subject.title}
          </Text>
          {downloaded ? (
            <View style={styles.readyLabel}>
              <Icon name="check-circle-outline" size={13} color={palette.mintStrong} />
              <Text style={[styles.readyText, { color: palette.mintStrong }]}>Offline ready</Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.subjectDescription, { color: palette.muted }]} numberOfLines={2}>
          {subject.description}
        </Text>
        <Text style={[styles.subjectMeta, { color: palette.muted }]}>
          {subject.department} · {subject.questionCount === undefined ? "" : `${subject.questionCount} questions · `}
          {subject.duration} min · {subject.passMark}% pass mark
        </Text>
        <View style={styles.subjectActions}>
          <ActionButton
            label={downloaded ? "Remove" : downloading ? "Downloading..." : "Download"}
            icon={downloaded ? "delete-outline" : "download-outline"}
            variant={downloaded ? "text" : "outline"}
            onPress={onDownload}
            style={styles.rowButton}
            disabled={downloading || (!downloaded && !downloadEnabled)}
          />
          {showPractice && onPractice ? (
            <ActionButton
              label="Practice"
              icon="arrow-right"
              variant="text"
              onPress={onPractice}
              style={styles.rowButton}
              disabled={!downloaded}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
  },
  safeArea: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
    maxWidth: 520,
  },
  topBar: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  brandName: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  connectionPill: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    borderWidth: 1,
    borderRadius: 12,
  },
  connectionText: {
    fontSize: 10,
    fontWeight: "600",
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarText: {
    fontSize: 13,
    fontWeight: "700",
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 20,
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    padding: 11,
    marginBottom: 14,
    borderRadius: 12,
  },
  noticeText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
  noticeClose: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  pageIntro: {
    marginBottom: 22,
  },
  eyebrow: {
    marginBottom: 7,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.1,
  },
  pageTitle: {
    fontSize: 27,
    lineHeight: 32,
    fontWeight: "700",
    letterSpacing: -0.9,
  },
  pageDescription: {
    marginTop: 8,
    fontSize: 12,
    lineHeight: 18,
  },
  actionButton: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderRadius: 12,
  },
  actionLabel: {
    fontSize: 11,
    fontWeight: "700",
  },
  sectionHeading: {
    marginTop: 26,
    marginBottom: 9,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.35,
  },
  sectionDetail: {
    marginTop: 3,
    fontSize: 10,
    lineHeight: 15,
  },
  subjectRow: {
    minHeight: 130,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  subjectMark: {
    width: 42,
    height: 42,
    flex: 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
  },
  subjectDetails: {
    minWidth: 0,
    flex: 1,
  },
  subjectTitleLine: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 5,
  },
  subjectTitle: {
    maxWidth: "100%",
    fontSize: 12,
    fontWeight: "700",
  },
  readyLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  readyText: {
    fontSize: 9,
    fontWeight: "700",
  },
  subjectDescription: {
    marginTop: 4,
    fontSize: 10,
    lineHeight: 15,
  },
  subjectMeta: {
    marginTop: 5,
    fontSize: 9,
  },
  subjectActions: {
    flexDirection: "row",
    gap: 3,
    marginTop: 8,
  },
  rowButton: {
    minHeight: 38,
    paddingHorizontal: 9,
  },
  disclaimer: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 6,
    marginTop: 25,
    paddingHorizontal: 3,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 9,
    lineHeight: 14,
    textAlign: "center",
  },
  footer: {
    alignItems: "center",
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerText: {
    fontSize: 10,
    lineHeight: 16,
    letterSpacing: 0.2,
    textAlign: "center",
  },
  footerBrand: {
    fontWeight: "700",
    letterSpacing: 0.45,
  },
});
