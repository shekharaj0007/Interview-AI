import hashlib
import hmac
import uuid
from datetime import datetime, timedelta

from app.config import settings
from app.services.plans import PLANS, get_plan

try:
    import razorpay
except ImportError:
    razorpay = None

try:
    import stripe
except ImportError:
    stripe = None


class PaymentService:
    def __init__(self):
        self.razorpay_client = None
        if settings.razorpay_key_id and settings.razorpay_key_secret and razorpay:
            self.razorpay_client = razorpay.Client(
                auth=(settings.razorpay_key_id, settings.razorpay_key_secret)
            )
        if settings.stripe_secret_key and stripe:
            stripe.api_key = settings.stripe_secret_key

    @property
    def is_live(self) -> bool:
        return self.razorpay_client is not None or bool(settings.stripe_secret_key)

    def create_razorpay_order(self, plan_id: str, recruiter_id: int) -> dict:
        plan = get_plan(plan_id)
        if plan_id == "free":
            raise ValueError("Cannot purchase free plan")

        amount = plan["price_inr"]
        if self.razorpay_client:
            order = self.razorpay_client.order.create(
                {
                    "amount": amount,
                    "currency": "INR",
                    "receipt": f"hireai_{recruiter_id}_{plan_id}_{uuid.uuid4().hex[:8]}",
                    "notes": {"plan": plan_id, "recruiter_id": str(recruiter_id)},
                }
            )
            return {
                "provider": "razorpay",
                "order_id": order["id"],
                "amount": amount,
                "currency": "INR",
                "key_id": settings.razorpay_key_id,
                "plan": plan_id,
                "plan_name": plan["name"],
                "mock": False,
            }

        mock_order_id = f"order_mock_{uuid.uuid4().hex[:12]}"
        return {
            "provider": "razorpay",
            "order_id": mock_order_id,
            "amount": amount,
            "currency": "INR",
            "key_id": "rzp_test_demo",
            "plan": plan_id,
            "plan_name": plan["name"],
            "mock": True,
        }

    def create_stripe_session(self, plan_id: str, recruiter_id: int, success_url: str, cancel_url: str) -> dict:
        plan = get_plan(plan_id)
        if plan_id == "free":
            raise ValueError("Cannot purchase free plan")

        if settings.stripe_secret_key and stripe:
            session = stripe.checkout.Session.create(
                mode="subscription",
                payment_method_types=["card"],
                line_items=[
                    {
                        "price_data": {
                            "currency": "usd",
                            "product_data": {"name": f"HireAI {plan['name']} Plan"},
                            "unit_amount": plan["price_usd"],
                            "recurring": {"interval": "month"},
                        },
                        "quantity": 1,
                    }
                ],
                success_url=success_url + "?session_id={CHECKOUT_SESSION_ID}&plan=" + plan_id,
                cancel_url=cancel_url,
                metadata={"plan": plan_id, "recruiter_id": str(recruiter_id)},
            )
            return {
                "provider": "stripe",
                "session_id": session.id,
                "checkout_url": session.url,
                "plan": plan_id,
                "mock": False,
            }

        return {
            "provider": "stripe",
            "session_id": f"cs_mock_{uuid.uuid4().hex[:12]}",
            "checkout_url": success_url + f"?session_id=cs_mock&plan={plan_id}&mock=1",
            "plan": plan_id,
            "mock": True,
        }

    def verify_razorpay_payment(
        self,
        order_id: str,
        payment_id: str,
        signature: str,
    ) -> bool:
        if order_id.startswith("order_mock_"):
            return True

        if not self.razorpay_client:
            return payment_id.startswith("pay_mock_")

        body = f"{order_id}|{payment_id}"
        expected = hmac.new(
            settings.razorpay_key_secret.encode(),
            body.encode(),
            hashlib.sha256,
        ).hexdigest()
        return hmac.compare_digest(expected, signature)

    def list_plans(self) -> list[dict]:
        result = []
        for plan_id, plan in PLANS.items():
            result.append(
                {
                    "id": plan_id,
                    "name": plan["name"],
                    "price_inr": plan["price_inr"],
                    "price_usd": plan["price_usd"],
                    "price_inr_display": "Free" if plan["price_inr"] == 0 else f"₹{plan['price_inr'] // 100:,}",
                    "price_usd_display": "Free" if plan["price_usd"] == 0 else f"${plan['price_usd'] // 100}",
                    "interval": plan["interval"],
                    "jobs_limit": plan["jobs_limit"],
                    "screenings_limit": plan["screenings_limit"],
                    "interviews_limit": plan["interviews_limit"],
                    "features": plan["features"],
                    "popular": plan.get("popular", False),
                }
            )
        return result


payment_service = PaymentService()
