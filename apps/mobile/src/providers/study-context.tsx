import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type PropsWithChildren,
  type SetStateAction,
} from "react";
import {
  getHttpUrl,
  palettes,
  type DownloadedPack,
  type Palette,
  type PracticeQuestion,
  type PracticeRecord,
  type Subject,
  type SubjectId,
  type ThemeMode,
} from "../lib/study-data";

const LIBRARY_KEY = "examprep.offline-library.v1";
const DOWNLOAD_TOKEN_KEY = "examprep.download-token.v1";
const PROFILE_KEY = "examprep.profile.v1";
const ONBOARDING_KEY = "examprep.onboarding-complete.v1";
const DEVICE_ID_KEY = "examprep.device-id.v1";
const REQUEST_TIMEOUT_MS = 15_000;
const DEFAULT_SERVER_URL = "https://examsprep-zed.vercel.app";
const DEVICE_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type StudyLibrary = {
  packs: Record<SubjectId, DownloadedPack>;
  records: PracticeRecord[];
};

export type LearnerProfile = {
  name: string;
  department: string;
  pictureUri: string;
};

const DEFAULT_PROFILE: LearnerProfile = {
  name: "Amara",
  department: "General studies",
  pictureUri: "",
};

type StudyContextValue = {
  theme: ThemeMode;
  palette: Palette;
  isOnline: boolean;
  isAuthorizing: boolean;
  downloadingSubjectId: SubjectId | null;
  downloaded: Set<SubjectId>;
  downloadedPacks: Record<SubjectId, DownloadedPack>;
  availableSubjects: Subject[];
  serverUrl: string;
  token: string;
  tokenError: string;
  downloadAccessGranted: boolean;
  storageReady: boolean;
  notice: string;
  records: PracticeRecord[];
  profile: LearnerProfile;
  profileReady: boolean;
  profileStored: boolean;
  onboardingComplete: boolean;
  setProfile: Dispatch<SetStateAction<LearnerProfile>>;
  setServerUrl: (value: string) => void;
  setToken: (value: string) => void;
  setNotice: (value: string) => void;
  completeOnboarding: () => Promise<boolean>;
  toggleTheme: () => void;
  toggleConnection: () => Promise<void>;
  authorizeToken: () => Promise<boolean>;
  downloadSubject: (subject: Subject) => Promise<boolean>;
  removeDownloadedPack: (subjectId: SubjectId) => Promise<void>;
  savePractice: (
    subject: Subject,
    questions: PracticeQuestion[],
    selectedAnswers: Record<string, string[]>,
    correctCount: number,
  ) => Promise<void>;
};

const StudyContext = createContext<StudyContextValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseSubject(value: unknown): Subject {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.title !== "string" ||
    typeof value.department !== "string" ||
    typeof value.description !== "string" ||
    typeof value.topics !== "string" ||
    typeof value.duration !== "number" ||
    typeof value.passMark !== "number" ||
    !["violet", "coral", "mint"].includes(String(value.tone))
  ) {
    throw new Error("The website returned an invalid subject.");
  }

  const questionCount = value.questionCount;
  if (questionCount !== undefined && typeof questionCount !== "number") {
    throw new Error("The website returned an invalid question count.");
  }

  return {
    id: value.id,
    title: value.title,
    department: value.department,
    description: value.description,
    topics: value.topics,
    duration: value.duration,
    passMark: value.passMark,
    tone: value.tone as Subject["tone"],
    ...(typeof questionCount === "number" ? { questionCount } : {}),
  };
}

function parsePracticeQuestion(value: unknown): PracticeQuestion {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.text !== "string" ||
    !["SINGLE_CHOICE", "MULTIPLE_CHOICE", "TRUE_FALSE"].includes(String(value.type)) ||
    typeof value.explanation !== "string" ||
    !Array.isArray(value.options)
  ) {
    throw new Error("The website returned an invalid question.");
  }

  const options = value.options.map((option): PracticeQuestion["options"][number] => {
    if (
      !isRecord(option) ||
      typeof option.id !== "string" ||
      typeof option.text !== "string" ||
      typeof option.isCorrect !== "boolean"
    ) {
      throw new Error("The website returned an invalid answer option.");
    }
    return { id: option.id, text: option.text, isCorrect: option.isCorrect };
  });

  if (options.length < 2 || !options.some((option) => option.isCorrect)) {
    throw new Error("A question in this pack is missing valid answer choices.");
  }

  return {
    id: value.id,
    type: value.type as PracticeQuestion["type"],
    text: value.text,
    options,
    explanation: value.explanation,
  };
}

