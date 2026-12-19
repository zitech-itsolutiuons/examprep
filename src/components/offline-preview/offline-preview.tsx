"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  CloudOff,
  Compass,
  Download,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  History,
  Home,
  Info,
  KeyRound,
  Library,
  Moon,
  NotebookPen,
  Sun,
  UserRound,
  Wifi,
  X,
} from "lucide-react";
import styles from "./offline-preview.module.css";

type SubjectId = "math" | "english" | "computing";
type TabId = "home" | "subjects" | "downloads" | "progress" | "profile";
type ScreenId = TabId | "practice";
type Theme = "light" | "dark";
type PracticeRecord = { id: number; subjectId: SubjectId; correct: boolean };
type Subject = {
  id: SubjectId;
  title: string;
  department: string;
  description: string;
  topics: string;
  duration: number;
  passMark: number;
  tone: "violet" | "coral" | "mint";
};

const subjects: Subject[] = [
  {
    id: "math",
    title: "General Mathematics",
    department: "Sciences",
    description: "Algebra, geometry, and number work in exam conditions.",
    topics: "Algebra · Geometry · Number work",
    duration: 30,
    passMark: 50,
    tone: "violet",
  },
  {
    id: "english",
    title: "English Language",
    department: "Humanities",
    description: "Grammar, vocabulary, and comprehension practice.",
    topics: "Grammar · Vocabulary · Comprehension",
    duration: 25,
    passMark: 50,
    tone: "coral",
  },
  {
    id: "computing",
    title: "Basic Computer Science",
    department: "Technology",
    description: "Computer fundamentals, hardware, software, and online safety.",
    topics: "Hardware · Software · Internet safety",
    duration: 20,
    passMark: 60,
    tone: "mint",
  },
];

const navItems: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "subjects", label: "Subjects", icon: BookOpen },
  { id: "downloads", label: "Download resources", icon: Download },
  { id: "progress", label: "Progress", icon: History },
  { id: "profile", label: "Profile", icon: UserRound },
];

const question = {
  text: "Solve for x: 3x + 7 = 22",
  options: ["x = 3", "x = 5", "x = 7", "x = 9"],
  answer: "x = 5",
  explanation:
    "Subtract 7 from both sides to get 3x = 15, then divide both sides by 3. So x = 5.",
};

