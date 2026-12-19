export type ThemeMode = "light" | "dark";
export type SubjectId = string;
export type Tone = "violet" | "coral" | "mint";
export type QuestionType = "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "TRUE_FALSE";

export type Subject = {
  id: SubjectId;
  title: string;
  department: string;
  description: string;
  topics: string;
  duration: number;
  passMark: number;
  tone: Tone;
  questionCount?: number;
};

export type PracticeQuestion = {
  id: string;
  type: QuestionType;
  text: string;
  options: { id: string; text: string; isCorrect: boolean }[];
  explanation: string;
};

export type DownloadedPack = {
  subject: Subject;
  questions: PracticeQuestion[];
  downloadedAt: string;
};

export type PracticeRecord = {
  id: number;
  subjectId: SubjectId;
  subjectTitle: string;
  correctCount: number;
  questionCount: number;
  completedAt?: string;
  subjectSnapshot?: Subject;
  questions?: PracticeQuestion[];
  selectedAnswers?: Record<string, string[]>;
};

export const subjects: Subject[] = [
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

export const palettes = {
  light: {
    canvas: "#F6F5FB",
    surface: "#FFFFFF",
    surfaceRaised: "#FBFAFF",
    text: "#25233D",
    muted: "#625F74",
    line: "#E8E5F0",
    accent: "#6249D8",
    accentStrong: "#4A32B7",
    accentSoft: "#EFEDFF",
    mint: "#E7F6F0",
    mintStrong: "#126F5B",
    coralSoft: "#FFF0EC",
    coralStrong: "#A34234",
    violetInk: "#4936A8",
    hero: "#EFEDFF",
    input: "#F6F5FB",
  },
  dark: {
    canvas: "#181724",
    surface: "#222131",
    surfaceRaised: "#29273A",
    text: "#F3F1FB",
    muted: "#B7B3C9",
    line: "#3A374D",
    accent: "#B4A7FF",
    accentStrong: "#C8BEFF",
    accentSoft: "#332E4E",
    mint: "#233D39",
    mintStrong: "#8EDBC3",
    coralSoft: "#49312F",
    coralStrong: "#FFB6A8",
    violetInk: "#D2CAFF",
    hero: "#292540",
    input: "#181724",
  },
} as const;

export type Palette = (typeof palettes)[ThemeMode];

export function getHttpUrl(value: string) {
  const trimmed = value.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;

  try {
    const url = new URL(trimmed);
    const localHost = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
    if (url.protocol === "https:" || (url.protocol === "http:" && localHost && __DEV__)) {
      return url.href;
    }
    return null;
  } catch {
    return null;
  }
}
