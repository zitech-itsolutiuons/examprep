import "./env";

import { connectToDatabase, mongoose } from "@/lib/mongoose";
import {
  DepartmentModel,
  QuestionModel,
  QuestionOptionModel,
  SubjectModel,
  TopicModel,
  UserModel,
} from "@/models";
import type { Difficulty, QuestionType } from "@/types/models";

const department = {
  name: "ExamPrep Offline Demo",
  slug: "examprep-offline-demo",
  description: "Sample department used to review the standalone offline app.",
};

const subject = {
  title: "General Mathematics Demo",
  slug: "offline-demo-mathematics",
  description: "A sample set of algebra, number, and geometry questions for the offline app preview.",
  durationMin: 20,
  passMark: 50,
};

const questions: Array<{
  topic: string;
  text: string;
  type: QuestionType;
  difficulty: Difficulty;
  explanation: string;
  options: Array<{ text: string; isCorrect: boolean }>;
}> = [
  {
    topic: "Algebra",
    text: "Solve for x: 3x + 7 = 22.",
    type: "SINGLE_CHOICE",
    difficulty: "EASY",
    explanation: "Subtract 7 from both sides to get 3x = 15, then divide by 3. So x = 5.",
    options: [
      { text: "x = 3", isCorrect: false },
      { text: "x = 5", isCorrect: true },
      { text: "x = 7", isCorrect: false },
      { text: "x = 9", isCorrect: false },
    ],
  },
  {
    topic: "Algebra",
    text: "Simplify 2x^3 multiplied by 5x^4.",
    type: "SINGLE_CHOICE",
    difficulty: "MEDIUM",
    explanation: "Multiply the coefficients and add the powers: 2 × 5 = 10 and x^3 × x^4 = x^7.",
    options: [
      { text: "7x^7", isCorrect: false },
      { text: "10x^12", isCorrect: false },
      { text: "10x^7", isCorrect: true },
      { text: "7x^12", isCorrect: false },
    ],
  },
  {
    topic: "Algebra",
    text: "Factor x^2 - 9x + 20.",
    type: "SINGLE_CHOICE",
    difficulty: "MEDIUM",
    explanation: "The numbers -4 and -5 multiply to 20 and add to -9, so the factors are (x - 4)(x - 5).",
    options: [
      { text: "(x - 4)(x - 5)", isCorrect: true },
      { text: "(x + 4)(x + 5)", isCorrect: false },
      { text: "(x - 2)(x - 10)", isCorrect: false },
      { text: "(x - 1)(x - 20)", isCorrect: false },
    ],
  },
  {
    topic: "Geometry",
    text: "A rectangle is 12 cm long and 5 cm wide. What is its perimeter?",
    type: "SINGLE_CHOICE",
    difficulty: "EASY",
    explanation: "Perimeter = 2 × (length + width) = 2 × (12 + 5) = 34 cm.",
    options: [
      { text: "17 cm", isCorrect: false },
      { text: "34 cm", isCorrect: true },
      { text: "60 cm", isCorrect: false },
      { text: "24 cm", isCorrect: false },
    ],
  },
  {
    topic: "Number & Numeration",
    text: "What is 15% of 240?",
    type: "SINGLE_CHOICE",
    difficulty: "EASY",
    explanation: "15% of 240 = 0.15 × 240 = 36.",
    options: [
      { text: "24", isCorrect: false },
      { text: "36", isCorrect: true },
      { text: "48", isCorrect: false },
      { text: "16", isCorrect: false },
    ],
  },
  {
    topic: "Number & Numeration",
    text: "Select all the prime numbers.",
    type: "MULTIPLE_CHOICE",
    difficulty: "MEDIUM",
    explanation: "2 and 17 are prime. 9 = 3 × 3 and 21 = 3 × 7 are composite.",
    options: [
      { text: "2", isCorrect: true },
      { text: "9", isCorrect: false },
      { text: "17", isCorrect: true },
      { text: "21", isCorrect: false },
    ],
  },
];