function getHttpUrl(value: string) {
  const trimmed = value.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;

  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function SubjectMark({ subject }: { subject: Subject }) {
  const Icon = subject.id === "math" ? Compass : subject.id === "english" ? NotebookPen : Library;
  return (
    <span className={`${styles.subjectMark} ${styles[subject.tone]}`} aria-hidden="true">
      <Icon size={20} strokeWidth={1.8} />
    </span>
  );
}

export function OfflinePreview() {
  const [theme, setTheme] = useState<Theme>("light");
  const [activeTab, setActiveTab] = useState<ScreenId>("home");
  const [isOnline, setIsOnline] = useState(false);
  const [downloaded, setDownloaded] = useState<Set<SubjectId>>(
    () => new Set(["math", "english"])
  );
  const [downloadAccessGranted, setDownloadAccessGranted] = useState(false);
  const [resourceServerUrl, setResourceServerUrl] = useState("");
  const [downloadCode, setDownloadCode] = useState("");
  const [downloadCodeError, setDownloadCodeError] = useState("");
  const [practiceRecords, setPracticeRecords] = useState<PracticeRecord[]>([]);
  const [notice, setNotice] = useState("");
  const [practiceSubject, setPracticeSubject] = useState<SubjectId>("math");
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [answerSubmitted, setAnswerSubmitted] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(30 * 60);
  const currentSubject = subjects.find((subject) => subject.id === practiceSubject) ?? subjects[0];
  const readyCount = downloaded.size;
  const safeResourceServerUrl = getHttpUrl(resourceServerUrl);

  useEffect(() => {
    setResourceServerUrl(window.location.origin);
  }, []);

  useEffect(() => {
    if (activeTab !== "practice" || answerSubmitted) return;
    const timer = window.setInterval(() => {
      setSecondsRemaining((seconds) => {
        if (seconds <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return seconds - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeTab, answerSubmitted]);

  function showTab(tab: TabId) {
    setActiveTab(tab);
    setNotice("");
  }

  function requestDownload(subject: Subject) {
    if (downloaded.has(subject.id)) {
      setDownloaded((current) => {
        const next = new Set(current);
        next.delete(subject.id);
        return next;
      });
      setNotice(`${subject.title} removed from this preview's offline library.`);
      return;
    }

    if (!isOnline || !downloadAccessGranted || !safeResourceServerUrl) {
      setActiveTab("downloads");
      setNotice(
        !isOnline
          ? "Connect only when you want to download resources."
          : !safeResourceServerUrl
            ? "Enter the hosted ExamPrep website address before downloading."
            : "Enter and authorize your admin-issued download token first."
      );
      return;
    }

    setDownloaded((current) => new Set(current).add(subject.id));
    setNotice(`${subject.title} is marked downloaded in this preview. Disconnect when finished.`);
  }

  function authorizeDownloadCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isOnline) {
      setDownloadCodeError("Connect to download resources before entering a code.");
      return;
    }
    if (!safeResourceServerUrl) {
      setDownloadCodeError("Enter a valid http or https ExamPrep website address.");
      return;
    }
    if (!downloadCode.trim()) {
      setDownloadCodeError("Enter the code provided by your administrator.");
      return;
    }

    setDownloadAccessGranted(true);
    setDownloadCodeError("");
    setNotice("Token accepted in this preview. Select the question packs you want to download.");
  }

  function startPractice(subject: Subject) {
    if (!isOnline && !downloaded.has(subject.id)) {
      setNotice("This subject is not available offline in the preview.");
      return;
    }
    setPracticeSubject(subject.id);
    setSecondsRemaining(subject.duration * 60);
    setSelectedAnswer(null);
    setAnswerSubmitted(false);
    setActiveTab("practice");
    setNotice("");
  }

  function backToSubjects() {
    setActiveTab("subjects");
    setSelectedAnswer(null);
    setAnswerSubmitted(false);
  }

  function finishPractice() {
    setPracticeRecords((records) => [
      {
        id: Date.now(),
        subjectId: practiceSubject,
        correct: selectedAnswer === getCorrectAnswer(practiceSubject),
      },
      ...records,
    ]);
    setActiveTab("progress");
    setSelectedAnswer(null);
    setAnswerSubmitted(false);
  }

  function toggleDownloadConnection() {
    const connecting = !isOnline;
    setIsOnline(connecting);
    setNotice(
      connecting
        ? "Download connection simulated. No study data is sent."
        : "Disconnected. Downloaded subjects remain available offline."
    );
  }

  const formattedTime = `${String(Math.floor(secondsRemaining / 60)).padStart(2, "0")}:${String(
    secondsRemaining % 60
  ).padStart(2, "0")}`;

  return (
    <div className={styles.preview} data-theme={theme}>
      <a className={styles.skipLink} href="#preview-main">
        Skip to content
      </a>
      <aside className={styles.rail} aria-label="App navigation">
        <a className={styles.brand} href="#preview-main" onClick={() => showTab("home")}>
          <span className={styles.brandMark} aria-hidden="true">
            <BookOpen size={20} strokeWidth={2.2} />
          </span>
          <span>
            <strong>ExamPrep</strong>
            <small>Study anywhere</small>
          </span>
        </a>

        <div className={styles.previewTag}>
          <span className={styles.previewDot} />
          Interactive preview
        </div>

        <nav className={styles.railNav}>
          <p className={styles.navCaption}>YOUR STUDY SPACE</p>
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              className={`${styles.navButton} ${activeTab === id ? styles.navActive : ""}`}
              key={id}
              onClick={() => showTab(id)}
              type="button"
              aria-current={activeTab === id ? "page" : undefined}
            >
              <Icon size={19} strokeWidth={1.85} />
              <span>{label}</span>
              {id === "downloads" && readyCount > 0 && (
                <span className={styles.navCount}>{readyCount}</span>
              )}
            </button>
          ))}
        </nav>

        <div className={styles.railBottom}>
          <div className={styles.railOfflineIcon}>
            {isOnline ? <ArrowDownToLine size={18} /> : <CloudOff size={18} />}
          </div>
          <div className={styles.railOfflineText}>
            <strong>{isOnline ? "Downloads only" : "Offline study"}</strong>
            <span>{readyCount} packs ready on this device</span>
          </div>
        </div>
      </aside>

      <div className={styles.appColumn}>
        <header
          className={`${styles.topbar} ${
            activeTab === "practice" ? styles.topbarPractice : ""
          }`}
        >
          <div className={styles.mobileBrand}>
            <span className={styles.brandMark} aria-hidden="true">
              <BookOpen size={19} strokeWidth={2.2} />
            </span>
            <strong>ExamPrep</strong>
          </div>
          <div className={styles.topbarContext}>
              {activeTab === "practice" ? (
              <button
                className={styles.backButton}
                type="button"
                  onClick={backToSubjects}
              >
                <ArrowLeft size={18} />
                  <span>Back to subjects</span>
              </button>
            ) : (
              <span className={styles.breadcrumb}>Student app <ChevronRight size={14} /> Preview</span>
            )}
          </div>

          <div className={styles.topbarActions}>
            <button
              className={`${styles.connectionButton} ${!isOnline ? styles.connectionOffline : ""}`}
              type="button"
              onClick={toggleDownloadConnection}
              aria-pressed={!isOnline}
              aria-label={isOnline ? "Disconnect from downloads" : "Connect to download resources"}
              title="Simulate the download-only connection"
            >
              {isOnline ? <Wifi size={16} /> : <CloudOff size={16} />}
              <span>{isOnline ? "Downloads only" : "Offline"}</span>
              <span className={styles.connectionHint}>demo</span>
            </button>
            <button
              className={styles.iconButton}
              type="button"
              onClick={() => setTheme((current) => (current === "light" ? "dark" : "light"))}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            >
              {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
            </button>
            <span className={styles.avatar} aria-label="Preview profile">A</span>
          </div>
        </header>

        <main className={styles.main} id="preview-main">
          {notice && (
            <div className={styles.notice} role="status">
              <Info size={17} />
              <span>{notice}</span>
              <button
                type="button"
                className={styles.noticeClose}
                onClick={() => setNotice("")}
                aria-label="Dismiss message"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {activeTab === "home" && (
            <HomeScreen
              isOnline={isOnline}
              downloaded={downloaded}
              onBrowse={() => showTab("subjects")}
              onDownloads={() => showTab("downloads")}
              onPractice={startPractice}
              onDownload={requestDownload}
            />
          )}
          {activeTab === "subjects" && (
            <SubjectsScreen
              isOnline={isOnline}
              downloaded={downloaded}
              onDownload={requestDownload}
              onPractice={startPractice}
            />
          )}
          {activeTab === "downloads" && (
            <DownloadsScreen
              downloaded={downloaded}
              isOnline={isOnline}
              downloadAccessGranted={downloadAccessGranted}
              resourceServerUrl={resourceServerUrl}
              downloadCode={downloadCode}
              downloadCodeError={downloadCodeError}
              onServerUrlChange={(value) => {
                setResourceServerUrl(value);
                setDownloadAccessGranted(false);
                setDownloadCodeError("");
              }}
              onCodeChange={(value) => {
                setDownloadCode(value);
                setDownloadAccessGranted(false);
                setDownloadCodeError("");
              }}
              onAuthorize={authorizeDownloadCode}
              onConnect={toggleDownloadConnection}
              onDownload={requestDownload}
              onPractice={startPractice}
            />
          )}
          {activeTab === "progress" && (
            <ProgressScreen
              records={practiceRecords}
              onBrowse={() => showTab("subjects")}
            />
          )}
          {activeTab === "profile" && (
            <ProfileScreen
              theme={theme}
              isOnline={isOnline}
              downloadedCount={readyCount}
              onThemeChange={() => setTheme((current) => (current === "light" ? "dark" : "light"))}
              onConnectionChange={toggleDownloadConnection}
            />
          )}
          {activeTab === "practice" && (
            <PracticeScreen
              subject={currentSubject}
              selectedAnswer={selectedAnswer}
              answerSubmitted={answerSubmitted}
              formattedTime={formattedTime}
              onSelectAnswer={setSelectedAnswer}
              onSubmit={() => setAnswerSubmitted(true)}
              onFinish={finishPractice}
            />
          )}

          <p className={styles.previewDisclaimer}>
            <Info size={14} />
            This web page needs its server. The future app will connect only to validate codes and download resources; study stays local.
          </p>
        </main>

        <nav
          className={`${styles.bottomNav} ${
            activeTab === "practice" ? styles.bottomNavHidden : ""
          }`}
          aria-label="Main navigation"
        >
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              className={`${styles.bottomNavButton} ${activeTab === id ? styles.bottomNavActive : ""}`}
              key={id}
              onClick={() => showTab(id)}
              type="button"
              aria-current={activeTab === id ? "page" : undefined}
              disabled={activeTab === "practice"}
            >
              <span className={styles.bottomIconWrap}>
                <Icon size={20} strokeWidth={1.9} />
                {id === "downloads" && readyCount > 0 && (
                  <span className={styles.bottomBadge}>{readyCount}</span>
                )}
              </span>
              <span>{id === "downloads" ? "Download" : label}</span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}

function HomeScreen({
  isOnline,
  downloaded,
  onBrowse,
  onDownloads,
  onPractice,
  onDownload,
}: {
  isOnline: boolean;
  downloaded: Set<SubjectId>;
  onBrowse: () => void;
  onDownloads: () => void;
  onPractice: (subject: Subject) => void;
  onDownload: (subject: Subject) => void;
}) {
  const lastReady = subjects.find((subject) => downloaded.has(subject.id));

  return (
    <>
      <section className={styles.welcomeRow}>
        <div>
          <p className={styles.eyebrow}>STUDY OFFLINE, ON YOUR SCHEDULE</p>
          <h1>Practice offline. Connect only to download.</h1>
          <p className={styles.welcomeCopy}>
            Use an admin-issued code to download questions. Practice, review results, and keep your
            progress on this device. No account sign-in or syncing.
          </p>
          <div className={styles.welcomeActions}>
            <button className={styles.primaryButton} type="button" onClick={onDownloads}>
              <Download size={17} /> Download resources
            </button>
            <button className={styles.textButton} type="button" onClick={onBrowse}>
              Browse subjects
            </button>
          </div>
        </div>
        <div className={styles.heroArt} aria-hidden="true">
          <div className={styles.heroOrbit} />
          <div className={styles.heroPage}>
            <div className={styles.heroPageIcon}><BookOpen size={27} /></div>
            <span />
            <span />
            <span />
            <div className={styles.heroCheck}><Check size={17} /></div>
          </div>
          <div className={styles.heroSpark}>+</div>
          <div className={styles.heroDot} />
        </div>
      </section>

      <section className={styles.availabilityBanner} aria-label="Offline availability">
        <div className={styles.availabilityIcon}>
          {isOnline ? <ArrowDownToLine size={19} /> : <CloudOff size={19} />}
        </div>
        <div className={styles.availabilityCopy}>
          <strong>{downloaded.size} question packs ready offline</strong>
          <span>
            {isOnline
              ? "Download connection only. Your study activity stays on this device."
              : "You're offline. Practice and keep your progress on this device."}
          </span>
        </div>
        <button className={styles.bannerAction} type="button" onClick={onDownloads}>
          {isOnline ? "Get downloads" : "View library"} <ChevronRight size={17} />
        </button>
      </section>

      <section className={styles.sectionBlock}>
        <div className={styles.sectionHeading}>
          <div>
            <h2>Choose what to study</h2>
            <p>Download a question pack now, then use it without a connection.</p>
          </div>
          <button className={styles.subtleLink} type="button" onClick={onBrowse}>
            All subjects <ArrowRight size={16} />
          </button>
        </div>
        <div className={styles.subjectList}>
          {subjects.slice(0, 2).map((subject) => (
            <SubjectRow
              key={subject.id}
              subject={subject}
              downloaded={downloaded.has(subject.id)}
              isOnline={isOnline}
              onDownload={() => onDownload(subject)}
              onPractice={() => onPractice(subject)}
              compact
            />
          ))}
        </div>
      </section>

      <section className={styles.continueSection}>
        <div className={styles.continueCopy}>
          <div className={styles.continueIcon}><GraduationCap size={21} /></div>
          <div>
            <h2>{lastReady ? "Pick up with a quick question" : "Ready for your first practice?"}</h2>
            <p>
              {lastReady
                ? `Try a question from ${lastReady.title}. Your answer and correction appear right away.`
                : "Choose any subject to start building your practice history."}
            </p>
          </div>
        </div>
        <button
          className={styles.outlineButton}
          type="button"
          onClick={() => (lastReady ? onPractice(lastReady) : onBrowse())}
        >
          {lastReady ? "Try a question" : "Browse subjects"}
          <ArrowRight size={16} />
        </button>
      </section>
    </>
  );
}

function SubjectsScreen({
  isOnline,
  downloaded,
  onDownload,
  onPractice,
}: {
  isOnline: boolean;
  downloaded: Set<SubjectId>;
  onDownload: (subject: Subject) => void;
  onPractice: (subject: Subject) => void;
}) {
  return (
    <>
      <PageIntro
        title="Explore subjects"
        description="Download a question pack with a code from your ExamPrep administrator. No account is needed; once saved, practice and review work offline."
      />
      <div className={styles.subjectList}>
        {subjects.map((subject) => (
          <SubjectRow
            key={subject.id}
            subject={subject}
            downloaded={downloaded.has(subject.id)}
            isOnline={isOnline}
            onDownload={() => onDownload(subject)}
            onPractice={() => onPractice(subject)}
          />
        ))}
      </div>
      <div className={styles.contentFootnote}>
        <Info size={16} />
        <span>The planned online Admin area includes a Download codes section. Codes do not sign you in.</span>
      </div>
    </>
  );
}

function SubjectRow({
  subject,
  downloaded,
  isOnline,
  onDownload,
  onPractice,
  compact = false,
}: {
  subject: Subject;
  downloaded: boolean;
  isOnline: boolean;
  onDownload: () => void;
  onPractice: () => void;
  compact?: boolean;
}) {
  return (
    <article className={`${styles.subjectRow} ${compact ? styles.subjectRowCompact : ""}`}>
      <SubjectMark subject={subject} />
      <div className={styles.subjectDetails}>
        <div className={styles.subjectTitleLine}>
          <h3>{subject.title}</h3>
          {downloaded && (
            <span className={styles.readyLabel}>
              <CheckCircle2 size={14} />
              Offline ready
            </span>
          )}
        </div>
        {!compact && <p className={styles.subjectDescription}>{subject.description}</p>}
        <div className={styles.subjectMeta}>
          <span>{subject.department}</span>
          <span className={styles.metaDivider} />
          <span>{subject.duration} min</span>
          <span className={styles.metaDivider} />
          <span>{subject.passMark}% pass mark</span>
        </div>
        {!compact && <p className={styles.topicLine}>{subject.topics}</p>}
      </div>
      <div className={styles.subjectActions}>
        <button
          className={`${styles.downloadButton} ${downloaded ? styles.downloadedButton : ""}`}
          type="button"
          onClick={onDownload}
          disabled={!downloaded && !isOnline}
          aria-label={downloaded ? `Remove ${subject.title} from offline library` : `Download ${subject.title}`}
        >
          {downloaded ? <Check size={16} /> : <ArrowDownToLine size={16} />}
          <span>{downloaded ? "Saved" : "Download"}</span>
        </button>
        <button
          className={styles.rowAction}
          type="button"
          onClick={onPractice}
          disabled={!isOnline && !downloaded}
        >
          {compact ? "Practice" : "Start practice"} <ArrowRight size={16} />
        </button>
      </div>
    </article>
  );
}

function DownloadsScreen({
  downloaded,
  isOnline,
  downloadAccessGranted,
  resourceServerUrl,
  downloadCode,
  downloadCodeError,
  onServerUrlChange,
  onCodeChange,
  onAuthorize,
  onConnect,
  onDownload,
  onPractice,
}: {
  downloaded: Set<SubjectId>;
  isOnline: boolean;
  downloadAccessGranted: boolean;
  resourceServerUrl: string;
  downloadCode: string;
  downloadCodeError: string;
  onServerUrlChange: (value: string) => void;
  onCodeChange: (value: string) => void;
  onAuthorize: (event: FormEvent<HTMLFormElement>) => void;
  onConnect: () => void;
  onDownload: (subject: Subject) => void;
  onPractice: (subject: Subject) => void;
}) {
  const safeUrl = getHttpUrl(resourceServerUrl);
  return (
    <>
      <PageIntro
        title="Download questions & resources"
        description="Enter the ExamPrep website link and the download token from your administrator. Downloaded packs, practice, answers, and results stay on this device."
      />
      <section className={styles.downloadSetup} aria-labelledby="download-setup-heading">
        <div className={styles.downloadSetupHeading}>
          <span className={styles.accessIcon}><Download size={22} /></span>
          <div>
            <h2 id="download-setup-heading">Set up your resource download</h2>
            <p>These details are only used to fetch question packs from ExamPrep.</p>
          </div>
        </div>

        <div className={styles.downloadConnection}>
          <span className={isOnline ? styles.connectionLive : styles.connectionIdle}>
            {isOnline ? <Wifi size={16} /> : <CloudOff size={16} />}
            {isOnline ? "Connected for downloads only" : "Offline — connect only when downloading"}
          </span>
          <button className={styles.settingAction} type="button" onClick={onConnect}>
            {isOnline ? "Disconnect" : "Connect to download"}
          </button>
        </div>

        <div className={styles.downloadField}>
          <label htmlFor="resource-server-url">ExamPrep web application link</label>
          <div className={styles.serverLinkRow}>
            <input
              autoComplete="url"
              id="resource-server-url"
              onChange={(event) => onServerUrlChange(event.target.value)}
              placeholder="https://your-examprep-site.com"
              type="url"
              value={resourceServerUrl}
              aria-invalid={Boolean(resourceServerUrl) && !safeUrl}
            />
            {safeUrl ? (
              <a className={styles.serverOpenLink} href={safeUrl} target="_blank" rel="noreferrer">
                Open link <ExternalLink size={15} />
              </a>
            ) : (
              <span className={styles.serverLinkInvalid}>Enter a valid website URL</span>
            )}
          </div>
          <p className={styles.fieldHelp}>
            This is where the app gets questions and resources. The preview uses its current host;
            set the public HTTPS address before the Android build.
          </p>
        </div>

        <form className={styles.downloadTokenForm} onSubmit={onAuthorize}>
          <label htmlFor="download-token">Download token</label>
          <div className={styles.tokenEntryRow}>
            <input
              autoComplete="off"
              autoCapitalize="characters"
              id="download-token"
              maxLength={12}
              onChange={(event) =>
                onCodeChange(event.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 12))
              }
              placeholder="Enter the code issued by your admin"
              spellCheck={false}
              type="text"
              value={downloadCode}
              aria-describedby={downloadCodeError ? "download-token-error" : "download-token-help"}
            />
            <button
              className={styles.primaryButton}
              type="submit"
              disabled={!isOnline || !downloadCode.trim() || !safeUrl}
            >
              <KeyRound size={16} />
              {downloadAccessGranted ? "Token authorized" : "Authorize token"}
            </button>
          </div>
          {downloadCodeError ? (
            <p className={styles.accessError} id="download-token-error" role="alert">
              {downloadCodeError}
            </p>
          ) : (
            <p className={styles.fieldHelp} id="download-token-help">
              Your administrator will issue this token from the planned online Admin download-code section.
              It does not sign you in or upload study progress.
            </p>
          )}
        </form>

        <p className={styles.previewCodeNote}>
          <Info size={16} />
          <span>Preview only: the token and downloads are simulated. The live app will use this URL to validate the token and fetch resources.</span>
        </p>
      </section>

      <section className={styles.resourceSection} aria-labelledby="available-packs-heading">
        <div className={styles.sectionHeading}>
          <div>
            <h2 id="available-packs-heading">Available question packs</h2>
            <p>{downloaded.size} saved offline · choose packs to add or remove</p>
          </div>
        </div>
        <div className={styles.subjectList}>
          {subjects.map((subject) => (
            <SubjectRow
              key={subject.id}
              subject={subject}
              downloaded={downloaded.has(subject.id)}
              isOnline={isOnline}
              onDownload={() => onDownload(subject)}
              onPractice={() => onPractice(subject)}
            />
          ))}
        </div>
      </section>
      <div className={styles.deviceOnlyNote}>
        <CloudOff size={17} />
        <span>After downloading, disconnect. Practice and study history stay on this device; nothing is synced.</span>
      </div>
    </>
  );
}

function ProgressScreen({
  records,
  onBrowse,
}: {
  records: PracticeRecord[];
  onBrowse: () => void;
}) {
  return (
    <>
      <PageIntro
        title="Your progress"
        description="Your answers, results, and practice history stay on this device. No account or internet required."
      />
      <div className={styles.progressFeature}>
        <div className={styles.progressFeatureIcon}><FileCheck2 size={21} /></div>
        <div>
          <h2>Every attempt has a place</h2>
          <p>
            Review your answers and explanations, and compare attempts by subject. Results are
            stored locally and are never uploaded.
          </p>
        </div>
      </div>
      {records.length ? (
        <section className={styles.localHistory} aria-labelledby="local-history-heading">
          <div className={styles.localHistoryHeading}>
            <h2 id="local-history-heading">Recent practice</h2>
            <span>Saved on this device</span>
          </div>
          <div className={styles.practiceRecords}>
            {records.map((record) => {
              const subject = subjects.find((item) => item.id === record.subjectId) ?? subjects[0];
              return (
                <article className={styles.practiceRecord} key={record.id}>
                  <SubjectMark subject={subject} />
                  <div>
                    <strong>{subject.title}</strong>
                    <span>Practice question · Just now</span>
                  </div>
                  <span className={record.correct ? styles.recordCorrect : styles.recordReview}>
                    {record.correct ? "Correct" : "Review"}
                  </span>
                  <strong className={styles.recordScore}>{record.correct ? "100%" : "0%"}</strong>
                </article>
              );
            })}
          </div>
          <p className={styles.localHistoryNote}>
            This browser preview keeps results in temporary page state. The Android app will store
            them on-device.
          </p>
        </section>
      ) : (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon}><History size={23} /></span>
          <h2>No local practice yet</h2>
          <p>Complete a practice question to see your result and correction here.</p>
          <button className={styles.primaryButton} type="button" onClick={onBrowse}>
            Choose a subject <ArrowRight size={17} />
          </button>
        </div>
      )}
    </>
  );
}

function ProfileScreen({
  theme,
  isOnline,
  downloadedCount,
  onThemeChange,
  onConnectionChange,
}: {
  theme: Theme;
  isOnline: boolean;
  downloadedCount: number;
  onThemeChange: () => void;
  onConnectionChange: () => void;
}) {
  return (
    <>
      <PageIntro
        title="Your profile"
        description="Personal settings stay on-device. There is no student sign-in or progress sync."
      />
      <section className={styles.profileBlock}>
        <div className={styles.profileIdentity}>
          <span className={styles.profileAvatar}>A</span>
          <div>
            <h2>Amara</h2>
            <p>Local learner profile · No account</p>
          </div>
        </div>
        <div className={styles.profileList}>
          <div className={styles.profileRow}>
            <span className={styles.profileRowIcon}><Wifi size={18} /></span>
            <span><strong>Download connection</strong><small>Internet is only used to fetch resources</small></span>
            <button className={styles.settingAction} type="button" onClick={onConnectionChange}>
              {isOnline ? "Downloads only" : "Offline"}
            </button>
          </div>
          <div className={styles.profileRow}>
            <span className={styles.profileRowIcon}>{theme === "light" ? <Sun size={18} /> : <Moon size={18} />}</span>
            <span><strong>Appearance</strong><small>Choose a light or dark app theme</small></span>
            <button className={styles.settingAction} type="button" onClick={onThemeChange}>
              {theme === "light" ? "Light" : "Dark"}
            </button>
          </div>
          <div className={styles.profileRow}>
            <span className={styles.profileRowIcon}><Library size={18} /></span>
            <span><strong>Offline library</strong><small>Resources marked ready in this preview</small></span>
            <span className={styles.profileValue}>{downloadedCount}</span>
          </div>
        </div>
      </section>
    </>
  );
}

function getCorrectAnswer(subjectId: SubjectId) {
  if (subjectId === "math") return question.answer;
  if (subjectId === "english") return "goes";
  return "Central Processing Unit";
}

function PracticeScreen({
  subject,
  selectedAnswer,
  answerSubmitted,
  formattedTime,
  onSelectAnswer,
  onSubmit,
  onFinish,
}: {
  subject: Subject;
  selectedAnswer: string | null;
  answerSubmitted: boolean;
  formattedTime: string;
  onSelectAnswer: (answer: string) => void;
  onSubmit: () => void;
  onFinish: () => void;
}) {
  return (
    <>
      <div className={styles.practiceTopline}>
        <div>
          <p className={styles.eyebrow}>PRACTICE PREVIEW</p>
          <h1>{subject.title}</h1>
          <p className={styles.practiceSubline}>Question 1 of 1 · {subject.duration} minute paper</p>
        </div>
        <div className={styles.timerPill}>
          <span className={styles.timerDot} />
          {formattedTime}
          <span>remaining</span>
        </div>
      </div>
      <div className={styles.questionProgress}>
        <span />
      </div>
      <section className={styles.questionPanel}>
        {!answerSubmitted ? (
          <>
            <div className={styles.questionLabel}><span>1</span> SINGLE CHOICE</div>
            <h2>{subject.id === "math" ? question.text : subject.id === "english" ? "Choose the correct option: She ______ to school every morning." : "What does CPU stand for?"}</h2>
            <div className={styles.answerList} role="radiogroup" aria-label="Answer choices">
              {(subject.id === "math"
                ? question.options
                : subject.id === "english"
                  ? ["go", "goes", "going", "gone"]
                  : ["Central Processing Unit", "Computer Power Unit", "Central Program Utility", "Core Peripheral Unit"]
              ).map((answer, index) => (
                <button
                  type="button"
                  className={`${styles.answerOption} ${selectedAnswer === answer ? styles.answerSelected : ""}`}
                  key={answer}
                  onClick={() => onSelectAnswer(answer)}
                  role="radio"
                  aria-checked={selectedAnswer === answer}
                >
                  <span className={styles.answerLetter}>{String.fromCharCode(65 + index)}</span>
                  <span>{answer}</span>
                  {selectedAnswer === answer && <Check size={17} />}
                </button>
              ))}
            </div>
            <div className={styles.questionFooter}>
              <span>Answers and results stay on this device.</span>
              <button
                className={styles.primaryButton}
                type="button"
                onClick={onSubmit}
                disabled={!selectedAnswer}
              >
                Check answer <ArrowRight size={17} />
              </button>
            </div>
          </>
        ) : (
          <AnswerReview
            subject={subject}
            selectedAnswer={selectedAnswer}
            onFinish={onFinish}
          />
        )}
      </section>
    </>
  );
}

function AnswerReview({
  subject,
  selectedAnswer,
  onFinish,
}: {
  subject: Subject;
  selectedAnswer: string | null;
  onFinish: () => void;
}) {
  const correctAnswer = getCorrectAnswer(subject.id);
  const explanation =
    subject.id === "math"
      ? question.explanation
      : subject.id === "english"
        ? "“She” is third-person singular, so the present-simple verb takes an -s: “goes”."
        : "CPU stands for Central Processing Unit — the component that executes instructions.";
  const correct = selectedAnswer === correctAnswer;

  return (
    <div className={styles.review}>
      <div className={`${styles.reviewResult} ${correct ? styles.reviewCorrect : styles.reviewIncorrect}`}>
        {correct ? <CheckCircle2 size={21} /> : <Info size={21} />}
        <div>
          <strong>{correct ? "That’s correct" : "Let’s review this one"}</strong>
          <span>{correct ? "Nice work. Keep building your confidence." : `The correct answer is ${correctAnswer}.`}</span>
        </div>
      </div>
      <h2>Why this is the answer</h2>
      <p>{explanation}</p>
      <div className={styles.reviewAnswer}>
        <CheckCircle2 size={17} />
        <span><strong>Correct answer</strong>{correctAnswer}</span>
      </div>
      <button className={styles.primaryButton} type="button" onClick={onFinish}>
        Finish preview <ArrowRight size={17} />
      </button>
    </div>
  );
}

function PageIntro({ title, description }: { title: string; description: string }) {
  return (
    <div className={styles.pageIntro}>
      <p className={styles.eyebrow}>YOUR STUDY SPACE</p>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}
