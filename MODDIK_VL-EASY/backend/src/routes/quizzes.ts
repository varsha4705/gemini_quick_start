import { Router } from "express";
import { requireAuth } from "../lib/authMiddleware.js";

export const quizzesRouter = Router();

// In a real app we would load specific questions for a given quizId.
// For now, we return mock questions to satisfy the frontend.
const mockQuestions = [
  {
    id: 1,
    text: "What is the primary role of an Arithmetic Logic Unit (ALU)?",
    options: ["Data storage", "Input routing", "Mathematical operations", "Clock cycle generation"],
  },
  {
    id: 2,
    text: "Which abstraction level is most commonly used for writing synthesizable digital designs?",
    options: ["Switch Level", "Gate Level", "Register Transfer Level (RTL)", "Behavioral Level"],
  },
  {
    id: 3,
    text: "In a clock-synchronous system, what defines setup time?",
    options: [
      "Time delay before a clock edge",
      "Time data must be stable before the clock edge",
      "Time data must be stable after the clock edge",
      "Total period of the clock"
    ],
  }
];

// GET /api/quizzes/:quizId/questions
quizzesRouter.get("/:quizId/questions", requireAuth, async (req, res) => {
  try {
    // Return mock questions for any quizId
    res.json(mockQuestions);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/quizzes/:quizId/submit
quizzesRouter.post("/:quizId/submit", requireAuth, async (req, res) => {
  try {
    const { answers, timeTaken } = req.body;
    let correct = 0;
    const review = answers.map((ans: number | null, index: number) => {
      // For mock logic, let's say option 2 (index 2) is always correct for Q1 & Q2, and index 1 for Q3
      const correctIdx = index === 2 ? 1 : 2; 
      if (ans === correctIdx) correct++;
      
      return {
        correct_index: correctIdx,
        explanation: `This is the mock explanation for question ${index + 1}.`,
        user_answer: ans
      };
    });

    const score = Math.round((correct / mockQuestions.length) * 100);
    const xpEarned = correct * 10;

    res.json({
      correct,
      total: mockQuestions.length,
      score,
      xpEarned,
      review
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
