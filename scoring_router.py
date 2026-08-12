"""
Scoring router — recompute and retrieve trust scores.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "ml"))

from ..database import get_db
from ..models import Customer, ScoreHistory
from ..schemas import ScoreOut, ScoreHistoryOut
from ..auth import get_current_user, require_role
from typing import List

router = APIRouter(prefix="/api/score", tags=["Scoring"])


@router.post("/{customer_id}", response_model=ScoreOut)
def recompute_customer_score(customer_id: int, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    """
    Recompute and return the trust score for a customer.
    Accessible by the customer themselves or by retailers.
    """
    # Customers can only recompute their own score
    if current_user["role"] == "customer" and current_user["user_id"] != customer_id:
        raise HTTPException(status_code=403, detail="You can only view your own score")

    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    from ml.scoring_engine import recompute_score
    result = recompute_score(db, customer_id)

    return ScoreOut(
        score=result["score"],
        tier=result["tier"],
        is_new_customer=result["is_new_customer"],
        top_factors=result["top_factors"],
    )


@router.get("/{customer_id}", response_model=ScoreOut)
def get_current_score(customer_id: int, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    """Get the current trust score without recomputing."""
    if current_user["role"] == "customer" and current_user["user_id"] != customer_id:
        raise HTTPException(status_code=403, detail="You can only view your own score")

    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    # Get the latest score history for top factors
    latest = (
        db.query(ScoreHistory)
        .filter(ScoreHistory.customer_id == customer_id)
        .order_by(ScoreHistory.date.desc())
        .first()
    )

    return ScoreOut(
        score=customer.score,
        tier=customer.tier,
        is_new_customer=customer.is_new_customer,
        top_factors=latest.top_factors_json if latest and latest.top_factors_json else [],
    )


@router.get("/{customer_id}/history", response_model=List[ScoreHistoryOut])
def get_score_history(customer_id: int, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    """Get the score history for a customer."""
    if current_user["role"] == "customer" and current_user["user_id"] != customer_id:
        raise HTTPException(status_code=403, detail="You can only view your own score history")

    history = (
        db.query(ScoreHistory)
        .filter(ScoreHistory.customer_id == customer_id)
        .order_by(ScoreHistory.date.asc())
        .all()
    )

    return history
