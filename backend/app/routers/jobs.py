from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Candidate, Job, JobStatus, Recruiter
from app.schemas import JobCreate, JobResponse, JobUpdate
from app.services.subscription_service import check_limit

router = APIRouter(prefix="/api/jobs", tags=["jobs"])


def _job_response(job: Job, db: Session) -> JobResponse:
    count = db.query(Candidate).filter(Candidate.job_id == job.id).count()
    return JobResponse(
        id=job.id,
        recruiter_id=job.recruiter_id,
        title=job.title,
        department=job.department,
        description=job.description,
        requirements=job.requirements,
        status=job.status,
        created_at=job.created_at,
        candidate_count=count,
    )


@router.post("", response_model=JobResponse)
def create_job(
    payload: JobCreate,
    recruiter_id: int = Query(default=1),
    db: Session = Depends(get_db),
):
    recruiter = db.query(Recruiter).filter(Recruiter.id == recruiter_id).first()
    if not recruiter:
        recruiter = Recruiter(name="Demo Recruiter", email="demo@company.com", company="Demo Corp")
        db.add(recruiter)
        db.flush()

    check_limit(db, recruiter.id, "jobs")

    job = Job(recruiter_id=recruiter.id, **payload.model_dump())
    db.add(job)
    db.commit()
    db.refresh(job)
    return _job_response(job, db)


@router.get("", response_model=list[JobResponse])
def list_jobs(
    recruiter_id: int = Query(default=1),
    status: JobStatus | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Job).filter(Job.recruiter_id == recruiter_id)
    if status:
        query = query.filter(Job.status == status)
    jobs = query.order_by(Job.created_at.desc()).all()
    return [_job_response(j, db) for j in jobs]


@router.get("/{job_id}", response_model=JobResponse)
def get_job(job_id: int, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return _job_response(job, db)


@router.patch("/{job_id}", response_model=JobResponse)
def update_job(job_id: int, payload: JobUpdate, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(job, key, value)
    db.commit()
    db.refresh(job)
    return _job_response(job, db)


@router.delete("/{job_id}")
def delete_job(job_id: int, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    db.delete(job)
    db.commit()
    return {"message": "Job deleted"}
