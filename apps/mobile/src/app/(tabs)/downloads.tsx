import { router } from "expo-router";
import { useRef, type ElementRef } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { ActionButton, AppPage, Icon, PageIntro, SectionHeading, SubjectRow } from "../../components/app-ui";
import { getHttpUrl } from "../../lib/study-data";
import { useStudy } from "../../providers/study-context";

export default function DownloadsScreen() {
  const serverLinkInputRef = useRef<ElementRef<typeof TextInput>>(null);
  const {
    palette,
    isOnline,
    storageReady,
    downloaded,
    downloadedPacks,
    availableSubjects,
    downloadingSubjectId,
    serverUrl,
    token,
    tokenError,
    downloadAccessGranted,
    isAuthorizing,
    setServerUrl,
    setToken,
    toggleConnection,
    authorizeToken,
    downloadSubject,
  } = useStudy();
  const safeUrl = getHttpUrl(serverUrl);
  const downloadableSubjects = downloadAccessGranted
    ? availableSubjects.filter((subject) => !downloaded.has(subject.id))
    : [];
  const savedPacks = Object.values(downloadedPacks);

  return (
    <AppPage>
      <PageIntro
        title="Download question packs"
        description="Connect to your ExamPrep website and save questions for offline study."
      />

      <View style={[styles.setupCard, { backgroundColor: palette.surface, borderColor: palette.line }]}>
        <View style={styles.cardHeading}>
          <View style={[styles.downloadIcon, { backgroundColor: palette.accentSoft }]}>
            <Icon name="download-outline" size={22} color={palette.accentStrong} />
          </View>
          <View style={styles.cardHeadingCopy}>
            <Text style={[styles.cardTitle, { color: palette.text }]}>Download access</Text>
            <Text style={[styles.cardDescription, { color: palette.muted }]}>
              Connect with your website link and admin-issued token.
            </Text>
          </View>
        </View>

        <View style={[styles.connectionRow, { borderTopColor: palette.line }]}>
          <View style={styles.connectionStatus}>
            <Icon
              name={isOnline ? "wifi" : "cloud-off-outline"}
              size={16}
              color={isOnline ? palette.mintStrong : palette.muted}
            />
            <Text style={[styles.connectionLabel, { color: isOnline ? palette.mintStrong : palette.muted }]}>
              {isOnline ? "Connected for downloads only" : "Offline — connect only when downloading"}
            </Text>
          </View>
          <ActionButton
            label={isOnline ? "Disconnect" : "Connect to download"}
            onPress={toggleConnection}
            variant="outline"
            style={styles.connectionButton}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: palette.text }]}>Server link</Text>
          <TextInput
            ref={serverLinkInputRef}
            accessibilityLabel="Server link"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            onChangeText={setServerUrl}
            placeholder="https://your-examprep-site.com"
            placeholderTextColor={palette.muted}
            returnKeyType="next"
            selectTextOnFocus
            style={[
              styles.textInput,
              {
                backgroundColor: palette.input,
                borderColor: serverUrl && !safeUrl ? palette.coralStrong : palette.line,
                color: palette.text,
              },
            ]}
            value={serverUrl}
          />
          <ActionButton
            label="Use another server link"
            variant="text"
            onPress={() => serverLinkInputRef.current?.focus()}
            style={styles.customServerButton}
          />
          {!safeUrl ? (
            <Text style={[styles.invalidUrl, { color: palette.coralStrong }]}>
              {serverUrl ? "Enter a valid http or https website URL." : "Use the public HTTPS address when it is available."}
            </Text>
          ) : null}
          <Text style={[styles.fieldHelp, { color: palette.muted }]}>
            The hosted ExamPrep server is prefilled. Production downloads require HTTPS.
          </Text>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: palette.text }]}>Download token</Text>
          <TextInput
            accessibilityLabel="Download token"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={12}
            onChangeText={(value) =>
              setToken(value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 12))
            }
            placeholder="Enter the code issued by your admin"
            placeholderTextColor={palette.muted}
            returnKeyType="done"
            style={[
              styles.textInput,
              {
                backgroundColor: palette.input,
                borderColor: tokenError ? palette.coralStrong : palette.line,
                color: palette.text,
              },
            ]}
            value={token}
          />
          {tokenError ? (
            <Text accessibilityRole="alert" style={[styles.fieldError, { color: palette.coralStrong }]}>
              {tokenError}
            </Text>
          ) : (
            <Text style={[styles.fieldHelp, { color: palette.muted }]}>
              An administrator issues this token. It is saved on this device after authorization.
            </Text>
          )}
          <ActionButton
            label={
              isAuthorizing
                ? "Checking token..."
                : downloadAccessGranted
                  ? "Token authorized"
                  : "Authorize token"
            }
            icon="key-outline"
            onPress={() => void authorizeToken()}
            disabled={!storageReady || !isOnline || !token.trim() || !safeUrl || isAuthorizing}
            style={styles.authorizeButton}
          />
        </View>

      </View>

      {downloadAccessGranted ? (
        <View>
          <SectionHeading title="Choose a pack to download" detail="Available for your download token." />
          <View style={[styles.subjectList, { borderTopColor: palette.line }]}>
            {downloadableSubjects.map((subject) => (
              <SubjectRow
                key={subject.id}
                subject={subject}
                downloaded={false}
                downloadEnabled={storageReady && isOnline && !downloadingSubjectId}
                downloading={downloadingSubjectId === subject.id}
                showPractice={false}
                onDownload={() => void downloadSubject(subject)}
              />
            ))}
            {downloadableSubjects.length === 0 ? (
              <View style={styles.emptyList}>
                <Text style={[styles.emptyListTitle, { color: palette.text }]}>
                  {availableSubjects.length === 0 ? "No subjects yet" : "All subjects downloaded"}
                </Text>
                <Text style={[styles.emptyListDetail, { color: palette.muted }]}>
                  {availableSubjects.length === 0
                    ? "This token has no subjects available from the server."
                    : "All available subjects are saved on this device."}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      ) : null}

      {savedPacks.length ? (
        <View style={styles.downloadedSection}>
          <SectionHeading
            title="Downloaded questions"
            detail={`${savedPacks.length} question ${savedPacks.length === 1 ? "pack" : "packs"} saved on this device.`}
          />
          {savedPacks.map((pack) => (
            <View key={pack.subject.id} style={styles.savedPack}>
              <View style={styles.savedPackHeading}>
                <Text style={[styles.savedPackTitle, { color: palette.text }]}>{pack.subject.title}</Text>
                <Text style={[styles.savedPackMeta, { color: palette.muted }]}>
                  {pack.questions.length} {pack.questions.length === 1 ? "question" : "questions"}
                </Text>
              </View>
            </View>
          ))}
          <ActionButton
            label="Choose a subject to practice"
            icon="arrow-right"
            onPress={() => router.push("/subjects")}
            style={styles.practiceButton}
          />
        </View>
      ) : null}
    </AppPage>
  );
}

