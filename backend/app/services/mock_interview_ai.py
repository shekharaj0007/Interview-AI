import json
from typing import Any

from app.services.ai_service import _extract_json, ai_service

MOCK_QUESTIONS = {
    "technical": [
        "Tell me about yourself and why you're interested in this role.",
        "Explain a project you built recently. What technologies did you use and why?",
        "What is the difference between SQL and NoSQL databases? When would you use each?",
        "How does React handle state management? Compare useState and useContext.",
        "Describe a difficult bug you fixed. How did you debug it?",
    ],
    "hr": [
        "Tell me about yourself.",
        "Why do you want to join our company?",
        "Describe a time you worked in a team. What was your role?",
        "What are your strengths and weaknesses?",
        "Where do you see yourself in 3 years?",
    ],
    "behavioral": [
        "Tell me about a time you faced a tight deadline. How did you handle it?",
        "Describe a situation where you had a conflict with a teammate.",
        "Give an example of when you took initiative without being asked.",
        "Tell me about a failure and what you learned from it.",
        "How do you prioritize tasks when everything seems urgent?",
    ],
}

MOCK_FEEDBACK = [
    "Good start! Try to be more specific with examples.",
    "Solid answer. Consider mentioning measurable outcomes.",
    "Nice explanation. You could structure it using the STAR method.",
    "Good technical depth. Practice being more concise.",
    "Well articulated. Add more context about your personal contribution.",
]


class MockInterviewAI:
    def opening_message(self, name: str, role: str, interview_type: str) -> str:
        type_label = interview_type.replace("_", " ").title()
        return (
            f"Hello {name}! I'm your AI interviewer today. "
            f"We'll do a {type_label} mock interview for the {role} position. "
            f"I'll ask you 5 questions — take your time and answer naturally. Let's begin!"
        )

    def get_first_question(
        self, role: str, interview_type: str, experience: str
    ) -> str:
        system = (
            "You are a professional interviewer conducting a mock interview. "
            "Return ONLY valid JSON: {\"question\": \"your first interview question\"}"
        )
        user = f"Role: {role}\nType: {interview_type}\nExperience: {experience}\nAsk the first question only."
        try:
            result = _extract_json(ai_service._chat(system, user))
            return result.get("question", MOCK_QUESTIONS.get(interview_type, MOCK_QUESTIONS["technical"])[0])
        except Exception:
            return MOCK_QUESTIONS.get(interview_type, MOCK_QUESTIONS["technical"])[0]

    def process_answer(
        self,
        role: str,
        interview_type: str,
        question: str,
        answer: str,
        turn_number: int,
        total: int,
        history: list[dict[str, str]],
    ) -> dict[str, Any]:
        is_last = turn_number >= total

        system = (
            "You are an expert interview coach. Evaluate the student's answer and provide the next step. "
            "Return ONLY valid JSON with: "
            "feedback (2-3 sentences on the answer — what was good, what to improve), "
            "answer_score (0-100), "
            f"is_complete ({str(is_last).lower()} if this was the last question, else false), "
            "next_question (empty string if complete, else the next interview question)"
        )
        hist = "\n".join(f"Q: {h['question']}\nA: {h['answer']}" for h in history)
        user = (
            f"Role: {role}\nType: {interview_type}\n"
            f"Question {turn_number}/{total}: {question}\n"
            f"Student's answer: {answer}\n\nPrevious Q&A:\n{hist}"
        )

        try:
            return _extract_json(ai_service._chat(system, user))
        except Exception:
            next_q = ""
            if not is_last:
                qs = MOCK_QUESTIONS.get(interview_type, MOCK_QUESTIONS["technical"])
                next_q = qs[turn_number] if turn_number < len(qs) else qs[-1]
            return {
                "feedback": MOCK_FEEDBACK[(turn_number - 1) % len(MOCK_FEEDBACK)],
                "answer_score": 70 + (turn_number * 3),
                "is_complete": is_last,
                "next_question": next_q,
            }

    def generate_report(
        self,
        name: str,
        role: str,
        interview_type: str,
        turns: list[dict[str, Any]],
    ) -> dict[str, Any]:
        transcript = "\n\n".join(
            f"Q{ t['turn_number']}: {t['question']}\nA: {t['answer']}\nFeedback: {t.get('feedback', '')}"
            for t in turns
        )
        system = (
            "You are an interview coach. Generate a final mock interview report. "
            "Return ONLY valid JSON with: "
            "technical_score (0-100), communication_score (0-100), overall_score (0-100), "
            "ai_feedback (detailed paragraph), "
            "improvement_plan (numbered list as single string, 4-5 actionable tips), "
            "strengths (comma-separated), weaknesses (comma-separated)"
        )
        user = f"Student: {name}\nRole: {role}\nType: {interview_type}\n\n{transcript[:6000]}"

        try:
            return _extract_json(ai_service._chat(system, user))
        except Exception:
            avg = sum(t.get("answer_score", 70) for t in turns) / max(len(turns), 1)
            return {
                "technical_score": round(avg, 1),
                "communication_score": round(avg + 5, 1),
                "overall_score": round(avg + 2, 1),
                "ai_feedback": f"{name}, you completed a solid mock interview. Your answers showed understanding of core concepts. Focus on structuring responses with specific examples and measurable outcomes.",
                "improvement_plan": "1. Use STAR method (Situation, Task, Action, Result)\n2. Practice speaking answers aloud for 2 minutes each\n3. Research the company and role before interviews\n4. Prepare 3 strong project stories\n5. Record yourself and review communication clarity",
                "strengths": "Enthusiasm, basic technical knowledge, willingness to learn",
                "weaknesses": "Needs more specific examples, improve answer structure, reduce filler words",
            }


mock_interview_ai = MockInterviewAI()
