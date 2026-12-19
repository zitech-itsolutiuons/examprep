import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { ActionButton, AppPage, Icon, PageIntro } from "../../components/app-ui";
import { useStudy } from "../../providers/study-context";

export default function ProgressScreen() {
  const { palette, records } = useStudy();

  return (
    <AppPage>
      <PageIntro
        title="Your progress"
        description="Your answers, results, and practice history stay on this device. No account or internet required."
      />
      <View style={[styles.feature, { backgroundColor: palette.hero }]}>
        <View style={[styles.featureIcon, { backgroundColor: palette.surface }]}>
          <Icon name="file-check-outline" size={22} color={palette.violetInk} />
        </View>
        <View style={styles.featureCopy}>
          <Text style={[styles.featureTitle, { color: palette.text }]}>Every attempt has a place</Text>
          <Text style={[styles.featureDescription, { color: palette.muted }]}>
            Review your answers and explanations, and compare attempts by subject. Results are stored locally and are never uploaded.
          </Text>
        </View>
      </View>

      {records.length ? (
        <View style={styles.history}>
          <View style={styles.historyHeading}>
            <Text style={[styles.historyTitle, { color: palette.text }]}>Your attempts</Text>
            <Text style={[styles.historySaved, { color: palette.muted }]}>Saved on this device</Text>
          </View>
          {records.map((record) => {
            const percentage = Math.round((record.correctCount / record.questionCount) * 100);
            const correct = record.correctCount === record.questionCount;
            const canReview = Boolean(
              record.subjectSnapshot && record.questions && record.selectedAnswers
            );
            const completedAt = record.completedAt
              ? new Date(record.completedAt).toLocaleString()
              : "Earlier attempt";
            return (
              <View key={record.id} style={[styles.record, { borderBottomColor: palette.line }]}>
                <View style={styles.recordSummary}>
                  <View style={[styles.recordIcon, { backgroundColor: palette.accentSoft }]}>
                    <Icon name="book-open-variant" size={19} color={palette.violetInk} />
                  </View>
                  <View style={styles.recordCopy}>
                    <Text style={[styles.recordTitle, { color: palette.text }]}>{record.subjectTitle}</Text>
                    <Text style={[styles.recordDetail, { color: palette.muted }]}>
                      {record.correctCount} of {record.questionCount} correct · {completedAt}
                    </Text>
                  </View>
                  <View style={[styles.resultPill, { backgroundColor: correct ? palette.mint : palette.coralSoft }]}>
                    <Text style={{ color: correct ? palette.mintStrong : palette.coralStrong, fontSize: 9, fontWeight: "700" }}>
                      {correct ? "All correct" : "Review"}
                    </Text>
                  </View>
                  <Text style={[styles.score, { color: palette.text }]}>{percentage}%</Text>
                </View>
                {canReview ? (
                  <ActionButton
                    label="Review this attempt"
                    icon="arrow-right"
                    variant="outline"
                    onPress={() =>
                      router.push({
                        pathname: "/practice/[subjectId]",
                        params: { subjectId: record.subjectId, attemptId: String(record.id) },
                      })
                    }
                    style={styles.reviewButton}
                  />
                ) : (
                  <Text style={[styles.unavailableNote, { color: palette.muted }]}>
                    Score only · answer details were not saved for this older attempt
                  </Text>
                )}
              </View>
            );
          })}
          <Text style={[styles.historyNote, { color: palette.muted }]}>
            Practice results are stored locally and are never uploaded.
          </Text>
        </View>
      ) : (
        <View style={styles.emptyState}>
          <View style={[styles.emptyIcon, { backgroundColor: palette.accentSoft }]}>
            <Icon name="history" size={24} color={palette.accentStrong} />
          </View>
          <Text style={[styles.emptyTitle, { color: palette.text }]}>No local practice yet</Text>
          <Text style={[styles.emptyDescription, { color: palette.muted }]}>
            Complete a practice set to save its answers and revisit the full review here.
          </Text>
          <ActionButton
            label="Choose a subject"
            icon="arrow-right"
            onPress={() => router.push("/subjects")}
          />
        </View>
      )}
    </AppPage>
  );
}

const styles = StyleSheet.create({
  feature: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 16,
    borderRadius: 16,
  },
  featureIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
  },
  featureCopy: {
    flex: 1,
  },
  featureTitle: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: "700",
  },
  featureDescription: {
    marginTop: 6,
    fontSize: 11,
    lineHeight: 17,
  },
  history: {
    marginTop: 26,
  },
  historyHeading: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 8,
  },
  historyTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  historySaved: {
    fontSize: 9,
  },
  record: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  recordSummary: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  recordIcon: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
  },
  recordCopy: {
    flex: 1,
    minWidth: 0,
  },
  recordTitle: {
    fontSize: 10,
    fontWeight: "700",
  },
  recordDetail: {
    marginTop: 3,
    fontSize: 8,
  },
  resultPill: {
    paddingVertical: 5,
    paddingHorizontal: 7,
    borderRadius: 8,
  },
  score: {
    minWidth: 34,
    fontSize: 10,
    fontWeight: "700",
    textAlign: "right",
  },
  reviewButton: {
    minHeight: 42,
    alignSelf: "stretch",
    marginTop: 10,
  },
  unavailableNote: {
    marginTop: 8,
    fontSize: 9,
    lineHeight: 14,
  },
  historyNote: {
    marginTop: 10,
    fontSize: 9,
    lineHeight: 14,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 44,
    paddingHorizontal: 14,
  },
  emptyIcon: {
    width: 50,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
  },
  emptyTitle: {
    marginTop: 15,
    fontSize: 16,
    fontWeight: "700",
  },
  emptyDescription: {
    marginTop: 6,
    marginBottom: 17,
    fontSize: 11,
    lineHeight: 17,
    textAlign: "center",
  },
});
