import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ActionButton, AppPage, Icon, PageIntro, SectionHeading, SubjectRow } from "../../components/app-ui";
import { useStudy } from "../../providers/study-context";

export default function HomeScreen() {
  const {
    palette,
    isOnline,
    storageReady,
    downloadingSubjectId,
    downloadAccessGranted,
    downloaded,
    downloadedPacks,
    availableSubjects,
    downloadSubject,
    removeDownloadedPack,
  } = useStudy();

  function openPractice(subjectId: string) {
    router.push({ pathname: "/practice/[subjectId]", params: { subjectId } });
  }

  function handleDownload(subject: (typeof availableSubjects)[number]) {
    if (downloaded.has(subject.id)) {
      void removeDownloadedPack(subject.id);
    } else {
      void downloadSubject(subject);
    }
  }

  const firstPack = Object.values(downloadedPacks)[0];

  return (
    <AppPage>
      <PageIntro
        title="Practice offline. Connect only to download."
      />
      <View style={[styles.availability, { backgroundColor: palette.mint }]}>
        <View style={[styles.availabilityIcon, { backgroundColor: palette.surface }]}>
          <Icon
            name={isOnline ? "download-outline" : "cloud-off-outline"}
            size={20}
            color={palette.mintStrong}
          />
        </View>
        <View style={styles.availabilityCopy}>
          <Text style={[styles.availabilityTitle, { color: palette.text }]}>
            {downloaded.size} question packs ready offline
          </Text>
          <Text style={[styles.availabilityDescription, { color: palette.muted }]}>
            {isOnline
              ? "Connected for downloads only. Study activity stays on this device."
              : "You are offline. Practice and keep your progress on this device."}
          </Text>
        </View>
      </View>
      <ActionButton
        label="Download resources"
        icon="download-outline"
        onPress={() => router.push("/downloads")}
        style={styles.downloadCta}
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/subjects")}
        style={styles.browseButton}
      >
        <Text style={[styles.browseLabel, { color: palette.accentStrong }]}>Browse subjects</Text>
        <Icon name="arrow-right" size={17} color={palette.accentStrong} />
      </Pressable>

      <SectionHeading
        title="Choose what to study"
        detail="Download a question pack now, then use it without a connection."
      />
      <View style={[styles.subjectList, { borderTopColor: palette.line }]}>
        {availableSubjects.slice(0, 2).map((subject) => (
          <SubjectRow
            key={subject.id}
            subject={subject}
            downloaded={downloaded.has(subject.id)}
            downloadEnabled={
              storageReady && isOnline && downloadAccessGranted && !downloadingSubjectId
            }
            onDownload={() => handleDownload(subject)}
            onPractice={() => openPractice(subject.id)}
          />
        ))}
        {availableSubjects.length === 0 ? (
          <View style={styles.emptySubjects}>
            <Text style={[styles.emptySubjectsTitle, { color: palette.text }]}>No subjects yet</Text>
            <Text style={[styles.emptySubjectsDetail, { color: palette.muted }]}>
              Connect and authorize your token to download subjects from the server.
            </Text>
          </View>
        ) : null}
      </View>

      <View style={[styles.continueCard, { backgroundColor: palette.surface }]}>
        <View style={[styles.continueIcon, { backgroundColor: palette.coralSoft }]}>
          <Icon name="file-document-check-outline" size={21} color={palette.coralStrong} />
        </View>
        <View style={styles.continueCopy}>
          <Text style={[styles.continueTitle, { color: palette.text }]}>Pick up with a quick question</Text>
          <Text style={[styles.continueDescription, { color: palette.muted }]}>
            {firstPack
              ? `Continue with ${firstPack.subject.title}. Your answers stay on this device.`
              : "Download a question pack to start practice and review answers offline."}
          </Text>
        </View>
        <ActionButton
          label="Try a question"
          icon="arrow-right"
          variant="outline"
          onPress={() => {
            if (firstPack) openPractice(firstPack.subject.id);
            else router.push("/downloads");
          }}
          style={styles.questionButton}
        />
      </View>
    </AppPage>
  );
}

const styles = StyleSheet.create({
  availability: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 12,
    borderRadius: 15,
  },
  availabilityIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  availabilityCopy: {
    flex: 1,
  },
  availabilityTitle: {
    fontSize: 12,
    fontWeight: "700",
  },
  availabilityDescription: {
    marginTop: 3,
    fontSize: 10,
    lineHeight: 15,
  },
  downloadCta: {
    alignSelf: "flex-start",
    marginTop: 12,
    minHeight: 48,
    paddingHorizontal: 17,
  },
  browseButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 3,
  },
  browseLabel: {
    fontSize: 12,
    fontWeight: "700",
  },
  subjectList: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  emptySubjects: {
    paddingVertical: 20,
  },
  emptySubjectsTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  emptySubjectsDetail: {
    marginTop: 4,
    fontSize: 11,
    lineHeight: 16,
  },
  continueCard: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
    marginTop: 23,
    padding: 14,
    borderRadius: 15,
  },
  continueIcon: {
    width: 39,
    height: 39,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  continueCopy: {
    flex: 1,
    minWidth: 180,
  },
  continueTitle: {
    fontSize: 12,
    fontWeight: "700",
  },
  continueDescription: {
    marginTop: 4,
    fontSize: 10,
    lineHeight: 15,
  },
  questionButton: {
    minHeight: 42,
  },
});
