import io
import json
import re
from typing import Any

from openai import OpenAI

from app.config import settings

try:
    import anthropic
except ImportError:
    anthropic = None

try:
    import google.generativeai as genai
except ImportError:
    genai = None


def _extract_json(text: str) -> dict[str, Any]:
    text = text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\n?", "", text)
        text = re.sub(r"\n?```$", "", text)
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if match:
            return json.loads(match.group())
        raise


class AIService:
    def __init__(self):
        self.provider = settings.ai_provider.lower()
        self._openai = None
        self._gemini = None
        self._anthropic = None

        if settings.openai_api_key:
            self._openai = OpenAI(api_key=settings.openai_api_key)
        if settings.anthropic_api_key and anthropic:
            self._anthropic = anthropic.Anthropic(api_key=settings.anthropic_api_key)
        if settings.gemini_api_key and genai:
            genai.configure(api_key=settings.gemini_api_key)
            self._gemini = genai.GenerativeModel("gemini-1.5-flash")

    def _chat(self, system: str, user: str) -> str:
        if self.provider == "anthropic" and self._anthropic:
            response = self._anthropic.messages.create(
                model="claude-sonnet-4-20250514",
                max_tokens=2048,
                system=system,
                messages=[{"role": "user", "content": user}],
            )
            return response.content[0].text if response.content else ""

        if self.provider == "gemini" and self._gemini:
            response = self._gemini.generate_content(f"{system}\n\n{user}")
            return response.text or ""

        if self._openai:
            response = self._openai.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": system},
                    {"role": "user", "content": user},
                ],
                temperature=0.3,
            )
            return response.choices[0].message.content or ""

        return self._mock_response(system, user)

    def _mock_response(self, system: str, user: str) -> str:
        if "screen" in system.lower() or "resume" in system.lower():
            return json.dumps(
                {
                    "screening_score": 78.5,
                    "ranking_score": 82.0,
                    "ai_summary": "Strong full-stack developer with 3+ years experience in React and Python. Good match for the role with solid project portfolio.",
                    "screening_notes": "Candidate demonstrates relevant skills and experience. Resume is well-structured with measurable achievements.",
                    "strengths": "React, Python, FastAPI, team collaboration, problem-solving",
                    "weaknesses": "Limited cloud/DevOps exposure, no leadership experience mentioned",
                    "skills": "React, Python, JavaScript, SQL, REST APIs, Git",
                    "experience_years": 3.5,
                    "recommended_status": "shortlisted",
                }
            )
        if "interview" in system.lower():
            return json.dumps(
                {
                    "technical_score": 75.0,
                    "communication_score": 82.0,
                    "overall_score": 78.5,
                    "ai_feedback": "Candidate showed good understanding of core concepts. Answers were clear and structured. Could improve depth on system design topics.",
                    "recommendation": "Proceed to next round",
                    "questions": "1. Explain REST vs GraphQL\n2. How do you handle state in React?\n3. Describe a challenging bug you fixed",
                }
            )
        if "rank" in system.lower():
            return json.dumps({"rankings": []})
        return "{}"

    def screen_resume(
        self,
        resume_text: str,
        job_title: str,
        job_requirements: str,
    ) -> dict[str, Any]:
        system = (
            "You are an expert technical recruiter AI. Analyze resumes against job requirements. "
            "Return ONLY valid JSON with keys: screening_score (0-100), ranking_score (0-100), "
            "ai_summary (2-3 sentences), screening_notes, strengths (comma-separated), "
            "weaknesses (comma-separated), skills (comma-separated), experience_years (number), "
            "recommended_status (new|shortlisted|rejected)."
        )
        user = f"Job: {job_title}\nRequirements:\n{job_requirements}\n\nResume:\n{resume_text[:8000]}"
        result = _extract_json(self._chat(system, user))
        return result

    def generate_interview_questions(
        self,
        job_title: str,
        job_requirements: str,
        candidate_skills: str,
    ) -> str:
        system = (
            "Generate 5 technical interview questions tailored to the role and candidate. "
            "Return ONLY valid JSON: {\"questions\": \"numbered list as single string\"}"
        )
        user = f"Role: {job_title}\nRequirements: {job_requirements}\nCandidate skills: {candidate_skills}"
        result = _extract_json(self._chat(system, user))
        return result.get("questions", "1. Tell me about your experience.\n2. Describe a recent project.")

    def evaluate_interview(
        self,
        job_title: str,
        questions: str,
        transcript: str,
        candidate_name: str,
    ) -> dict[str, Any]:
        system = (
            "You are an interview evaluator. Score the candidate's interview performance. "
            "Return ONLY valid JSON with: technical_score (0-100), communication_score (0-100), "
            "overall_score (0-100), ai_feedback (detailed paragraph), recommendation (Hire|Proceed|Reject)."
        )
        user = (
            f"Candidate: {candidate_name}\nRole: {job_title}\n"
            f"Questions:\n{questions}\n\nTranscript:\n{transcript[:6000]}"
        )
        return _extract_json(self._chat(system, user))

    def rank_candidates(
        self,
        job_title: str,
        job_requirements: str,
        candidates: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        if not candidates:
            return []

        system = (
            "Rank candidates for a job opening. Return ONLY valid JSON: "
            "{\"rankings\": [{\"candidate_id\": int, \"ranking_score\": float, \"reason\": string}]}"
        )
        user = (
            f"Job: {job_title}\nRequirements: {job_requirements}\n\n"
            f"Candidates: {json.dumps(candidates)}"
        )
        result = _extract_json(self._chat(system, user))
        return result.get("rankings", [])


ai_service = AIService()
