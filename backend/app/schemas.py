from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field

from app.models import CandidateStatus, JobStatus


class RecruiterCreate(BaseModel):
    name: str
    email: EmailStr
    company: str = ""


class RecruiterResponse(BaseModel):
    id: int
    name: str
    email: str
    company: str
    created_at: datetime

    class Config:
        from_attributes = True


class JobCreate(BaseModel):
    title: str
    department: str = ""
    description: str = ""
    requirements: str = ""
    status: JobStatus = JobStatus.OPEN


class JobUpdate(BaseModel):
    title: Optional[str] = None
    department: Optional[str] = None
    description: Optional[str] = None
    requirements: Optional[str] = None
    status: Optional[JobStatus] = None


class JobResponse(BaseModel):
    id: int
    recruiter_id: int
    title: str
    department: str
    description: str
    requirements: str
    status: JobStatus
    created_at: datetime
    candidate_count: int = 0

    class Config:
        from_attributes = True


class CandidateCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str = ""
    resume_text: str = ""


class CandidateUpdate(BaseModel):
    status: Optional[CandidateStatus] = None


class CandidateResponse(BaseModel):
    id: int
    job_id: int
    name: str
    email: str
    phone: str
    resume_filename: str
    skills: str
    experience_years: float
    status: CandidateStatus
    screening_score: float
    ranking_score: float
    ai_summary: str
    screening_notes: str
    strengths: str
    weaknesses: str
    created_at: datetime
    job_title: str = ""

    class Config:
        from_attributes = True


class ScreeningResult(BaseModel):
    screening_score: float
    ranking_score: float
    ai_summary: str
    screening_notes: str
    strengths: str
    weaknesses: str
    skills: str
    experience_years: float
    status: CandidateStatus


class InterviewCreate(BaseModel):
    transcript: str = Field(..., min_length=10)


class InterviewResponse(BaseModel):
    id: int
    candidate_id: int
    questions: str
    transcript: str
    ai_feedback: str
    technical_score: float
    communication_score: float
    overall_score: float
    recommendation: str
    created_at: datetime

    class Config:
        from_attributes = True


class DashboardStats(BaseModel):
    total_jobs: int
    open_jobs: int
    total_candidates: int
    shortlisted: int
    interviewed: int
    hired: int
    rejected: int
    avg_screening_score: float
    hire_rate: float
    top_candidates: list[CandidateResponse]
    pipeline: dict[str, int]
    weekly_activity: list[dict]
    subscription: Optional[dict] = None
    recent_payments: list[dict] = []
    revenue_mtd: int = 0


class PlanResponse(BaseModel):
    id: str
    name: str
    price_inr: int
    price_usd: int
    price_inr_display: str
    price_usd_display: str
    interval: str
    jobs_limit: int
    screenings_limit: int
    interviews_limit: int
    features: list[str]
    popular: bool = False


class SubscriptionUsage(BaseModel):
    plan: str
    plan_name: str
    status: str
    expires_at: Optional[datetime] = None
    jobs_used: int
    jobs_limit: int
    screenings_used: int
    screenings_limit: int
    interviews_used: int
    interviews_limit: int
    jobs_pct: float
    screenings_pct: float
    interviews_pct: float


class CreateOrderRequest(BaseModel):
    plan: str = Field(..., pattern="^(pro|enterprise)$")
    provider: str = Field(default="razorpay", pattern="^(razorpay|stripe)$")


class CreateOrderResponse(BaseModel):
    provider: str
    order_id: str = ""
    session_id: str = ""
    checkout_url: str = ""
    amount: int = 0
    currency: str = "INR"
    key_id: str = ""
    plan: str
    plan_name: str = ""
    mock: bool = False


class VerifyPaymentRequest(BaseModel):
    order_id: str
    payment_id: str
    signature: str = ""
    plan: str


class PaymentResponse(BaseModel):
    id: int
    amount: int
    currency: str
    plan: str
    status: str
    provider: str
    order_id: str
    payment_id: str
    created_at: datetime

    class Config:
        from_attributes = True


class RankCandidatesRequest(BaseModel):
    job_id: int