const styles = StyleSheet.create({
  setupCard: {
    gap: 18,
    padding: 15,
    borderWidth: 1,
    borderRadius: 17,
  },
  cardHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  downloadIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
  },
  cardHeadingCopy: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: -0.25,
  },
  cardDescription: {
    marginTop: 3,
    fontSize: 10,
    lineHeight: 15,
  },
  connectionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 9,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  connectionStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
    minWidth: 160,
  },
  connectionLabel: {
    flex: 1,
    fontSize: 10,
    fontWeight: "600",
  },
  connectionButton: {
    minHeight: 42,
    paddingHorizontal: 10,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: "700",
  },
  textInput: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 11,
    fontSize: 12,
  },
  customServerButton: {
    alignSelf: "flex-start",
    minHeight: 40,
    paddingHorizontal: 0,
  },
  invalidUrl: {
    fontSize: 10,
    lineHeight: 15,
  },
  fieldHelp: {
    fontSize: 10,
    lineHeight: 15,
  },
  fieldError: {
    fontSize: 10,
    lineHeight: 15,
  },
  authorizeButton: {
    alignSelf: "flex-start",
    minHeight: 48,
    marginTop: 2,
    paddingHorizontal: 15,
  },
  subjectList: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  emptyList: {
    paddingVertical: 18,
  },
  emptyListTitle: {
    fontSize: 11,
    fontWeight: "700",
  },
  emptyListDetail: {
    marginTop: 4,
    fontSize: 10,
    lineHeight: 16,
  },
  downloadedSection: {
    marginTop: 2,
  },
  savedPack: {
    marginTop: 8,
  },
  savedPackHeading: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 10,
    paddingBottom: 8,
  },
  savedPackTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
  },
  savedPackMeta: {
    fontSize: 10,
  },
  practiceButton: {
    alignSelf: "stretch",
    marginTop: 12,
  },
});
