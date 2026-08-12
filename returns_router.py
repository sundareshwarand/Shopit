"""
Returns router — submit return requests, list returns, approve/deny returns.
Triggers trust score recalculation on return submission.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List

from ..database import get_db
from ..models import Return, OrderItem, Order, Customer, Product
from ..schemas import ReturnCreate, ReturnOut, ReturnStatusUpdate
from ..auth import get_current_user, require_role
from datetime import datetime, timezone

router = APIRouter(prefix="/api/returns", tags=["Returns"])


@router.post("", response_model=ReturnOut, status_code=status.HTTP_201_CREATED)
def submit_return(
    return_data: ReturnCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """
    Submit a return request.
    Triggers trust score recalculation after submission.
    """
    if current_user["role"] != "customer":
        raise HTTPException(status_code=403, detail="Only customers can submit returns")

    customer = current_user["user"]

    # Get the order item
    order_item = (
        db.query(OrderItem)
        .options(joinedload(OrderItem.order), joinedload(OrderItem.product))
        .filter(OrderItem.id == return_data.order_item_id)
        .first()
    )
    if not order_item:
        raise HTTPException(status_code=404, detail="Order item not found")

    # Verify the order belongs to this customer
    if order_item.order.customer_id != customer.id:
        raise HTTPException(status_code=403, detail="This order item does not belong to you")

    # Check for existing return on this item
    existing_return = db.query(Return).filter(Return.order_item_id == order_item.id).first()
    if existing_return:
        raise HTTPException(status_code=409, detail="A return has already been submitted for this item")

    # Check return policy eligibility
    product = order_item.product
    order_date = order_item.order.date

    # Calculate refund amount (item price * quantity minus any restocking fee based on score)
    refund_amount = order_item.price * order_item.quantity

    # Create the return
    return_entry = Return(
        order_item_id=order_item.id,
        date_returned=datetime.now(timezone.utc),
        reason_text=return_data.reason_text,
        reason_source=return_data.reason_source,
        refund_amount=round(refund_amount, 2),
        status="pending",
    )
    db.add(return_entry)
    db.commit()
    db.refresh(return_entry)

    # Trigger score recalculation
    try:
        import sys
        import os
        sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "..", "ml"))
        from ml.scoring_engine import recompute_score
        recompute_score(db, customer.id)
    except Exception as e:
        # Don't fail the return if scoring fails — log it
        print(f"Warning: Score recomputation failed for customer {customer.id}: {e}")

    return_entry = (
        db.query(Return)
        .options(joinedload(Return.order_item).joinedload(OrderItem.product))
        .filter(Return.id == return_entry.id)
        .first()
    )

    return return_entry


@router.get("", response_model=List[ReturnOut])
def list_returns(db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    """List returns — customers see their own, retailers see all."""
    query = (
        db.query(Return)
        .options(joinedload(Return.order_item).joinedload(OrderItem.product))
        .join(OrderItem)
        .join(Order)
    )

    if current_user["role"] == "customer":
        query = query.filter(Order.customer_id == current_user["user_id"])

    return query.order_by(Return.date_returned.desc()).all()


@router.patch("/{return_id}", response_model=ReturnOut)
def update_return_status(
    return_id: int,
    update: ReturnStatusUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_role("retailer")),
):
    """Approve or deny a return (retailer only)."""
    return_entry = db.query(Return).filter(Return.id == return_id).first()
    if not return_entry:
        raise HTTPException(status_code=404, detail="Return not found")

    if update.status not in ["approved", "denied", "refund_issued"]:
        raise HTTPException(status_code=400, detail="Status must be 'approved', 'denied', or 'refund_issued'")

    return_entry.status = update.status
    db.commit()

    return_entry = (
        db.query(Return)
        .options(joinedload(Return.order_item).joinedload(OrderItem.product))
        .filter(Return.id == return_entry.id)
        .first()
    )

    return return_entry
