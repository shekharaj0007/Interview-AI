from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import Payment, Recruiter
from app.schemas import (
    CreateOrderRequest,
    CreateOrderResponse,
    PaymentResponse,
    PlanResponse,
    SubscriptionUsage,
    VerifyPaymentRequest,
)
from app.services.payment_service import payment_service
from app.services.subscription_service import activate_plan, get_recruiter, get_usage

router = APIRouter(prefix="/api/billing", tags=["billing"])


@router.get("/plans", response_model=list[PlanResponse])
def list_plans():
    return payment_service.list_plans()


@router.get("/subscription", response_model=SubscriptionUsage)
def get_subscription(
    recruiter_id: int = Query(default=1),
    db: Session = Depends(get_db),
):
    usage = get_usage(db, recruiter_id)
    return SubscriptionUsage(**usage)


@router.post("/create-order", response_model=CreateOrderResponse)
def create_order(
    payload: CreateOrderRequest,
    recruiter_id: int = Query(default=1),
    db: Session = Depends(get_db),
):
    get_recruiter(db, recruiter_id)

    if payload.provider == "stripe":
        result = payment_service.create_stripe_session(
            payload.plan,
            recruiter_id,
            f"{settings.frontend_url}/billing?success=1",
            f"{settings.frontend_url}/pricing?cancelled=1",
        )
        payment = Payment(
            recruiter_id=recruiter_id,
            amount=get_plan_amount(payload.plan, "usd"),
            currency="USD",
            plan=payload.plan,
            status="pending",
            provider="stripe",
            order_id=result["session_id"],
        )
        db.add(payment)
        db.commit()
        return CreateOrderResponse(
            provider=result["provider"],
            session_id=result.get("session_id", ""),
            checkout_url=result.get("checkout_url", ""),
            plan=result["plan"],
            mock=result.get("mock", False),
        )

    result = payment_service.create_razorpay_order(payload.plan, recruiter_id)
    payment = Payment(
        recruiter_id=recruiter_id,
        amount=result["amount"],
        currency=result["currency"],
        plan=payload.plan,
        status="pending",
        provider="razorpay",
        order_id=result["order_id"],
    )
    db.add(payment)
    db.commit()
    return CreateOrderResponse(
        provider=result["provider"],
        order_id=result.get("order_id", ""),
        amount=result.get("amount", 0),
        currency=result.get("currency", "INR"),
        key_id=result.get("key_id", ""),
        plan=result["plan"],
        plan_name=result.get("plan_name", ""),
        mock=result.get("mock", False),
    )


def get_plan_amount(plan_id: str, currency: str) -> int:
    from app.services.plans import get_plan

    plan = get_plan(plan_id)
    return plan["price_usd"] if currency == "usd" else plan["price_inr"]


@router.post("/verify")
def verify_payment(
    payload: VerifyPaymentRequest,
    recruiter_id: int = Query(default=1),
    db: Session = Depends(get_db),
):
    payment = (
        db.query(Payment)
        .filter(
            Payment.recruiter_id == recruiter_id,
            Payment.order_id == payload.order_id,
        )
        .first()
    )
    if not payment:
        raise HTTPException(status_code=404, detail="Payment order not found")

    if payment.status == "captured":
        return {"message": "Already verified", "plan": payment.plan}

    valid = payment_service.verify_razorpay_payment(
        payload.order_id,
        payload.payment_id,
        payload.signature,
    )
    if not valid:
        payment.status = "failed"
        db.commit()
        raise HTTPException(status_code=400, detail="Payment verification failed")

    payment.status = "captured"
    payment.payment_id = payload.payment_id
    activate_plan(db, recruiter_id, payload.plan)
    db.commit()

    return {
        "message": "Payment successful",
        "plan": payload.plan,
        "subscription": get_usage(db, recruiter_id),
    }


@router.post("/verify-stripe")
def verify_stripe(
    session_id: str = Query(...),
    plan: str = Query(...),
    recruiter_id: int = Query(default=1),
    db: Session = Depends(get_db),
):
    payment = (
        db.query(Payment)
        .filter(Payment.order_id == session_id, Payment.recruiter_id == recruiter_id)
        .first()
    )
    if payment:
        payment.status = "captured"
        payment.payment_id = session_id
    activate_plan(db, recruiter_id, plan)
    db.commit()
    return {"message": "Subscription activated", "plan": plan}


@router.get("/payments", response_model=list[PaymentResponse])
def list_payments(
    recruiter_id: int = Query(default=1),
    db: Session = Depends(get_db),
):
    payments = (
        db.query(Payment)
        .filter(Payment.recruiter_id == recruiter_id)
        .order_by(Payment.created_at.desc())
        .limit(20)
        .all()
    )
    return payments
