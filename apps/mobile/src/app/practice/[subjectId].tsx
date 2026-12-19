import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ActionButton, AppPage, Icon, PageIntro } from "../../components/app-ui";
import type { PracticeQuestion } from "../../lib/study-data";
import { useStudy } from "../../providers/study-context";

export default function PracticeScreen() {
  const { subjectId: rawSubjectId, attemptId } = useLocalSearchParams<{
    subjectId: string;
    attemptId?: string;
  }>();
  const { palette, theme, storageReady, downloadedPacks, records, savePractice } = useStudy();
  const savedAttempt = attemptId
    ? records.find((record) => String(record.id) === attemptId)
    : undefined;
  const savedAttemptAvailable = Boolean(
    savedAttempt?.subjectSnapshot && savedAttempt.questions && savedAttempt.selectedAnswers
  );
  const pack = downloadedPacks[rawSubjectId];
  const subject = savedAttempt?.subjectSnapshot ?? pack?.subject;
  const questions = savedAttempt?.questions ?? pack?.questions ?? [];
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string[]>>({});
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [attemptSaved, setAttemptSaved] = useState(false);
  const [isQuestionPickerOpen, setIsQuestionPickerOpen] = useState(false);
  const attemptSavePromise = useRef<Promise<void> | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState((subject?.duration ?? 30) * 60);
  const question = questions[questionIndex];
  const selectedOptionIds = question ? selectedAnswers[question.id] ?? [] : [];
  const answeredCount = questions.reduce(
    (count, item) => count + (selectedAnswers[item.id]?.length ? 1 : 0),
    0
  );
  const unansweredCount = questions.length - answeredCount;

  useEffect(() => {
    if (hasSubmitted || secondsRemaining === 0) return;
    const timer = setTimeout(() => setSecondsRemaining((value) => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [hasSubmitted, secondsRemaining]);

  useEffect(() => {
    setQuestionIndex(0);
    setSelectedAnswers(savedAttempt?.selectedAnswers ?? {});
    setHasSubmitted(savedAttemptAvailable);
    setIsFinishing(false);
    setAttemptSaved(savedAttemptAvailable);
    attemptSavePromise.current = null;
    setIsQuestionPickerOpen(false);
    setSecondsRemaining((subject?.duration ?? 30) * 60);
  }, [
    rawSubjectId,
    subject?.duration,
    attemptId,
    savedAttempt?.id,
    savedAttempt?.selectedAnswers,
    savedAttemptAvailable,
  ]);

  const isQuestionCorrect = (item: PracticeQuestion) => {
    const selected = selectedAnswers[item.id] ?? [];
    const correct = item.options.filter((option) => option.isCorrect).map((option) => option.id);
    return selected.length === correct.length && correct.every((id) => selected.includes(id));
  };
  const isQuestionAnswered = (item: PracticeQuestion) => Boolean(selectedAnswers[item.id]?.length);
  const correctCount = questions.filter(isQuestionCorrect).length;

  if (!storageReady) {
    return (
      <AppPage includeBottomInset>
        <PageIntro
          title="Loading your library"
          description="Your saved question packs are being opened on this device."
        />
      </AppPage>
    );
  }

  if (attemptId && !savedAttemptAvailable) {
    return (
      <AppPage includeBottomInset>
        <PageIntro
          title="Attempt review unavailable"
          description="This older attempt only has a saved score. New attempts keep their questions and answers on this device so you can review them later."
        />
        <ActionButton
          label="Back to attempts"
          icon="arrow-left"
          variant="outline"
          onPress={() => router.replace("/progress")}
        />
      </AppPage>
    );
  }

  if ((!pack && !savedAttemptAvailable) || !subject || questions.length === 0 || !question) {
    return (
      <AppPage includeBottomInset>
        <PageIntro
          title="Not available offline"
          description="Download this subject pack while connected, then return here to practice without internet."
        />
        <ActionButton
          label="Download resources"
          icon="download-outline"
          onPress={() => router.push("/downloads")}
        />
      </AppPage>
    );
  }

  const formattedTime = `${String(Math.floor(secondsRemaining / 60)).padStart(2, "0")}:${String(
    secondsRemaining % 60
  ).padStart(2, "0")}`;
  const progress = `${Math.round(((questionIndex + 1) / questions.length) * 100)}%`;
  const questionAnswered = isQuestionAnswered(question);
  const questionCorrect = questionAnswered && isQuestionCorrect(question);
  const questionResult = questionAnswered ? (questionCorrect ? "correct" : "incorrect") : "unanswered";
  const questionResultColor =
    questionResult === "correct"
      ? palette.mintStrong
      : questionResult === "incorrect"
        ? palette.coralStrong
        : palette.muted;
  const questionResultIcon =
    questionResult === "correct"
      ? "check-circle-outline"
      : questionResult === "incorrect"
        ? "alert-circle-outline"
        : "minus-circle-outline";
  const questionResultLabel =
    questionResult === "correct"
      ? "Correct"
      : questionResult === "incorrect"
        ? "Incorrect"
        : "Unanswered";
  const incorrectCount = answeredCount - correctCount;
  const scorePercent = Math.round((correctCount / questions.length) * 100);

  function selectOption(optionId: string) {
    if (hasSubmitted) return;
    if (question.type !== "MULTIPLE_CHOICE") {
      setSelectedAnswers((current) => ({ ...current, [question.id]: [optionId] }));
      return;
    }
    setSelectedAnswers((current) => {
      const selected = current[question.id] ?? [];
      const next = selected.includes(optionId)
        ? selected.filter((id) => id !== optionId)
        : [...selected, optionId];
      return { ...current, [question.id]: next };
    });
  }

  function moveToQuestion(index: number) {
    setQuestionIndex(Math.max(0, Math.min(index, questions.length - 1)));
  }

  function submitAnswers() {
    setHasSubmitted(true);
    setQuestionIndex(0);
    if (savedAttemptAvailable || attemptSaved || attemptSavePromise.current) return;
    attemptSavePromise.current = savePractice(subject, questions, selectedAnswers, correctCount)
      .then(() => setAttemptSaved(true))
      .finally(() => {
        attemptSavePromise.current = null;
      });
  }

  async function finishPractice() {
    if (isFinishing) return;
    setIsFinishing(true);
    if (!savedAttemptAvailable && !attemptSaved) {
      await (attemptSavePromise.current ??
        savePractice(subject, questions, selectedAnswers, correctCount));
      setAttemptSaved(true);
    }
    router.replace("/progress");
  }

  function reviewNext() {
    if (questionIndex < questions.length - 1) {
      moveToQuestion(questionIndex + 1);
      return;
    }
    void finishPractice();
  }

  return (
    <AppPage includeBottomInset>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to subjects"
        onPress={() => router.back()}
        style={styles.backButton}
      >
        <Icon name="arrow-left" size={18} color={palette.accentStrong} />
        <Text style={[styles.backLabel, { color: palette.accentStrong }]}>Back to subjects</Text>
      </Pressable>
      <View style={styles.practiceHeading}>
        <View style={styles.practiceTitleBlock}>
          <Text style={[styles.eyebrow, { color: palette.accentStrong }]}>
            {hasSubmitted ? "ANSWER REVIEW" : "OFFLINE PRACTICE"}
          </Text>
          <Text style={[styles.title, { color: palette.text }]}>{subject.title}</Text>
          <Text style={[styles.subtitle, { color: palette.muted }]}>
            {hasSubmitted
              ? `Review ${questionIndex + 1} of ${questions.length} · ${correctCount} correct`
              : `Question ${questionIndex + 1} of ${questions.length} · ${answeredCount} answered`}
          </Text>
        </View>
        <View style={[styles.timer, { backgroundColor: palette.surface }]}>
          <Icon name="timer-outline" size={16} color={palette.accentStrong} />
          <Text style={[styles.timerText, { color: palette.text }]}>{formattedTime}</Text>
        </View>
      </View>
      <View style={[styles.progressTrack, { backgroundColor: palette.line }]}>
        <View style={[styles.progressFill, { backgroundColor: palette.accentStrong, width: progress }]} />
      </View>
      {hasSubmitted ? (
        <View style={[styles.scoreSummary, { backgroundColor: palette.hero }]}>
          <Text style={[styles.scoreTitle, { color: palette.text }]}>Practice complete</Text>
          <Text style={[styles.scoreValue, { color: palette.accentStrong }]}>
            {correctCount} of {questions.length} correct
          </Text>
          <Text style={[styles.scoreDetail, { color: palette.muted }]}>
            Score {scorePercent}% · Pass mark {subject.passMark}%
          </Text>
        </View>
      ) : null}
      <View style={[styles.questionPanel, { backgroundColor: palette.surface }]}>
        <View style={styles.questionLabel}>
          <View style={[styles.questionNumber, { backgroundColor: palette.accentSoft }]}>
            <Text style={[styles.questionNumberText, { color: palette.accentStrong }]}>
              {questionIndex + 1}
            </Text>
          </View>
          <Text style={[styles.questionType, { color: palette.muted }]}>
            {question.type.replace("_", " ")}
          </Text>
        </View>
        <Text style={[styles.questionText, { color: palette.text }]}>{question.text}</Text>
        {question.type === "MULTIPLE_CHOICE" ? (
          <Text style={[styles.multiSelectHint, { color: palette.muted }]}>Select all that apply.</Text>
        ) : null}
        {hasSubmitted ? (
          <View
            style={[
              styles.reviewStatus,
              {
                backgroundColor:
                  questionResult === "correct"
                    ? palette.mint
                    : questionResult === "incorrect"
                      ? palette.coralSoft
                      : palette.surfaceRaised,
              },
            ]}
          >
            <Icon name={questionResultIcon} size={18} color={questionResultColor} />
            <Text style={[styles.reviewTitle, { color: questionResultColor }]}>{questionResultLabel}</Text>
          </View>
        ) : null}
        {hasSubmitted ? (
          <View style={styles.answerList}>
            {question.options.map((option, index) => {
              const selected = selectedOptionIds.includes(option.id);
              const isCorrectOption = option.isCorrect;
              const backgroundColor = isCorrectOption
                ? palette.mint
                : selected
                  ? palette.coralSoft
                  : palette.surface;
              const labelColor = isCorrectOption ? palette.mintStrong : palette.coralStrong;
              const optionStatus = isCorrectOption
                ? selected
                  ? "Your answer · Correct"
                  : "Correct answer"
                : selected
                  ? "Your answer"
                  : null;
              return (
                <View
                  key={option.id}
                  style={[
                    styles.answerOption,
                    styles.reviewOption,
                    {
                      backgroundColor,
                      borderColor: isCorrectOption
                        ? palette.mintStrong
                        : selected
                          ? palette.coralStrong
                          : palette.line,
                    },
                  ]}
                >
                  <View style={[styles.answerLetter, { backgroundColor: palette.canvas }]}>
                    <Text style={[styles.answerLetterText, { color: palette.muted }]}>
                      {String.fromCharCode(65 + index)}
                    </Text>
                  </View>
                  <View style={styles.reviewOptionCopy}>
                    <Text style={[styles.answerText, { color: palette.text }]}>{option.text}</Text>
                    {optionStatus ? (
                      <Text style={[styles.answerStatus, { color: labelColor }]}>{optionStatus}</Text>
                    ) : null}
                  </View>
                  {isCorrectOption ? (
                    <Icon name="check-circle-outline" size={18} color={palette.mintStrong} />
                  ) : selected ? (
                    <Icon name="close-circle-outline" size={18} color={palette.coralStrong} />
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : (
          <>
            <View style={styles.answerList}>
              {question.options.map((option, index) => {
                const selected = selectedOptionIds.includes(option.id);
                return (
                  <Pressable
                    accessibilityRole={question.type === "MULTIPLE_CHOICE" ? "checkbox" : "radio"}
                    accessibilityState={{ checked: selected }}
                    key={option.id}
                    onPress={() => selectOption(option.id)}
                    style={[
                      styles.answerOption,
                      {
                        backgroundColor: selected ? palette.accentSoft : palette.surface,
                        borderColor: selected ? palette.accentStrong : palette.line,
                      },
                    ]}
                  >
                    <View style={[styles.answerLetter, { backgroundColor: palette.canvas }]}>
                      <Text style={[styles.answerLetterText, { color: palette.muted }]}>
                        {String.fromCharCode(65 + index)}
                      </Text>
                    </View>
                    <Text style={[styles.answerText, { color: palette.text }]}>{option.text}</Text>
                    {selected ? <Icon name="check" size={18} color={palette.accentStrong} /> : null}
                  </Pressable>
                );
              })}
            </View>
            <Text style={[styles.questionHint, { color: palette.muted }]}>
              Answers and results stay on this device. Correct answers appear after you submit the full set.
            </Text>
            <View style={styles.navigation}>
              <ActionButton
                label="Prev"
                accessibilityLabel="Previous question"
                icon="arrow-left"
                variant="outline"
                onPress={() => moveToQuestion(questionIndex - 1)}
                disabled={questionIndex === 0}
                style={styles.navigationButton}
              />
              <ActionButton
                label="Jump"
                accessibilityLabel="Jump to a question"
                icon="view-grid-outline"
                variant="outline"
                onPress={() => setIsQuestionPickerOpen(true)}
                style={styles.navigationButton}
              />
              {questionIndex < questions.length - 1 ? (
                <ActionButton
                  label="Next"
                  accessibilityLabel="Next question"
                  icon="arrow-right"
                  onPress={() => moveToQuestion(questionIndex + 1)}
                  style={styles.navigationButton}
                />
              ) : (
                <ActionButton
                  label="Submit"
                  accessibilityLabel="Submit answers"
                  icon="check"
                  onPress={submitAnswers}
                  style={styles.navigationButton}
                />
              )}
            </View>
            {questionIndex === questions.length - 1 ? (
              <Text style={[styles.submitHint, { color: palette.muted }]}>
                {unansweredCount
                  ? `${unansweredCount} unanswered. Submit when you are ready to review.`
                  : "All questions answered. Submit to review your corrections."}
              </Text>
            ) : null}
          </>
        )}
        {hasSubmitted ? (
          <View style={styles.review}>
            <View style={styles.explanationSection}>
              <Text style={[styles.explanationTitle, { color: palette.accentStrong }]}>Explanation</Text>
              <Text style={[styles.reviewExplanation, { color: palette.text }]}>
                {question.explanation || "No explanation was provided for this question."}
              </Text>
            </View>
            <View style={[styles.navigation, styles.reviewNavigation]}>
              <ActionButton
                label="Prev"
                accessibilityLabel="Previous review question"
                icon="arrow-left"
                variant="outline"
                onPress={() => moveToQuestion(questionIndex - 1)}
                disabled={questionIndex === 0}
                style={styles.reviewNavigationButton}
              />
              <ActionButton
                label="Jump"
                accessibilityLabel="Jump to a question"
                icon="view-grid-outline"
                variant="outline"
                onPress={() => setIsQuestionPickerOpen(true)}
                style={styles.reviewNavigationButton}
              />
              <ActionButton
                label={questionIndex === questions.length - 1 ? "Finish" : "Next"}
                accessibilityLabel={
                  questionIndex === questions.length - 1 ? "Finish practice" : "Next review question"
                }
                icon={questionIndex === questions.length - 1 ? "check" : "arrow-right"}
                onPress={reviewNext}
                disabled={questionIndex === questions.length - 1 && isFinishing}
                style={styles.reviewNavigationButton}
              />
            </View>
          </View>
        ) : null}
      </View>
      <Modal
        visible={isQuestionPickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsQuestionPickerOpen(false)}
      >
        <View style={styles.pickerOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close question picker"
            onPress={() => setIsQuestionPickerOpen(false)}
            style={styles.pickerScrim}
          />
          <View
            accessibilityViewIsModal
            style={[
              styles.pickerSheet,
              { backgroundColor: palette.surface, borderColor: palette.line },
            ]}
          >
            <View style={styles.pickerHeader}>
              <View style={styles.pickerHeadingCopy}>
                <Text style={[styles.pickerTitle, { color: palette.text }]}>Jump to question</Text>
                <Text style={[styles.pickerSubtitle, { color: palette.muted }]}>
                  {hasSubmitted
                    ? `${correctCount} correct · ${incorrectCount} incorrect · ${unansweredCount} unanswered`
                    : `${answeredCount} of ${questions.length} answered`}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close question picker"
                onPress={() => setIsQuestionPickerOpen(false)}
                style={[styles.pickerCloseButton, { backgroundColor: palette.surfaceRaised }]}
              >
                <Icon name="close" size={18} color={palette.muted} />
              </Pressable>
            </View>
            <View style={styles.pickerLegend}>
              <PickerLegendItem color={palette.accentStrong} label="Current" labelColor={palette.muted} />
              {hasSubmitted ? (
                <>
                  <PickerLegendItem color={palette.mintStrong} label="Correct" labelColor={palette.muted} />
                  <PickerLegendItem color={palette.coralStrong} label="Incorrect" labelColor={palette.muted} />
                  <PickerLegendItem color={palette.muted} label="Unanswered" labelColor={palette.muted} />
                </>
              ) : (
                <>
                  <PickerLegendItem color={palette.mintStrong} label="Answered" labelColor={palette.muted} />
                  <PickerLegendItem color={palette.muted} label="Unanswered" labelColor={palette.muted} />
                </>
              )}
            </View>
            <ScrollView
              style={styles.pickerScroll}
              contentContainerStyle={styles.pickerGrid}
              showsVerticalScrollIndicator={false}
            >
              {questions.map((item, index) => {
                const isCurrent = index === questionIndex;
                const isAnswered = isQuestionAnswered(item);
                const isCorrect = isAnswered && isQuestionCorrect(item);
                const questionStatus = hasSubmitted
                  ? !isAnswered
                    ? "unanswered"
                    : isCorrect
                      ? "correct"
                      : "incorrect"
                  : isAnswered
                    ? "answered"
                    : "unanswered";
                const statusColor =
                  questionStatus === "correct" || questionStatus === "answered"
                    ? palette.mintStrong
                    : questionStatus === "incorrect"
                      ? palette.coralStrong
                      : palette.muted;
                const backgroundColor = isCurrent
                  ? palette.accentStrong
                  : questionStatus === "correct" || questionStatus === "answered"
                    ? palette.mint
                    : questionStatus === "incorrect"
                      ? palette.coralSoft
                      : palette.surface;
                const textColor = isCurrent
                  ? theme === "dark"
                    ? "#211B3F"
                    : "#FFFFFF"
                  : statusColor;
                const statusIcon =
                  questionStatus === "correct" || questionStatus === "answered"
                    ? "check"
                    : questionStatus === "incorrect"
                      ? "close"
                      : hasSubmitted
                        ? "minus-circle-outline"
                        : null;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Question ${index + 1}, ${questionStatus}${isCurrent ? ", current" : ""}`}
                    accessibilityState={{ selected: isCurrent }}
                    onPress={() => {
                      moveToQuestion(index);
                      setIsQuestionPickerOpen(false);
                    }}
                    style={[
                      styles.pickerQuestion,
                      {
                        backgroundColor,
                        borderColor: isCurrent ? palette.accentStrong : palette.line,
                      },
                    ]}
                  >
                    <Text style={[styles.pickerQuestionNumber, { color: textColor }]}>
                      {index + 1}
                    </Text>
                    {statusIcon ? (
                      <View style={[styles.pickerQuestionMarker, { backgroundColor: palette.surface }]}>
                        <Icon name={statusIcon} size={10} color={statusColor} />
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </AppPage>
  );
}

function PickerLegendItem({
  color,
  label,
  labelColor,
}: {
  color: string;
  label: string;
  labelColor: string;
}) {
  return (
    <View style={styles.pickerLegendItem}>
      <View style={[styles.pickerLegendMark, { backgroundColor: color }]} />
      <Text style={[styles.pickerLegendLabel, { color: labelColor }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 7,
  },
  backLabel: {
    fontSize: 11,
    fontWeight: "700",
  },
  practiceHeading: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 8,
  },
  practiceTitleBlock: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
  },
  title: {
    marginTop: 6,
    fontSize: 24,
    lineHeight: 29,
    fontWeight: "700",
    letterSpacing: -0.75,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 10,
  },
  timer: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  timerText: {
    fontSize: 11,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  progressTrack: {
    height: 4,
    overflow: "hidden",
    marginTop: 16,
    borderRadius: 4,
  },
  progressFill: {
    height: "100%",
  },
  questionPanel: {
    marginTop: 16,
    padding: 15,
    borderRadius: 16,
  },
  questionLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  questionNumber: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
  },
  questionNumberText: {
    fontSize: 11,
    fontWeight: "700",
  },
  questionType: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.7,
  },
  questionText: {
    marginTop: 14,
    marginBottom: 14,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "700",
  },
  multiSelectHint: {
    marginTop: -7,
    marginBottom: 12,
    fontSize: 10,
  },
  answerList: {
    gap: 8,
  },
  answerOption: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 11,
  },
  answerLetter: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
  },
  answerLetterText: {
    fontSize: 10,
    fontWeight: "700",
  },
  answerText: {
    flex: 1,
    fontSize: 11,
  },
  questionHint: {
    marginTop: 14,
    fontSize: 9,
    lineHeight: 14,
  },
  navigation: {
    flexDirection: "row",
    gap: 8,
    marginTop: 16,
  },
  navigationButton: {
    minWidth: 0,
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 5,
    gap: 4,
  },
  reviewNavigation: {
    alignSelf: "stretch",
    justifyContent: "space-between",
    gap: 0,
  },
  reviewNavigationButton: {
    flex: 0,
    minWidth: 72,
    minHeight: 48,
    paddingHorizontal: 5,
    gap: 4,
  },
  submitHint: {
    marginTop: 9,
    fontSize: 10,
    lineHeight: 15,
  },
  scoreSummary: {
    marginTop: 14,
    padding: 14,
    borderRadius: 14,
  },
  scoreTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  scoreValue: {
    marginTop: 4,
    fontSize: 20,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  scoreDetail: {
    marginTop: 3,
    fontSize: 10,
  },
  review: {
    alignItems: "flex-start",
    width: "100%",
  },
  reviewStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    alignSelf: "flex-start",
    marginBottom: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  reviewTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  reviewOption: {
    width: "100%",
  },
  reviewOptionCopy: {
    flex: 1,
    gap: 3,
  },
  answerStatus: {
    fontSize: 9,
    fontWeight: "700",
  },
  reviewExplanation: {
    fontSize: 12,
    lineHeight: 19,
  },
  explanationSection: {
    marginTop: 18,
    gap: 5,
  },
  explanationTitle: {
    fontSize: 12,
    fontWeight: "700",
  },
  pickerOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  pickerScrim: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(10, 9, 18, 0.58)",
  },
  pickerSheet: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "82%",
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  pickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  pickerHeadingCopy: {
    flex: 1,
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  pickerSubtitle: {
    marginTop: 4,
    fontSize: 11,
  },
  pickerCloseButton: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
  },
  pickerLegend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 16,
    marginBottom: 14,
  },
  pickerLegendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  pickerLegendMark: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  pickerLegendLabel: {
    fontSize: 10,
    fontWeight: "600",
  },
  pickerScroll: {
    flexGrow: 0,
    flexShrink: 1,
    maxHeight: 320,
  },
  pickerGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    paddingBottom: 4,
  },
  pickerQuestion: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 14,
  },
  pickerQuestionNumber: {
    fontSize: 13,
    fontWeight: "700",
  },
  pickerQuestionMarker: {
    position: "absolute",
    top: -3,
    right: -3,
    width: 17,
    height: 17,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
  },
});
