import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { AppPage, PageIntro, SectionHeading, SubjectRow } from "../../components/app-ui";
import { useStudy } from "../../providers/study-context";

export default function SubjectsScreen() {
  const {
    palette,
    isOnline,
    storageReady,
    downloadingSubjectId,
    downloadAccessGranted,
    downloaded,
    availableSubjects,
    downloadSubject,
    removeDownloadedPack,
  } = useStudy();

  return (
    <AppPage>
      <PageIntro
        title="Your subjects"
        description="Choose a pack to practice. Once saved, questions are ready to use offline."
      />
      <SectionHeading
        title="Available subjects"
        detail="Connect and authorize a token to load question packs from your ExamPrep website."
      />
      <View style={[styles.subjectList, { borderTopColor: palette.line }]}>
        {availableSubjects.map((subject) => (
          <SubjectRow
            key={subject.id}
            subject={subject}
            downloaded={downloaded.has(subject.id)}
            downloadEnabled={
              storageReady && isOnline && downloadAccessGranted && !downloadingSubjectId
            }
            onDownload={() =>
              downloaded.has(subject.id)
                ? void removeDownloadedPack(subject.id)
                : void downloadSubject(subject)
            }
            onPractice={() =>
              router.push({ pathname: "/practice/[subjectId]", params: { subjectId: subject.id } })
            }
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
    </AppPage>
  );
}

const styles = StyleSheet.create({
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
});
