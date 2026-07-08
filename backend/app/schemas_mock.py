from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class StartMockInterviewRequest(BaseModel):
    student_name: str = Field(..., min_length=2, max_length=120)
    target_role: str = Field(..., min_length=2, max_length=200)
    interview_type: str = Field(default="technical", pattern="^(technical|hr|behavioral)$")
    experience_level: str = Field(default="fresher", pattern="^(fresher|junior|mid)$")


class SubmitAnswerRequest(BaseModel):
    answer: str = Field(..., min_length=3)


class MockTurnResponse(BaseModel):
    id: int
    turn_number: int
    question: str
    answer: str
    ai_feedback: str
    answer_score: float

    class Config:
        from_attributes = True


class MockSessionResponse(BaseModel):
    id: int
    student_name: str
    target_role: str
    interview_type: str
    experience_level: str
    status: str
    current_question: str
    question_number: int
    total_questions: int
    opening_message: str = ""
    technical_score: float = 0
    communication_score: float = 0
    overall_score: float = 0
    ai_feedback: str = ""
    improvement_plan: str = ""
    strengths: str = ""
    weaknesses: str = ""
    turns: list[MockTurnResponse] = []
    created_at: datetime

    class Config:
        from_attributes = True


class AnswerResultResponse(BaseModel):
    feedback: str
    answer_score: float
    is_complete: bool
    next_question: str = ""
    session: MockSessionResponse
