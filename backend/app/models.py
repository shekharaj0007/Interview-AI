import enum
from datetime import datetime

from sqlalchemy import (
    Column,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.database import Base


class JobStatus(str, enum.Enum):
    OPEN = "open"
    CLOSED = "closed"
    DRAFT = "draft"


class CandidateStatus(str, enum.Enum):
    NEW = "new"
    SCREENING = "screening"
    SHORTLISTED = "shortlisted"
    INTERVIEWED = "interviewed"
    REJECTED = "rejected"
    HIRED = "hired"


class Recruiter(Base):
    __tablename__ = "recruiters"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    company = Column(String(200), default="")
    plan = Column(String(20), default="free")
    subscription_status = Column(String(20), default="active")
    subscription_expires_at = Column(DateTime, nullable=True)
    screenings_used = Column(Integer, default=0)
    interviews_used = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    jobs = relationship("Job", back_populates="recruiter")
    payments = relationship("Payment", back_populates="recruiter")


class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    recruiter_id = Column(Integer, ForeignKey("recruiters.id"), nullable=False)
    title = Column(String(200), nullable=False)
    department = Column(String(120), default="")
    description = Column(Text, default="")
    requirements = Column(Text, default="")
    status = Column(Enum(JobStatus), default=JobStatus.OPEN)
    created_at = Column(DateTime, default=datetime.utcnow)

    recruiter = relationship("Recruiter", back_populates="jobs")
    candidates = relationship("Candidate", back_populates="job", cascade="all, delete-orphan")


class Candidate(Base):
    __tablename__ = "candidates"

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id"), nullable=False)
    name = Column(String(120), nullable=False)
    email = Column(String(255), nullable=False)
    phone = Column(String(30), default="")
    resume_text = Column(Text, default="")
    resume_filename = Column(String(255), default="")
    skills = Column(Text, default="")
    experience_years = Column(Float, default=0.0)
    status = Column(Enum(CandidateStatus), default=CandidateStatus.NEW)
    screening_score = Column(Float, default=0.0)
    ranking_score = Column(Float, default=0.0)
    ai_summary = Column(Text, default="")
    screening_notes = Column(Text, default="")
    strengths = Column(Text, default="")
    weaknesses = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    job = relationship("Job", back_populates="candidates")
    interviews = relationship("Interview", back_populates="candidate", cascade="all, delete-orphan")


class Interview(Base):
    __tablename__ = "interviews"

    id = Column(Integer, primary_key=True, index=True)
    candidate_id = Column(Integer, ForeignKey("candidates.id"), nullable=False)
    questions = Column(Text, default="")
    transcript = Column(Text, default="")
    ai_feedback = Column(Text, default="")
    technical_score = Column(Float, default=0.0)
    communication_score = Column(Float, default=0.0)
    overall_score = Column(Float, default=0.0)
    recommendation = Column(String(50), default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    candidate = relationship("Candidate", back_populates="interviews")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    recruiter_id = Column(Integer, ForeignKey("recruiters.id"), nullable=False)
    amount = Column(Integer, nullable=False)
    currency = Column(String(10), default="INR")
    plan = Column(String(20), nullable=False)
    status = Column(String(20), default="pending")
    provider = Column(String(20), default="razorpay")
    order_id = Column(String(255), default="")
    payment_id = Column(String(255), default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    recruiter = relationship("Recruiter", back_populates="payments")


class MockInterviewSession(Base):
    __tablename__ = "mock_interview_sessions"

    id = Column(Integer, primary_key=True, index=True)
    student_name = Column(String(120), nullable=False)
    target_role = Column(String(200), nullable=False)
    interview_type = Column(String(50), default="technical")
    experience_level = Column(String(50), default="fresher")
    status = Column(String(20), default="active")
    current_question = Column(Text, default="")
    question_number = Column(Integer, default=0)
    total_questions = Column(Integer, default=5)
    technical_score = Column(Float, default=0.0)
    communication_score = Column(Float, default=0.0)
    overall_score = Column(Float, default=0.0)
    ai_feedback = Column(Text, default="")
    improvement_plan = Column(Text, default="")
    strengths = Column(Text, default="")
    weaknesses = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    turns = relationship("MockInterviewTurn", back_populates="session", cascade="all, delete-orphan")


class MockInterviewTurn(Base):
    __tablename__ = "mock_interview_turns"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("mock_interview_sessions.id"), nullable=False)
    turn_number = Column(Integer, nullable=False)
    question = Column(Text, nullable=False)
    answer = Column(Text, default="")
    ai_feedback = Column(Text, default="")
    answer_score = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)

    session = relationship("MockInterviewSession", back_populates="turns")
