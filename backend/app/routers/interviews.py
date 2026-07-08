from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Candidate, CandidateStatus, Interview, Job
from app.schemas import InterviewCreate, InterviewResponse
from app.services.ai_service import ai_service
from app.services.subscription_service import check_limit

router = APIRouter(prefix="/api/interviews", tags=["interviews"])


@router.get("/candidate/{candidate_id}/questions")
def get_interview_questions(candidate_id: int, db: Session = Depends(get_db)):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    job = db.query(Job).filter(Job.id == candidate.job_id).first()
    questions = ai_service.generate_interview_questions(
        job.title if job else "Software Engineer",
        job.requirements if job else "",
        candidate.skills,
    )
    return {"questions": questions}


@router.post("/candidate/{candidate_id}", response_model=InterviewResponse)
def conduct_interview(
    candidate_id: int,
    payload: InterviewCreate,
    db: Session = Depends(get_db),
):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    job = db.query(Job).filter(Job.id == candidate.job_id).first()
    check_limit(db, job.recruiter_id if job else 1, "interviews")

    questions_data = ai_service.generate_interview_questions(
        job.title if job else "Software Engineer",
        job.requirements if job else "",
        candidate.skills,
    )

    evaluation = ai_service.evaluate_interview(
        job.title if job else "Software Engineer",
        questions_data,
        payload.transcript,
        candidate.name,
    )

    interview = Interview(
        candidate_id=candidate_id,
        questions=questions_data,
        transcript=payload.transcript,
        ai_feedback=evaluation.get("ai_feedback", ""),
        technical_score=float(evaluation.get("technical_score", 0)),
        communication_score=float(evaluation.get("communication_score", 0)),
        overall_score=float(evaluation.get("overall_score", 0)),
        recommendation=evaluation.get("recommendation", ""),
    )
    db.add(interview)
    candidate.status = CandidateStatus.INTERVIEWED
    candidate.ranking_score = max(candidate.ranking_score, interview.overall_score)
    db.commit()
    db.refresh(interview)
    return interview


@router.get("/candidate/{candidate_id}", response_model=list[InterviewResponse])
def list_interviews(candidate_id: int, db: Session = Depends(get_db)):
    interviews = (
        db.query(Interview)
        .filter(Interview.candidate_id == candidate_id)
        .order_by(Interview.created_at.desc())
        .all()
    )
    return interviews
