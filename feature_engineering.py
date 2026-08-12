"""
Feature engineering for the SHOPIT trust scoring model.
Extracts behavioral features from orders and returns for each customer.
"""
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "backend"))

from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta, timezone


def extract_customer_features(db: Session, customer_id: int) -> dict:
    """
    Extract behavioral features for a single customer.
    Returns a dict of feature values used by both rule-based and ML scoring.
    """
    from app.models import Order, OrderItem, Return, Customer

    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        return {}

    now = datetime.now(timezone.utc)
    window_90 = now - timedelta(days=90)

    # ── Order stats ──────────────────────────────────────────
    orders = db.query(Order).filter(
        Order.customer_id == customer_id,
        Order.date >= window_90
    ).all()

    total_orders = len(orders)
    total_purchased_value = sum(o.total_value for o in orders) if orders else 0

    # ── Return stats ─────────────────────────────────────────
    returns = (
        db.query(Return)
        .join(OrderItem)
        .join(Order)
        .filter(Order.customer_id == customer_id, Return.date_returned >= window_90)
        .all()
    )

    total_returns = len(returns)
    total_return_value = sum(r.refund_amount for r in returns)

    # ── Return value ratio ───────────────────────────────────
    return_value_ratio = (total_return_value / total_purchased_value) if total_purchased_value > 0 else 0

    # ── Return rate ──────────────────────────────────────────
    total_items_ordered = (
        db.query(func.count(OrderItem.id))
        .join(Order)
        .filter(Order.customer_id == customer_id, Order.date >= window_90)
        .scalar() or 0
    )
    return_rate = (total_returns / total_items_ordered) if total_items_ordered > 0 else 0

    # ── Short usage cycles ───────────────────────────────────
    short_cycle_count = 0
    for ret in returns:
        order_item = db.query(OrderItem).filter(OrderItem.id == ret.order_item_id).first()
        if order_item:
            order = db.query(Order).filter(Order.id == order_item.order_id).first()
            if order and ret.date_returned and order.date:
                days_used = (ret.date_returned - order.date).days
                if days_used <= 2:
                    short_cycle_count += 1

    # ── Bracket buying detection ─────────────────────────────
    bracket_buy_count = 0
    for order in orders:
        items = db.query(OrderItem).filter(OrderItem.order_id == order.id).all()
        # Group items by product_id
        product_groups = {}
        for item in items:
            if item.product_id not in product_groups:
                product_groups[item.product_id] = []
            product_groups[item.product_id].append(item)

        for pid, group_items in product_groups.items():
            if len(group_items) >= 2:
                # Check if different sizes/colors of same product
                sizes = set(i.size for i in group_items if i.size)
                colors = set(i.color for i in group_items if i.color)
                if len(sizes) > 1 or len(colors) > 1:
                    # Check how many were returned
                    returned = 0
                    for gi in group_items:
                        ret_exists = db.query(Return).filter(Return.order_item_id == gi.id).first()
                        if ret_exists:
                            returned += 1
                    if returned >= len(group_items) - 1:  # kept at most 1
                        bracket_buy_count += 1

    # ── Vague reason detection ───────────────────────────────
    vague_reasons = [
        "changed my mind", "don't like it", "don't want it", "no reason",
        "not needed", "found better", "too expensive", "just because",
        "didn't like", "not what i expected", "other",
    ]
    vague_reason_count = 0
    for ret in returns:
        if ret.reason_text:
            reason_lower = ret.reason_text.lower().strip()
            for vague in vague_reasons:
                if vague in reason_lower:
                    vague_reason_count += 1
                    break

    # ── High-value returns ───────────────────────────────────
    high_value_return_count = 0
    for ret in returns:
        if ret.refund_amount >= 100:
            high_value_return_count += 1

    # ── Reason diversity score (lower = more suspicious) ─────
    unique_reasons = set()
    for ret in returns:
        if ret.reason_text:
            unique_reasons.add(ret.reason_text.lower().strip()[:50])
    reason_diversity = len(unique_reasons) / max(total_returns, 1)

    # ── Address link flag ────────────────────────────────────
    from app.models import FlaggedEvent
    address_link_count = (
        db.query(FlaggedEvent)
        .filter(FlaggedEvent.customer_id == customer_id, FlaggedEvent.event_type == "linked_address_low_score")
        .count()
    )

    return {
        "total_orders": total_orders,
        "total_returns": total_returns,
        "total_purchased_value": round(total_purchased_value, 2),
        "total_return_value": round(total_return_value, 2),
        "return_value_ratio": round(return_value_ratio, 4),
        "return_rate": round(return_rate, 4),
        "short_cycle_count": short_cycle_count,
        "bracket_buy_count": bracket_buy_count,
        "vague_reason_count": vague_reason_count,
        "high_value_return_count": high_value_return_count,
        "reason_diversity": round(reason_diversity, 4),
        "address_link_count": address_link_count,
        "total_items_ordered": total_items_ordered,
    }
