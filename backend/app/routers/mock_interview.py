from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import MockInterviewSession, MockInterviewTurn
from app.schemas_mock import (
    AnswerResultResponse,
    MockSessionResponse,
    MockTurnResponse,
    StartMockInterviewRequest,
    SubmitAnswerRequest,
)
from app.services.mock_interview_ai import mock_interview_ai

router = APIRouter(prefix="/api/mock-interview", tags=["mock-interview"])


def _session_response(session: MockInterviewSession, opening: str = "") -> MockSessionResponse:
    turns = [
        MockTurnResponse(
            id=t.id,
            turn_number=t.turn_number,
            question=t.question,
            answer=t.answer,
            ai_feedback=t.ai_feedback,
            answer_score=t.answer_score,
        )
        for t in sorted(session.turns, key=lambda x: x.turn_number)
    ]
    return MockSessionResponse(
        id=session.id,
        student_name=session.student_name,
        target_role=session.target_role,
        interview_type=session.interview_type,
        experience_level=session.experience_level,
        status=session.status,
        current_question=session.current_question,
        question_number=session.question_number,
        total_questions=session.total_questions,
        opening_message=opening,
        technical_score=session.technical_score,
        communication_score=session.communication_score,
        overall_score=session.overall_score,
        ai_feedback=session.ai_feedback,
        improvement_plan=session.improvement_plan,
        strengths=session.strengths,
        weaknesses=session.weaknesses,
        turns=turns,
        created_at=session.created_at,
    )


@router.post("/start", response_model=MockSessionResponse)
def start_interview(payload: StartMockInterviewRequest, db: Session = Depends(get_db)):
    first_q = mock_interview_ai.get_first_question(
        payload.target_role, payload.interview_type, payload.experience_level
    )
    opening = mock_interview_ai.opening_message(
        payload.student_name, payload.target_role, payload.interview_type
    )

    session = MockInterviewSession(
        student_name=payload.student_name,
        target_role=payload.target_role,
        interview_type=payload.interview_type,
        experience_level=payload.experience_level,
        current_question=first_q,
        question_number=1,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return _session_response(session, opening)


@router.post("/{session_id}/answer", response_model=AnswerResultResponse)
def submit_answer(
    session_id: int,
    payload: SubmitAnswerRequest,
    db: Session = Depends(get_db),
):
    session = db.query(MockInterviewSession).filter(MockInterviewSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    if session.status == "completed":
        raise HTTPException(status_code=400, detail="Interview already completed")

    history = [
        {"question": t.question, "answer": t.answer}
        for t in sorted(session.turns, key=lambda x: x.turn_number)
    ]

    result = mock_interview_ai.process_answer(
        session.target_role,
        session.interview_type,
        session.current_question,
        payload.answer,
        session.question_number,
        session.total_questions,
        history,
    )

    turn = MockInterviewTurn(
        session_id=session.id,
        turn_number=session.question_number,
        question=session.current_question,
        answer=payload.answer,
        ai_feedback=result.get("feedback", ""),
        answer_score=float(result.get("answer_score", 0)),
    )
    db.add(turn)

    is_complete = result.get("is_complete", False) or session.question_number >= session.total_questions

    if is_complete:
        db.flush()
        all_turns = [
            {
                "turn_number": t.turn_number,
                "question": t.question,
                "answer": t.answer,
                "feedback": t.ai_feedback,
                "answer_score": t.answer_score,
            }
            for t in session.turns
        ]
        all_turns.append({
            "turn_number": turn.turn_number,
            "question": turn.question,
            "answer": turn.answer,
            "feedback": turn.ai_feedback,
            "answer_score": turn.answer_score,
        })

        report = mock_interview_ai.generate_report(
            session.student_name,
            session.target_role,
            session.interview_type,
            all_turns,
        )
        session.status = "completed"
        session.current_question = ""
        session.technical_score = float(report.get("technical_score", 0))
        session.communication_score = float(report.get("communication_score", 0))
        session.overall_score = float(report.get("overall_score", 0))
        session.ai_feedback = report.get("ai_feedback", "")
        session.improvement_plan = report.get("improvement_plan", "")
        session.strengths = report.get("strengths", "")
        session.weaknesses = report.get("weaknesses", "")
    else:
        session.question_number += 1
        session.current_question = result.get("next_question", "Tell me more about your experience.")

    db.commit()
    db.refresh(session)

    return AnswerResultResponse(
        feedback=result.get("feedback", ""),
        answer_score=float(result.get("answer_score", 0)),
        is_complete=is_complete,
        next_question=session.current_question if not is_complete else "",
        session=_session_response(session),
    )


@router.get("/{session_id}", response_model=MockSessionResponse)
def get_session(session_id: int, db: Session = Depends(get_db)):
    session = db.query(MockInterviewSession).filter(MockInterviewSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    return _session_response(session)
