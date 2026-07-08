from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Recruiter
from app.schemas import RecruiterCreate, RecruiterResponse

router = APIRouter(prefix="/api/recruiters", tags=["recruiters"])


@router.post("", response_model=RecruiterResponse)
def create_recruiter(payload: RecruiterCreate, db: Session = Depends(get_db)):
    existing = db.query(Recruiter).filter(Recruiter.email == payload.email).first()
    if existing:
        return existing
    recruiter = Recruiter(**payload.model_dump())
    db.add(recruiter)
    db.commit()
    db.refresh(recruiter)
    return recruiter


@router.get("/{recruiter_id}", response_model=RecruiterResponse)
def get_recruiter(recruiter_id: int, db: Session = Depends(get_db)):
    recruiter = db.query(Recruiter).filter(Recruiter.id == recruiter_id).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    return recruiter
