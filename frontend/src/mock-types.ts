export interface MockTurn {
  id: number;
  turn_number: number;
  question: string;
  answer: string;
  ai_feedback: string;
  answer_score: number;
}

export interface MockSession {
  id: number;
  student_name: string;
  target_role: string;
  interview_type: string;
  experience_level: string;
  status: string;
  current_question: string;
  question_number: number;
  total_questions: number;
  opening_message: string;
  technical_score: number;
  communication_score: number;
  overall_score: number;
  ai_feedback: string;
  improvement_plan: string;
  strengths: string;
  weaknesses: string;
  turns: MockTurn[];
  created_at: string;
}

export interface AnswerResult {
  feedback: string;
  answer_score: number;
  is_complete: boolean;
  next_question: string;
  session: MockSession;
}

export interface StartInterviewPayload {
  student_name: string;
  target_role: string;
  interview_type: "technical" | "hr" | "behavioral";
  experience_level: "fresher" | "junior" | "mid";
}
