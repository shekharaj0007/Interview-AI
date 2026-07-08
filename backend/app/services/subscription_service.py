from datetime import datetime, timedelta

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models import Candidate, Interview, Job, Recruiter
from app.services.plans import get_plan


def get_recruiter(db: Session, recruiter_id: int) -> Recruiter:
    recruiter = db.query(Recruiter).filter(Recruiter.id == recruiter_id).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    return recruiter


def get_usage(db: Session, recruiter_id: int) -> dict:
    recruiter = get_recruiter(db, recruiter_id)
    plan = get_plan(recruiter.plan or "free")

    jobs_count = db.query(Job).filter(Job.recruiter_id == recruiter_id).count()
    job_ids = [j.id for j in db.query(Job).filter(Job.recruiter_id == recruiter_id).all()]

    screenings = recruiter.screenings_used or 0
    interviews = recruiter.interviews_used or 0

    if job_ids:
        screened = (
            db.query(Candidate)
            .filter(Candidate.job_id.in_(job_ids), Candidate.screening_score > 0)
            .count()
        )
        screenings = max(screenings, screened)

        iv_count = (
            db.query(Interview)
            .join(Candidate, Interview.candidate_id == Candidate.id)
            .filter(Candidate.job_id.in_(job_ids))
            .count()
        )
        interviews = max(interviews, iv_count)

    def pct(used: int, limit: int) -> float:
        if limit < 0:
            return 0.0
        return min(100.0, round((used / limit) * 100, 1)) if limit else 0.0

    return {
        "plan": recruiter.plan or "free",
        "plan_name": plan["name"],
        "status": recruiter.subscription_status or "active",
        "expires_at": recruiter.subscription_expires_at,
        "jobs_used": jobs_count,
        "jobs_limit": plan["jobs_limit"],
        "screenings_used": screenings,
        "screenings_limit": plan["screenings_limit"],
        "interviews_used": interviews,
        "interviews_limit": plan["interviews_limit"],
        "jobs_pct": pct(jobs_count, plan["jobs_limit"]),
        "screenings_pct": pct(screenings, plan["screenings_limit"]),
        "interviews_pct": pct(interviews, plan["interviews_limit"]),
    }


def activate_plan(db: Session, recruiter_id: int, plan_id: str) -> Recruiter:
    recruiter = get_recruiter(db, recruiter_id)
    recruiter.plan = plan_id
    recruiter.subscription_status = "active"
    recruiter.subscription_expires_at = datetime.utcnow() + timedelta(days=30)
    recruiter.screenings_used = 0
    recruiter.interviews_used = 0
    db.commit()
    db.refresh(recruiter)
    return recruiter


def check_limit(db: Session, recruiter_id: int, resource: str) -> None:
    usage = get_usage(db, recruiter_id)
    checks = {
        "jobs": (usage["jobs_used"], usage["jobs_limit"]),
        "screenings": (usage["screenings_used"], usage["screenings_limit"]),
        "interviews": (usage["interviews_used"], usage["interviews_limit"]),
    }
    used, limit = checks.get(resource, (0, -1))
    if limit >= 0 and used >= limit:
        raise HTTPException(
            status_code=402,
            detail=f"{resource.capitalize()} limit reached. Upgrade your plan to continue.",
        )