function assertMatchingOptions(
  existing: Array<{ text: string; isCorrect: boolean }>,
  expected: Array<{ text: string; isCorrect: boolean }>,
  questionText: string
) {
  const matches =
    existing.length === expected.length &&
    existing.every(
      (option, index) =>
        option.text === expected[index].text && option.isCorrect === expected[index].isCorrect
    );
  if (!matches) {
    throw new Error(`Existing demo question options differ from the seed: ${questionText}`);
  }
}

async function seedOfflineDemo() {
  await connectToDatabase();

  const admin = await UserModel.findOne({ role: "ADMIN", isActive: true })
    .sort({ createdAt: 1 })
    .select("_id")
    .lean();
  if (!admin) throw new Error("An active site administrator is required before seeding demo content.");
  const adminId = String(admin._id);

  const departmentRow = await DepartmentModel.findOneAndUpdate(
    { slug: department.slug },
    {
      $setOnInsert: {
        ...department,
        createdById: adminId,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  )
    .select("_id isActive")
    .lean()
    .orFail();
  if (!departmentRow.isActive) throw new Error("The existing offline demo department is disabled.");
  const departmentId = String(departmentRow._id);

  const subjectRow = await SubjectModel.findOneAndUpdate(
    { slug: subject.slug },
    {
      $setOnInsert: {
        ...subject,
        departmentIds: [departmentId],
        departmentId,
        createdById: adminId,
        isPublished: true,
        isActive: true,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  )
    .select("_id departmentIds departmentId isActive isPublished")
    .lean()
    .orFail();
  const assignedDepartments = subjectRow.departmentIds?.length
    ? subjectRow.departmentIds
    : subjectRow.departmentId
      ? [subjectRow.departmentId]
      : [];
  if (!assignedDepartments.includes(departmentId)) {
    throw new Error("The existing offline demo subject belongs to a different department.");
  }
  if (!subjectRow.isActive || !subjectRow.isPublished) {
    throw new Error("The existing offline demo subject is inactive or unpublished.");
  }
  const subjectId = String(subjectRow._id);

  const topicIds = new Map<string, string>();
  for (const name of new Set(questions.map((question) => question.topic))) {
    const topic = await TopicModel.findOneAndUpdate(
      { subjectId, name },
      { $setOnInsert: { subjectId, name } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
      .select("_id")
      .lean()
      .orFail();
    topicIds.set(name, String(topic._id));
  }

  let insertedQuestions = 0;
  for (const question of questions) {
    const existingQuestion = await QuestionModel.findOne({
      subjectId,
      text: question.text,
    })
      .select("_id isActive")
      .lean();
    if (existingQuestion && !existingQuestion.isActive) {
      throw new Error(`Existing demo question is inactive: ${question.text}`);
    }

    let questionId: string;
    if (existingQuestion) {
      questionId = String(existingQuestion._id);
    } else {
      const createdQuestion = await QuestionModel.create({
        subjectId,
        topicId: topicIds.get(question.topic) ?? null,
        text: question.text,
        type: question.type,
        difficulty: question.difficulty,
        explanation: question.explanation,
        isActive: true,
        createdById: adminId,
      });
      questionId = String(createdQuestion._id);
      insertedQuestions += 1;
    }

    const existingOptions = await QuestionOptionModel.find({ questionId })
      .sort({ order: 1 })
      .select("text isCorrect")
      .lean();
    if (existingOptions.length === 0) {
      await QuestionOptionModel.insertMany(
        question.options.map((option, order) => ({
          questionId,
          text: option.text,
          isCorrect: option.isCorrect,
          order,
        }))
      );
    } else {
      assertMatchingOptions(existingOptions, question.options, question.text);
    }
  }

  console.log(
    `Offline demo content ready: 1 department, 1 published subject, ${questions.length} questions (${insertedQuestions} newly inserted).`
  );
  console.log("No user accounts or download tokens were created.");
}

seedOfflineDemo()
  .catch((error: unknown) => {
    console.error(
      "Offline demo seed failed:",
      error instanceof Error ? `${error.name}: ${error.message}` : "Unknown error"
    );
    if (error instanceof Error && error.stack) {
      console.error(error.stack.split("\n").slice(1, 7).join("\n"));
    }
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