function parseDownloadedPack(value: unknown, downloadedAt = new Date().toISOString()): DownloadedPack {
  if (!isRecord(value) || !Array.isArray(value.questions)) {
    throw new Error("The website returned an invalid question pack.");
  }

  const subject = parseSubject(value.subject);
  const questions = value.questions.map(parsePracticeQuestion);
  if (questions.length === 0) throw new Error("This subject has no questions to download.");

  return { subject, questions, downloadedAt };
}

function parseStoredLibrary(value: unknown): StudyLibrary {
  if (!isRecord(value) || !isRecord(value.packs) || !Array.isArray(value.records)) {
    throw new Error("Saved offline data has an invalid format.");
  }

  const packs: Record<SubjectId, DownloadedPack> = {};
  for (const [subjectId, valuePack] of Object.entries(value.packs)) {
    const pack = parseDownloadedPack(valuePack);
    if (pack.subject.id !== subjectId) throw new Error("Saved offline data has mismatched subjects.");
    packs[subjectId] = pack;
  }

  const records = value.records.map((record): PracticeRecord => {
    if (
      !isRecord(record) ||
      typeof record.id !== "number" ||
      typeof record.subjectId !== "string" ||
      typeof record.subjectTitle !== "string" ||
      typeof record.correctCount !== "number" ||
      typeof record.questionCount !== "number"
    ) {
      throw new Error("Saved practice history has an invalid format.");
    }

    const hasAttemptSnapshot =
      record.completedAt !== undefined ||
      record.subjectSnapshot !== undefined ||
      record.questions !== undefined ||
      record.selectedAnswers !== undefined;
    let completedAt: string | undefined;
    let subjectSnapshot: Subject | undefined;
    let questions: PracticeQuestion[] | undefined;
    let selectedAnswers: Record<string, string[]> | undefined;

    if (hasAttemptSnapshot) {
      if (
        typeof record.completedAt !== "string" ||
        !Number.isFinite(Date.parse(record.completedAt)) ||
        !Array.isArray(record.questions) ||
        !isRecord(record.selectedAnswers)
      ) {
        throw new Error("A saved practice attempt is missing its review details.");
      }

      completedAt = record.completedAt;
      subjectSnapshot = parseSubject(record.subjectSnapshot);
      if (subjectSnapshot.id !== record.subjectId || subjectSnapshot.title !== record.subjectTitle) {
        throw new Error("A saved practice attempt has mismatched subject details.");
      }
      questions = record.questions.map(parsePracticeQuestion);
      if (questions.length !== record.questionCount) {
        throw new Error("A saved practice attempt has an invalid question count.");
      }

      selectedAnswers = {};
      const questionsById = new Map(questions.map((question) => [question.id, question]));
      for (const [questionId, answerIds] of Object.entries(record.selectedAnswers)) {
        if (!Array.isArray(answerIds) || !answerIds.every((answerId) => typeof answerId === "string")) {
          throw new Error("A saved practice attempt has invalid answer details.");
        }
        const question = questionsById.get(questionId);
        if (!question || answerIds.some((answerId) => !question.options.some((option) => option.id === answerId))) {
          throw new Error("A saved practice attempt refers to an unknown question or answer.");
        }
        selectedAnswers[questionId] = answerIds;
      }
    }

    return {
      id: record.id,
      subjectId: record.subjectId,
      subjectTitle: record.subjectTitle,
      correctCount: record.correctCount,
      questionCount: record.questionCount,
      ...(completedAt ? { completedAt } : {}),
      ...(subjectSnapshot ? { subjectSnapshot } : {}),
      ...(questions ? { questions } : {}),
      ...(selectedAnswers ? { selectedAnswers } : {}),
    };
  });

  return { packs, records };
}

