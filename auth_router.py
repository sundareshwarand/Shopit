"""
Authentication router — customer registration, login, and profile retrieval.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Customer, Retailer, ScoreHistory
from ..schemas import RegisterRequest, LoginRequest, TokenResponse, CustomerOut
from ..auth import hash_password, verify_password, create_access_token, get_current_user
from ..services.address_linker import hash_address, check_address_links
from datetime import datetime, timezone

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse)
def register_customer(req: RegisterRequest, db: Session = Depends(get_db)):
    """Register a new customer account."""
    # Check email uniqueness
    existing = db.query(Customer).filter(Customer.email == req.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    addr_hash = hash_address(req.address)

    # Create the customer first with default score
    customer = Customer(
        name=req.name,
        email=req.email,
        password_hash=hash_password(req.password),
        address=req.address,
        address_hash=addr_hash,
        signup_date=datetime.now(timezone.utc),
        score=100.0,
        tier="Trusted",
        status="active",
        is_new_customer=True,
    )
    db.add(customer)
    db.commit()
    db.refresh(customer)

    # Check for address-linked accounts (multi-account detection)
    link_result = check_address_links(db, customer.id, addr_hash)
    if link_result["penalty_applied"] > 0:
        customer.score = link_result["starting_score"]
        customer.tier = _compute_tier(customer.score)
        db.commit()

    # Log initial score history
    score_entry = ScoreHistory(
        customer_id=customer.id,
        date=datetime.now(timezone.utc),
        score=customer.score,
        tier=customer.tier,
        top_factors_json={"factors": ["New account"]},
    )
    db.add(score_entry)
    db.commit()

    token = create_access_token({"user_id": customer.id, "role": "customer", "email": customer.email})

    return TokenResponse(
        access_token=token,
        role="customer",
        user_id=customer.id,
        name=customer.name,
    )


@router.post("/login", response_model=TokenResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    """Login for both customers and retailers."""
    # Try retailer first
    retailer = db.query(Retailer).filter(Retailer.email == req.email).first()
    if retailer and verify_password(req.password, retailer.password_hash):
        token = create_access_token({"user_id": retailer.id, "role": "retailer", "email": retailer.email})
        return TokenResponse(
            access_token=token,
            role="retailer",
            user_id=retailer.id,
            name=retailer.name,
        )

    # Try customer
    customer = db.query(Customer).filter(Customer.email == req.email).first()
    if customer and verify_password(req.password, customer.password_hash):
        if customer.status == "blocked":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your account has been suspended. Please contact support.",
            )
        token = create_access_token({"user_id": customer.id, "role": "customer", "email": customer.email})
        return TokenResponse(
            access_token=token,
            role="customer",
            user_id=customer.id,
            name=customer.name,
        )

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid email or password",
    )


@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    """Get the current user's profile."""
    user = current_user["user"]
    role = current_user["role"]

    if role == "customer":
        return {
            "role": "customer",
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "address": user.address,
                "score": user.score,
                "tier": user.tier,
                "status": user.status,
                "is_new_customer": user.is_new_customer,
                "signup_date": user.signup_date.isoformat() if user.signup_date else None,
            },
        }
    else:
        return {
            "role": "retailer",
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
            },
        }


def _compute_tier(score: float) -> str:
    """Compute the tier label from a numeric score."""
    if score >= 80:
        return "Trusted"
    elif score >= 50:
        return "Standard"
    elif score >= 25:
        return "Watch"
    else:
        return "High Risk"
