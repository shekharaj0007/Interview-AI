from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Candidate, CandidateStatus, Job, JobStatus, Payment
from app.schemas import CandidateResponse, DashboardStats
from app.services.subscription_service import get_usage

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(
    recruiter_id: int = Query(default=1),
    db: Session = Depends(get_db),
):
    jobs = db.query(Job).filter(Job.recruiter_id == recruiter_id).all()
    job_ids = [j.id for j in jobs]

    total_candidates = 0
    shortlisted = 0
    interviewed = 0
    hired = 0
    rejected = 0
    scores = []
    pipeline = {s.value: 0 for s in CandidateStatus}
    candidates = []

    if job_ids:
        candidates = db.query(Candidate).filter(Candidate.job_id.in_(job_ids)).all()
        total_candidates = len(candidates)
        for c in candidates:
            pipeline[c.status.value] = pipeline.get(c.status.value, 0) + 1
        shortlisted = pipeline.get("shortlisted", 0)
        interviewed = pipeline.get("interviewed", 0)
        hired = pipeline.get("hired", 0)
        rejected = pipeline.get("rejected", 0)
        scores = [c.screening_score for c in candidates if c.screening_score > 0]

    top = []
    if job_ids:
        top_candidates = (
            db.query(Candidate)
            .filter(Candidate.job_id.in_(job_ids))
            .order_by(Candidate.ranking_score.desc())
            .limit(5)
            .all()
        )
        job_map = {j.id: j for j in jobs}
        top = [
            CandidateResponse(
                id=c.id,
                job_id=c.job_id,
                name=c.name,
                email=c.email,
                phone=c.phone,
                resume_filename=c.resume_filename,
                skills=c.skills,
                experience_years=c.experience_years,
                status=c.status,
                screening_score=c.screening_score,
                ranking_score=c.ranking_score,
                ai_summary=c.ai_summary,
                screening_notes=c.screening_notes,
                strengths=c.strengths,
                weaknesses=c.weaknesses,
                created_at=c.created_at,
                job_title=job_map[c.job_id].title if c.job_id in job_map else "",
            )
            for c in top_candidates
        ]

    weekly = []
    today = datetime.utcnow().date()
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        day_screenings = sum(
            1 for c in candidates
            if c.screening_score > 0 and c.created_at.date() == day
        )
        weekly.append({
            "date": day.isoformat(),
            "label": day.strftime("%a"),
            "screenings": day_screenings,
            "candidates": sum(1 for c in candidates if c.created_at.date() == day),
        })

    usage = get_usage(db, recruiter_id)
    if usage.get("expires_at"):
        usage["expires_at"] = usage["expires_at"].isoformat()

    month_start = datetime.utcnow().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    payments = (
        db.query(Payment)
        .filter(Payment.recruiter_id == recruiter_id, Payment.status == "captured")
        .order_by(Payment.created_at.desc())
        .limit(5)
        .all()
    )
    revenue_mtd = sum(
        p.amount for p in payments if p.created_at >= month_start
    )
    recent_payments = [
        {
            "id": p.id,
            "amount": p.amount,
            "currency": p.currency,
            "plan": p.plan,
            "status": p.status,
            "created_at": p.created_at.isoformat(),
        }
        for p in payments
    ]

    hire_rate = round((hired / total_candidates) * 100, 1) if total_candidates else 0.0

    return DashboardStats(
        total_jobs=len(jobs),
        open_jobs=sum(1 for j in jobs if j.status == JobStatus.OPEN),
        total_candidates=total_candidates,
        shortlisted=shortlisted,
        interviewed=interviewed,
        hired=hired,
        rejected=rejected,
        avg_screening_score=round(sum(scores) / len(scores), 1) if scores else 0.0,
        hire_rate=hire_rate,
        top_candidates=top,
        pipeline=pipeline,
        weekly_activity=weekly,
        subscription=usage,
        recent_payments=recent_payments,
        revenue_mtd=revenue_mtd,
    )
