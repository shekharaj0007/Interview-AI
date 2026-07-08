from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Candidate, CandidateStatus, Job
from app.schemas import CandidateCreate, CandidateResponse, CandidateUpdate, ScreeningResult
from app.services.ai_service import ai_service
from app.services.subscription_service import check_limit
from app.services.resume_parser import extract_contact_info, parse_resume

router = APIRouter(prefix="/api/candidates", tags=["candidates"])


def _candidate_response(candidate: Candidate, job: Job | None = None) -> CandidateResponse:
    return CandidateResponse(
        id=candidate.id,
        job_id=candidate.job_id,
        name=candidate.name,
        email=candidate.email,
        phone=candidate.phone,
        resume_filename=candidate.resume_filename,
        skills=candidate.skills,
        experience_years=candidate.experience_years,
        status=candidate.status,
        screening_score=candidate.screening_score,
        ranking_score=candidate.ranking_score,
        ai_summary=candidate.ai_summary,
        screening_notes=candidate.screening_notes,
        strengths=candidate.strengths,
        weaknesses=candidate.weaknesses,
        created_at=candidate.created_at,
        job_title=job.title if job else "",
    )


@router.post("/job/{job_id}", response_model=CandidateResponse)
def add_candidate(job_id: int, payload: CandidateCreate, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    candidate = Candidate(job_id=job_id, **payload.model_dump())
    db.add(candidate)
    db.commit()
    db.refresh(candidate)
    return _candidate_response(candidate, job)


@router.post("/job/{job_id}/upload", response_model=CandidateResponse)
async def upload_resume(
    job_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    check_limit(db, job.recruiter_id, "screenings")

    content = await file.read()
    try:
        resume_text = parse_resume(content, file.filename or "resume.pdf")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    contact = extract_contact_info(resume_text)
    candidate = Candidate(
        job_id=job_id,
        name=contact["name"],
        email=contact["email"],
        phone=contact["phone"],
        resume_text=resume_text,
        resume_filename=file.filename or "",
    )
    db.add(candidate)
    db.commit()
    db.refresh(candidate)
    return _candidate_response(candidate, job)


@router.get("/job/{job_id}", response_model=list[CandidateResponse])
def list_candidates(job_id: int, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    candidates = (
        db.query(Candidate)
        .filter(Candidate.job_id == job_id)
        .order_by(Candidate.ranking_score.desc(), Candidate.screening_score.desc())
        .all()
    )
    return [_candidate_response(c, job) for c in candidates]


@router.get("/{candidate_id}", response_model=CandidateResponse)
def get_candidate(candidate_id: int, db: Session = Depends(get_db)):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    job = db.query(Job).filter(Job.id == candidate.job_id).first()
    return _candidate_response(candidate, job)


@router.patch("/{candidate_id}", response_model=CandidateResponse)
def update_candidate(
    candidate_id: int,
    payload: CandidateUpdate,
    db: Session = Depends(get_db),
):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    if payload.status:
        candidate.status = payload.status
    db.commit()
    db.refresh(candidate)
    job = db.query(Job).filter(Job.id == candidate.job_id).first()
    return _candidate_response(candidate, job)


@router.post("/{candidate_id}/screen", response_model=ScreeningResult)
def screen_candidate(candidate_id: int, db: Session = Depends(get_db)):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    if not candidate.resume_text:
        raise HTTPException(status_code=400, detail="No resume text to screen")

    job = db.query(Job).filter(Job.id == candidate.job_id).first()
    check_limit(db, job.recruiter_id if job else 1, "screenings")

    result = ai_service.screen_resume(
        candidate.resume_text,
        job.title if job else "Open Role",
        job.requirements if job else "",
    )

    status_map = {
        "shortlisted": CandidateStatus.SHORTLISTED,
        "rejected": CandidateStatus.REJECTED,
        "new": CandidateStatus.NEW,
    }
    recommended = result.get("recommended_status", "new").lower()

    candidate.screening_score = float(result.get("screening_score", 0))
    candidate.ranking_score = float(result.get("ranking_score", candidate.screening_score))
    candidate.ai_summary = result.get("ai_summary", "")
    candidate.screening_notes = result.get("screening_notes", "")
    candidate.strengths = result.get("strengths", "")
    candidate.weaknesses = result.get("weaknesses", "")
    candidate.skills = result.get("skills", "")
    candidate.experience_years = float(result.get("experience_years", 0))
    candidate.status = CandidateStatus.SCREENING
    if recommended in status_map:
        candidate.status = status_map[recommended]

    db.commit()
    db.refresh(candidate)

    return ScreeningResult(
        screening_score=candidate.screening_score,
        ranking_score=candidate.ranking_score,
        ai_summary=candidate.ai_summary,
        screening_notes=candidate.screening_notes,
        strengths=candidate.strengths,
        weaknesses=candidate.weaknesses,
        skills=candidate.skills,
        experience_years=candidate.experience_years,
        status=candidate.status,
    )


@router.post("/job/{job_id}/rank")
def rank_candidates(job_id: int, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    candidates = db.query(Candidate).filter(Candidate.job_id == job_id).all()
    if not candidates:
        return {"message": "No candidates to rank", "rankings": []}

    payload = [
        {
            "candidate_id": c.id,
            "name": c.name,
            "screening_score": c.screening_score,
            "skills": c.skills,
            "experience_years": c.experience_years,
            "summary": c.ai_summary,
        }
        for c in candidates
    ]

    rankings = ai_service.rank_candidates(job.title, job.requirements, payload)
    ranking_map = {r["candidate_id"]: r for r in rankings}

    for candidate in candidates:
        if candidate.id in ranking_map:
            candidate.ranking_score = float(ranking_map[candidate.id].get("ranking_score", candidate.ranking_score))
        elif candidate.screening_score:
            candidate.ranking_score = candidate.screening_score

    db.commit()
    updated = (
        db.query(Candidate)
        .filter(Candidate.job_id == job_id)
        .order_by(Candidate.ranking_score.desc())
        .all()
    )
    return {
        "rankings": [
            {
                "candidate_id": c.id,
                "name": c.name,
                "ranking_score": c.ranking_score,
                "status": c.status.value,
            }
            for c in updated
        ]
    }
