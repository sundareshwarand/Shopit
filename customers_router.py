"""
Customers router — retailer-facing customer management, reports, blocking.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from typing import List

from ..database import get_db
from ..models import Customer, Order, OrderItem, Return, ScoreHistory, FlaggedEvent, Product
from ..schemas import CustomerSummary, CustomerOut, CustomerReport, OrderOut, ReturnOut, ScoreHistoryOut, FlaggedEventOut, DashboardStats
from ..auth import require_role
from ..services.address_linker import hash_address
from datetime import datetime, timezone, timedelta

router = APIRouter(prefix="/api/customers", tags=["Customers"])


@router.get("", response_model=List[CustomerSummary])
def list_customers(db: Session = Depends(get_db), current_user: dict = Depends(require_role("retailer"))):
    """List all customers with their scores (retailer only)."""
    customers = db.query(Customer).order_by(Customer.score.asc()).all()
    return customers


@router.get("/dashboard-stats")
def get_dashboard_stats(db: Session = Depends(get_db), current_user: dict = Depends(require_role("retailer"))):
    """Get overview dashboard statistics (retailer only)."""
    total_orders = db.query(Order).count()
    total_returns = db.query(Return).count()
    total_customers = db.query(Customer).count()

    # Flagged accounts (score < 50)
    flagged_accounts = db.query(Customer).filter(Customer.score < 50).count()

    # Revenue
    total_revenue = db.query(func.sum(Order.total_value)).scalar() or 0.0
    return_value = db.query(func.sum(Return.refund_amount)).scalar() or 0.0

    # Return rate
    return_rate = (total_returns / total_orders * 100) if total_orders > 0 else 0.0

    # Risk distribution
    trusted = db.query(Customer).filter(Customer.score >= 80).count()
    standard = db.query(Customer).filter(Customer.score >= 50, Customer.score < 80).count()
    watch = db.query(Customer).filter(Customer.score >= 25, Customer.score < 50).count()
    high_risk = db.query(Customer).filter(Customer.score < 25).count()

    # ── Returns by category ──
    category_returns = (
        db.query(Product.category, func.count(Return.id))
        .join(OrderItem, Product.id == OrderItem.product_id)
        .join(Return, OrderItem.id == Return.order_item_id)
        .group_by(Product.category)
        .all()
    )
    returns_by_category = [{"category": cat, "count": cnt} for cat, cnt in category_returns]

    # ── Return trend (last 30 days, daily) ──
    thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)
    daily_returns = (
        db.query(func.date(Return.date_returned), func.count(Return.id))
        .filter(Return.date_returned >= thirty_days_ago)
        .group_by(func.date(Return.date_returned))
        .order_by(func.date(Return.date_returned))
        .all()
    )
    return_trend = [{"date": str(d), "returns": cnt} for d, cnt in daily_returns]

    return {
        "total_orders": total_orders,
        "total_returns": total_returns,
        "total_customers": total_customers,
        "flagged_accounts": flagged_accounts,
        "total_revenue": round(total_revenue, 2),
        "return_value": round(return_value, 2),
        "return_rate": round(return_rate, 1),
        "risk_distribution": {
            "Trusted": trusted,
            "Standard": standard,
            "Watch": watch,
            "High Risk": high_risk,
        },
        "returns_by_category": returns_by_category,
        "return_trend": return_trend,
    }


@router.get("/{customer_id}", response_model=CustomerOut)
def get_customer(customer_id: int, db: Session = Depends(get_db), current_user: dict = Depends(require_role("retailer"))):
    """Get a single customer by ID (retailer only)."""
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@router.get("/{customer_id}/report")
def get_customer_report(customer_id: int, db: Session = Depends(get_db), current_user: dict = Depends(require_role("retailer"))):
    """
    Full behavioral report for a customer (retailer only).
    Includes purchase history, returns, score history, flagged events, linked accounts, and behavior stats.
    """
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    # Orders with items and products
    orders = (
        db.query(Order)
        .options(joinedload(Order.items).joinedload(OrderItem.product))
        .filter(Order.customer_id == customer_id)
        .order_by(Order.date.desc())
        .all()
    )

    # Returns
    returns = (
        db.query(Return)
        .join(OrderItem)
        .join(Order)
        .options(joinedload(Return.order_item).joinedload(OrderItem.product))
        .filter(Order.customer_id == customer_id)
        .order_by(Return.date_returned.desc())
        .all()
    )

    # Score history
    score_history = (
        db.query(ScoreHistory)
        .filter(ScoreHistory.customer_id == customer_id)
        .order_by(ScoreHistory.date.asc())
        .all()
    )

    # Flagged events
    flagged_events = (
        db.query(FlaggedEvent)
        .filter(FlaggedEvent.customer_id == customer_id)
        .order_by(FlaggedEvent.timestamp.desc())
        .all()
    )

    # ── Linked accounts (same address hash) ──
    linked_accounts = []
    if customer.address_hash:
        linked = (
            db.query(Customer)
            .filter(Customer.address_hash == customer.address_hash, Customer.id != customer_id)
            .all()
        )
        linked_accounts = [{"id": c.id, "name": c.name, "email": c.email, "score": c.score, "tier": c.tier} for c in linked]

    # ── Behavior analytics ──
    total_purchased = sum(o.total_value for o in orders)
    total_returned_value = sum(r.refund_amount for r in returns)
    total_orders_count = len(orders)
    total_returns_count = len(returns)
    return_rate = (total_returns_count / total_orders_count) if total_orders_count > 0 else 0
    net_value = total_purchased - total_returned_value

    # Average return speed (days between order date and return date)
    avg_return_days = None
    if returns:
        return_speeds = []
        for r in returns:
            if r.order_item and r.order_item.order and r.date_returned and r.order_item.order.date:
                delta = (r.date_returned - r.order_item.order.date).days
                return_speeds.append(max(0, delta))
        if return_speeds:
            avg_return_days = sum(return_speeds) / len(return_speeds)

    # Wardrobing flags: returns within 2 days of delivery (very quick returns)
    wardrobing_count = sum(1 for r in returns if r.order_item and r.order_item.order and r.date_returned and r.order_item.order.date and (r.date_returned - r.order_item.order.date).days <= 2)

    # Bracket buying: multiple sizes/colors of same product in one order
    bracket_count = 0
    for order in orders:
        product_groups = {}
        for item in order.items:
            pid = item.product_id
            if pid not in product_groups:
                product_groups[pid] = []
            product_groups[pid].append(item)
        for pid, items in product_groups.items():
            if len(items) > 1:
                bracket_count += 1

    behavior = {
        "return_rate": round(return_rate, 4),
        "total_returns": total_returns_count,
        "total_orders": total_orders_count,
        "total_purchased": round(total_purchased, 2),
        "total_returned": round(total_returned_value, 2),
        "net_value": round(net_value, 2),
        "avg_return_days": round(avg_return_days, 1) if avg_return_days is not None else None,
        "wardrobing_flag_count": wardrobing_count,
        "bracket_buying_count": bracket_count,
    }

    # Suggested action
    suggested_action = "No action needed"
    if customer.score < 25:
        suggested_action = "Block account — pattern suggests systematic return abuse"
    elif customer.score < 50:
        suggested_action = "Manual review — restrict free returns and monitor closely"
    elif customer.score < 80:
        suggested_action = "Monitor — slightly elevated return activity"

    return {
        "customer": CustomerOut.model_validate(customer),
        "behavior": behavior,
        "linked_accounts": linked_accounts,
        "score_history": [{"id": s.id, "customer_id": s.customer_id, "timestamp": s.date, "score": s.score, "tier": s.tier} for s in score_history],
        "flagged_events": [FlaggedEventOut.model_validate(e) for e in flagged_events],
        "orders": [OrderOut.model_validate(o) for o in orders],
        "returns": [ReturnOut.model_validate(r) for r in returns],
        "suggested_action": suggested_action,
    }


@router.post("/{customer_id}/block")
def block_customer(customer_id: int, db: Session = Depends(get_db), current_user: dict = Depends(require_role("retailer"))):
    """Block a customer account (retailer only)."""
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    customer.status = "blocked"

    # Log flagged event
    event = FlaggedEvent(
        customer_id=customer_id,
        event_type="account_blocked",
        timestamp=datetime.now(timezone.utc),
        details_json={"message": "Account blocked by retailer", "blocked_by": current_user["user_id"]},
    )
    db.add(event)
    db.commit()

    return {"message": f"Customer {customer.name} has been blocked", "status": "blocked"}


@router.post("/{customer_id}/unblock")
def unblock_customer(customer_id: int, db: Session = Depends(get_db), current_user: dict = Depends(require_role("retailer"))):
    """Unblock a customer account (retailer only)."""
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    customer.status = "active"
    db.commit()

    return {"message": f"Customer {customer.name} has been unblocked", "status": "active"}
