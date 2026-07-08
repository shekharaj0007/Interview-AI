PLANS = {
    "free": {
        "id": "free",
        "name": "Starter",
        "price_inr": 0,
        "price_usd": 0,
        "interval": "month",
        "jobs_limit": 1,
        "screenings_limit": 10,
        "interviews_limit": 5,
        "features": [
            "1 active job posting",
            "10 AI resume screenings / month",
            "5 AI interviews / month",
            "Basic candidate ranking",
            "Email support",
        ],
    },
    "pro": {
        "id": "pro",
        "name": "Professional",
        "price_inr": 99900,
        "price_usd": 2900,
        "interval": "month",
        "jobs_limit": 10,
        "screenings_limit": 500,
        "interviews_limit": 200,
        "features": [
            "10 active job postings",
            "500 AI resume screenings / month",
            "200 AI interviews / month",
            "Advanced ranking & analytics",
            "Priority support",
            "Export reports",
        ],
        "popular": True,
    },
    "enterprise": {
        "id": "enterprise",
        "name": "Enterprise",
        "price_inr": 499900,
        "price_usd": 9900,
        "interval": "month",
        "jobs_limit": -1,
        "screenings_limit": -1,
        "interviews_limit": -1,
        "features": [
            "Unlimited job postings",
            "Unlimited AI screenings",
            "Unlimited AI interviews",
            "Custom AI models",
            "Dedicated account manager",
            "SSO & team seats",
            "API access",
        ],
    },
}


def get_plan(plan_id: str) -> dict:
    return PLANS.get(plan_id, PLANS["free"])


def format_price(amount_paise: int, currency: str = "INR") -> str:
    if currency == "INR":
        return f"₹{amount_paise // 100:,}"
    return f"${amount_paise / 100:.0f}"