async function fetchWithTimeout(url: string, init?: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function readJson(response: Response) {
  try {
    const value: unknown = await response.json();
    if (isRecord(value)) return value;
  } catch {
    throw new Error("The website returned an unreadable response.");
  }
  throw new Error("The website returned an unreadable response.");
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function StudyProvider({ children }: PropsWithChildren) {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [isOnline, setIsOnline] = useState(false);
  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [downloadingSubjectId, setDownloadingSubjectId] = useState<SubjectId | null>(null);
  const [downloadedPacks, setDownloadedPacks] = useState<Record<SubjectId, DownloadedPack>>({});
  const [remoteSubjects, setRemoteSubjects] = useState<Subject[]>([]);
  const [remoteCatalogLoaded, setRemoteCatalogLoaded] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [serverUrl, setServerUrlState] = useState(DEFAULT_SERVER_URL);
  const [token, setTokenState] = useState("");
  const [tokenError, setTokenError] = useState("");
  const [downloadAccessGranted, setDownloadAccessGranted] = useState(false);
  const [notice, setNotice] = useState("");
  const [records, setRecords] = useState<PracticeRecord[]>([]);
  const [profile, setProfile] = useState<LearnerProfile>(DEFAULT_PROFILE);
  const [profileReady, setProfileReady] = useState(false);
  const [profileStored, setProfileStored] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [deviceId, setDeviceId] = useState("");
  const downloadInProgress = useRef(false);
  const palette = palettes[theme];

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(LIBRARY_KEY)
        .then((stored) => {
          if (!active || !stored) return;
          const library = parseStoredLibrary(JSON.parse(stored) as unknown);
          setDownloadedPacks(library.packs);
          setRecords(library.records);
        })
        .catch((error: unknown) => {
          console.error("[offline] failed to load saved study data", error);
          if (active) setNotice("Saved offline data could not be loaded. Downloaded packs may need to be added again.");
        }),
      AsyncStorage.getItem(DOWNLOAD_TOKEN_KEY)
        .then((storedToken) => {
          if (!active || !storedToken) return;
          if (/^[A-Z]{12}$/.test(storedToken)) {
            setTokenState(storedToken);
          } else {
            console.error("[offline] saved download token has an invalid format");
          }
        })
        .catch((error: unknown) => {
          console.error("[offline] failed to load saved download token", error);
          if (active) setNotice("The saved download token could not be loaded. Enter it again.");
        }),
      AsyncStorage.getItem(PROFILE_KEY)
        .then((storedProfile) => {
          if (!active || !storedProfile) return;
          const parsedProfile: unknown = JSON.parse(storedProfile);
          if (
            isRecord(parsedProfile) &&
            typeof parsedProfile.name === "string" &&
            typeof parsedProfile.department === "string" &&
            typeof parsedProfile.pictureUri === "string"
          ) {
            setProfile({
              name: parsedProfile.name,
              department: parsedProfile.department,
              pictureUri: parsedProfile.pictureUri,
            });
            setProfileStored(true);
          }
        })
        .catch((error: unknown) => {
          console.error("[offline] failed to load saved profile", error);
          if (active) setNotice("Your saved profile could not be restored.");
        })
        .finally(() => {
          if (active) setProfileReady(true);
        }),
      AsyncStorage.getItem(DEVICE_ID_KEY)
        .then((storedDeviceId) => {
          if (!active) return;
          if (storedDeviceId && DEVICE_ID_PATTERN.test(storedDeviceId)) {
            setDeviceId(storedDeviceId);
            return;
          }
          const generatedDeviceId = Crypto.randomUUID();
          setDeviceId(generatedDeviceId);
          return AsyncStorage.setItem(DEVICE_ID_KEY, generatedDeviceId);
        })
        .catch((error: unknown) => {
          console.error("[offline] failed to load or create device identifier", error);
          if (active) setNotice("A device identifier could not be created. Download access is unavailable.");
        }),
      AsyncStorage.getItem(ONBOARDING_KEY)
        .then((stored) => {
          if (active && stored === "true") setOnboardingComplete(true);
        })
        .catch((error: unknown) => {
          console.error("[offline] failed to load onboarding state", error);
        }),
    ]).finally(() => {
      if (active) setStorageReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const downloaded = useMemo(() => new Set(Object.keys(downloadedPacks)), [downloadedPacks]);
  const availableSubjects = useMemo(() => {
    const catalog = remoteCatalogLoaded ? remoteSubjects : [];
    const seen = new Set(catalog.map((subject) => subject.id));
    return [
      ...catalog,
      ...Object.values(downloadedPacks)
        .map((pack) => pack.subject)
        .filter((subject) => !seen.has(subject.id)),
    ];
  }, [downloadedPacks, remoteCatalogLoaded, remoteSubjects]);

  async function persistLibrary(
    packs: Record<SubjectId, DownloadedPack>,
    nextRecords: PracticeRecord[]
  ) {
    if (!storageReady) throw new Error("Offline storage is still loading. Try again in a moment.");
    await AsyncStorage.setItem(LIBRARY_KEY, JSON.stringify({ packs, records: nextRecords }));
  }

  function setServerUrl(value: string) {
    setServerUrlState(value);
    setIsOnline(false);
    setDownloadAccessGranted(false);
    setRemoteCatalogLoaded(false);
    setRemoteSubjects([]);
    setTokenError("");
  }

  function setToken(value: string) {
    setTokenState(value);
    setDownloadAccessGranted(false);
    setRemoteCatalogLoaded(false);
    setRemoteSubjects([]);
    setTokenError("");
  }

  async function toggleConnection() {
    if (isOnline) {
      setIsOnline(false);
      setDownloadAccessGranted(false);
      setNotice("Disconnected. Downloaded question packs remain available offline.");
      return;
    }

    const baseUrl = getHttpUrl(serverUrl)?.replace(/\/+$/, "");
    if (!baseUrl) {
      setNotice("Enter a secure HTTPS website address, or a local development address, before connecting.");
      return;
    }

    try {
      const response = await fetchWithTimeout(`${baseUrl}/api/offline/health`);
      if (!response.ok) throw new Error(`The resource website responded with ${response.status}.`);
      setDownloadAccessGranted(false);
      setRemoteCatalogLoaded(false);
      setRemoteSubjects([]);
      setIsOnline(true);
      setNotice("Connected to the resource website. Study activity remains offline.");
    } catch (error) {
      setIsOnline(false);
      setNotice(getErrorMessage(error, "Could not connect to the resource website."));
    }
  }

  async function authorizeToken() {
    const baseUrl = getHttpUrl(serverUrl)?.replace(/\/+$/, "");
    if (!isOnline || !baseUrl || !token.trim() || !deviceId) {
      setTokenError("Connect to the resource website and enter your admin-issued token.");
      return false;
    }

    const normalizedToken = token.trim();
    setIsAuthorizing(true);
    setTokenError("");
    try {
      const response = await fetchWithTimeout(`${baseUrl}/api/offline/subjects`, {
        headers: {
          Authorization: `Bearer ${normalizedToken}`,
          "X-ExamPrep-Device-Id": deviceId,
        },
      });
      const payload = await readJson(response);
      if (!response.ok) {
        throw new Error(
          typeof payload.error === "string" ? payload.error : "The download token was rejected."
        );
      }
      if (!Array.isArray(payload.subjects)) {
        throw new Error("The website returned an invalid subject list.");
      }

      const subjectsFromServer = payload.subjects.map(parseSubject);
      setRemoteSubjects(subjectsFromServer);
      setRemoteCatalogLoaded(true);
      setDownloadAccessGranted(true);
      setTokenState(normalizedToken);
      try {
        await AsyncStorage.setItem(DOWNLOAD_TOKEN_KEY, normalizedToken);
      } catch (error) {
        console.error("[offline] failed to save download token", error);
        setNotice("Token authorized, but it could not be saved for the next sync.");
        return true;
      }
      setNotice(
        subjectsFromServer.length
          ? `${subjectsFromServer.length} question packs are available for this token.`
          : "This token has no published question packs available yet."
      );
      return true;
    } catch (error) {
      setDownloadAccessGranted(false);
      setRemoteCatalogLoaded(false);
      setRemoteSubjects([]);
      setTokenError(getErrorMessage(error, "Could not validate this download token."));
      return false;
    } finally {
      setIsAuthorizing(false);
    }
  }

  async function downloadSubject(subject: Subject) {
    const baseUrl = getHttpUrl(serverUrl)?.replace(/\/+$/, "");
    if (!isOnline || !downloadAccessGranted || !baseUrl || !token.trim() || !deviceId) {
      setNotice("Connect and authorize your admin-issued token before downloading a pack.");
      return false;
    }
    if (downloadInProgress.current) return false;

    downloadInProgress.current = true;
    setDownloadingSubjectId(subject.id);
    try {
      const response = await fetchWithTimeout(
        `${baseUrl}/api/offline/packs/${encodeURIComponent(subject.id)}`,
        {
          headers: {
            Authorization: `Bearer ${token.trim()}`,
            "X-ExamPrep-Device-Id": deviceId,
          },
        }
      );
      const payload = await readJson(response);
      if (!response.ok) {
        throw new Error(
          typeof payload.error === "string" ? payload.error : "The question pack could not be downloaded."
        );
      }

      const pack = parseDownloadedPack(payload);
      if (pack.subject.id !== subject.id) {
        throw new Error("The website returned a pack for a different subject.");
      }

      const nextPacks = { ...downloadedPacks, [subject.id]: pack };
      await persistLibrary(nextPacks, records);
      setDownloadedPacks(nextPacks);
      setNotice(`${subject.title} downloaded and saved on this device.`);
      return true;
    } catch (error) {
      setNotice(getErrorMessage(error, `Could not download ${subject.title}.`));
      return false;
    } finally {
      downloadInProgress.current = false;
      setDownloadingSubjectId(null);
    }
  }

  async function removeDownloadedPack(subjectId: SubjectId) {
    const nextPacks = { ...downloadedPacks };
    const removed = nextPacks[subjectId];
    delete nextPacks[subjectId];
    try {
      await persistLibrary(nextPacks, records);
      setDownloadedPacks(nextPacks);
      if (removed) setNotice(`${removed.subject.title} removed from this device.`);
    } catch (error) {
      setNotice(getErrorMessage(error, "Could not remove the downloaded pack."));
    }
  }

  async function savePractice(
    subject: Subject,
    questions: PracticeQuestion[],
    selectedAnswers: Record<string, string[]>,
    correctCount: number
  ) {
    const completedAt = new Date().toISOString();
    const nextRecords = [
      {
        id: Math.max(Date.now(), (records[0]?.id ?? 0) + 1),
        subjectId: subject.id,
        subjectTitle: subject.title,
        correctCount,
        questionCount: questions.length,
        completedAt,
        subjectSnapshot: subject,
        questions,
        selectedAnswers,
      },
      ...records,
    ];
    try {
      await persistLibrary(downloadedPacks, nextRecords);
      setRecords(nextRecords);
    } catch (error) {
      setRecords(nextRecords);
      setNotice(getErrorMessage(error, "Practice is complete, but progress could not be saved."));
    }

  }

  async function completeOnboarding() {
    if (!storageReady) {
      setNotice("The app is still loading. Try again in a moment.");
      return false;
    }
    try {
      await AsyncStorage.setItem(ONBOARDING_KEY, "true");
      setOnboardingComplete(true);
      return true;
    } catch (error) {
      console.error("[offline] failed to save onboarding state", error);
      setNotice("The welcome setup could not be saved. Try again.");
      return false;
    }
  }

  const value: StudyContextValue = {
    theme,
    palette,
    isOnline,
    isAuthorizing,
    downloadingSubjectId,
    downloaded,
    downloadedPacks,
    availableSubjects,
    serverUrl,
    token,
    tokenError,
    downloadAccessGranted,
    storageReady,
    notice,
    records,
    profile,
    profileReady,
    profileStored,
    onboardingComplete,
    setProfile,
    setServerUrl,
    setToken,
    setNotice,
    completeOnboarding,
    toggleTheme: () => setTheme((current) => (current === "light" ? "dark" : "light")),
    toggleConnection,
    authorizeToken,
    downloadSubject,
    removeDownloadedPack,
    savePractice,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}

export function useStudy() {
  const context = useContext(StudyContext);
  if (!context) throw new Error("useStudy must be used inside StudyProvider.");
  return context;
}
