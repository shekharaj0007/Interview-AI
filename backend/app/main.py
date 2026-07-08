from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, engine
from app.models import (  # noqa: F401
    Candidate,
    CandidateStatus,
    Interview,
    Job,
    MockInterviewSession,
    MockInterviewTurn,
    Payment,
    Recruiter,
)
from app.routers import billing, candidates, dashboard, interviews, jobs, mock_interview, recruiters


def seed_demo_data():
    from app.database import SessionLocal

    db = SessionLocal()
    try:
        if db.query(Recruiter).first():
            return

        recruiter = Recruiter(
            name="Priya Sharma",
            email="priya@techhire.com",
            company="TechHire Solutions",
        )
        db.add(recruiter)
        db.flush()

        job = Job(
            recruiter_id=recruiter.id,
            title="Senior Full Stack Developer",
            department="Engineering",
            description="Build scalable web applications using React and Python.",
            requirements=(
                "3+ years experience with React and Python\n"
                "Experience with FastAPI or Django\n"
                "Strong SQL and REST API knowledge\n"
                "Good communication skills"
            ),
        )
        db.add(job)
        db.flush()

        demo_candidates = [
            Candidate(
                job_id=job.id,
                name="Arjun Mehta",
                email="arjun@email.com",
                phone="+91 98765 43210",
                resume_text=(
                    "Arjun Mehta - Full Stack Developer\n"
                    "3.5 years building React and Python applications.\n"
                    "Skills: React, Python, FastAPI, PostgreSQL, Docker\n"
                    "Led team of 3 on e-commerce platform."
                ),
                skills="React, Python, FastAPI, PostgreSQL",
                experience_years=3.5,
                screening_score=85.0,
                ranking_score=88.0,
                ai_summary="Strong full-stack profile with relevant stack match.",
                status=CandidateStatus.SHORTLISTED,
            ),
            Candidate(
                job_id=job.id,
                name="Sneha Patel",
                email="sneha@email.com",
                phone="+91 87654 32109",
                resume_text=(
                    "Sneha Patel - Frontend Developer\n"
                    "2 years React experience, basic Node.js.\n"
                    "Skills: React, JavaScript, CSS, Git"
                ),
                skills="React, JavaScript, CSS",
                experience_years=2.0,
                screening_score=62.0,
                ranking_score=60.0,
                ai_summary="Frontend-focused; limited backend experience for this role.",
                status=CandidateStatus.NEW,
            ),
        ]
        db.add_all(demo_candidates)
        db.commit()
    finally:
        db.close()


def migrate_db():
    from sqlalchemy import inspect, text

    insp = inspect(engine)
    if "recruiters" not in insp.get_table_names():
        return
    cols = {c["name"] for c in insp.get_columns("recruiters")}
    migrations = [
        ("plan", "VARCHAR(20) DEFAULT 'free'"),
        ("subscription_status", "VARCHAR(20) DEFAULT 'active'"),
        ("subscription_expires_at", "DATETIME"),
        ("screenings_used", "INTEGER DEFAULT 0"),
        ("interviews_used", "INTEGER DEFAULT 0"),
    ]
    with engine.connect() as conn:
        for col, typedef in migrations:
            if col not in cols:
                conn.execute(text(f"ALTER TABLE recruiters ADD COLUMN {col} {typedef}"))
        conn.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    migrate_db()
    seed_demo_data()
    yield


app = FastAPI(
    title="AI Mock Interview Platform",
    description="Practice mock interviews with AI — get questions, reply by voice or text, receive feedback and scorecard",
    version="2.0.0",
    lifespan=lifespan,
)

origins = [o.strip() for o in settings.cors_origins.split(",")]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(mock_interview.router)
app.include_router(billing.router)
app.include_router(recruiters.router)
app.include_router(jobs.router)
app.include_router(candidates.router)
app.include_router(interviews.router)
app.include_router(dashboard.router)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "AI Mock Interview Platform"}
