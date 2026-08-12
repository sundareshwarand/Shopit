"""
SHOPIT Trust Scoring Engine — Hybrid Rule-Based + IsolationForest Anomaly Detection.

Combines deterministic rule penalties with an unsupervised anomaly score
to produce a final trust score (0–100) with explainable factor breakdown.
"""
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "backend"))

import numpy as np
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from ml.feature_engineering import extract_customer_features

# Try to import sklearn, but don't fail if it's not available
try:
    from sklearn.ensemble import IsolationForest
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False


# ── Rule Penalties ────────────────────────────────────────────

RULE_PENALTIES = {
    "high_return_value_ratio": {
        "thresholds": [(0.7, -25), (0.5, -15), (0.3, -8)],
        "label": "High return-to-purchase ratio",
    },
    "short_usage_cycle": {
        "per_occurrence": -10,
        "label": "Short usage cycle (returned very soon after delivery)",
    },
    "bracket_buying": {
        "per_occurrence": -15,
        "label": "Bracket buying pattern detected",
    },
    "vague_reasons": {
        "thresholds": [(5, -15), (3, -10), (2, -5)],
        "label": "Repeated vague/generic return reasons",
    },
    "high_value_returns": {
        "thresholds": [(5, -15), (3, -10), (1, -5)],
        "label": "Frequent high-value returns",
    },
    "address_link": {
        "per_occurrence": -20,
        "label": "Address linked to flagged account",
    },
    "high_return_rate": {
        "thresholds": [(0.8, -20), (0.5, -10), (0.3, -5)],
        "label": "High overall return rate",
    },
}

# ── Score Recovery ────────────────────────────────────────────
RECOVERY_PER_CLEAN_ORDER = 2  # points gained per order without returns


def apply_rule_penalties(features: dict) -> list:
    """
    Apply deterministic rule penalties based on extracted features.
    Returns a list of (rule_name, label, penalty_points) tuples.
    """
    penalties = []

    # High return-value ratio
    ratio = features.get("return_value_ratio", 0)
    for threshold, penalty in RULE_PENALTIES["high_return_value_ratio"]["thresholds"]:
        if ratio >= threshold:
            penalties.append(("high_return_value_ratio", RULE_PENALTIES["high_return_value_ratio"]["label"], penalty))
            break

    # Short usage cycles
    short_cycles = features.get("short_cycle_count", 0)
    if short_cycles > 0:
        penalty = short_cycles * RULE_PENALTIES["short_usage_cycle"]["per_occurrence"]
        penalties.append(("short_usage_cycle", RULE_PENALTIES["short_usage_cycle"]["label"], penalty))

    # Bracket buying
    bracket_buys = features.get("bracket_buy_count", 0)
    if bracket_buys > 0:
        penalty = bracket_buys * RULE_PENALTIES["bracket_buying"]["per_occurrence"]
        penalties.append(("bracket_buying", RULE_PENALTIES["bracket_buying"]["label"], penalty))

    # Vague reasons
    vague_count = features.get("vague_reason_count", 0)
    for threshold, penalty in RULE_PENALTIES["vague_reasons"]["thresholds"]:
        if vague_count >= threshold:
            penalties.append(("vague_reasons", RULE_PENALTIES["vague_reasons"]["label"], penalty))
            break

    # High-value returns
    hv_count = features.get("high_value_return_count", 0)
    for threshold, penalty in RULE_PENALTIES["high_value_returns"]["thresholds"]:
        if hv_count >= threshold:
            penalties.append(("high_value_returns", RULE_PENALTIES["high_value_returns"]["label"], penalty))
            break

    # Address linking
    addr_links = features.get("address_link_count", 0)
    if addr_links > 0:
        penalty = min(addr_links, 2) * RULE_PENALTIES["address_link"]["per_occurrence"]
        penalties.append(("address_link", RULE_PENALTIES["address_link"]["label"], penalty))

    # High return rate
    rrate = features.get("return_rate", 0)
    for threshold, penalty in RULE_PENALTIES["high_return_rate"]["thresholds"]:
        if rrate >= threshold:
            penalties.append(("high_return_rate", RULE_PENALTIES["high_return_rate"]["label"], penalty))
            break

    return penalties


def compute_anomaly_score(db: Session, customer_id: int, features: dict) -> float:
    """
    Compute an IsolationForest anomaly score for the customer.
    Trains on all customers' feature vectors (unsupervised).
    Returns a penalty value (0 to -15) based on how anomalous the customer is.
    """
    if not SKLEARN_AVAILABLE:
        return 0.0

    from app.models import Customer

    # Get all customers with at least 1 order
    all_customers = db.query(Customer).all()
    if len(all_customers) < 3:
        return 0.0  # Not enough data for anomaly detection

    # Extract features for all customers
    all_features = []
    target_idx = -1

    for i, cust in enumerate(all_customers):
        if cust.id == customer_id:
            target_idx = i
            feat_vec = [
                features.get("return_rate", 0),
                features.get("return_value_ratio", 0),
                features.get("short_cycle_count", 0),
                features.get("bracket_buy_count", 0),
                features.get("vague_reason_count", 0),
                features.get("address_link_count", 0),
            ]
        else:
            cust_features = extract_customer_features(db, cust.id)
            feat_vec = [
                cust_features.get("return_rate", 0),
                cust_features.get("return_value_ratio", 0),
                cust_features.get("short_cycle_count", 0),
                cust_features.get("bracket_buy_count", 0),
                cust_features.get("vague_reason_count", 0),
                cust_features.get("address_link_count", 0),
            ]
        all_features.append(feat_vec)

    if target_idx == -1 or len(all_features) < 3:
        return 0.0

    X = np.array(all_features)

    # Train IsolationForest
    clf = IsolationForest(contamination=0.1, random_state=42, n_estimators=50)
    try:
        clf.fit(X)
        # Get anomaly score for target customer (closer to -1 = more anomalous)
        raw_score = clf.decision_function(X[target_idx:target_idx+1])[0]

        # Normalize: raw_score < 0 means anomalous
        # Map to penalty: more negative raw_score → larger penalty
        if raw_score < 0:
            # Scale penalty between 0 and -15
            penalty = max(-15, raw_score * 15)
            return round(penalty, 1)
    except Exception:
        pass

    return 0.0


def compute_recovery(db: Session, customer_id: int) -> float:
    """
    Compute score recovery points for clean orders (orders with no returns within 30 days).
    """
    from app.models import Order, OrderItem, Return
    from datetime import timedelta

    now = datetime.now(timezone.utc)
    thirty_days_ago = now - timedelta(days=30)

    # Orders older than 30 days with no returns
    orders = db.query(Order).filter(
        Order.customer_id == customer_id,
        Order.date <= thirty_days_ago,
    ).all()

    clean_orders = 0
    for order in orders:
        items = db.query(OrderItem).filter(OrderItem.order_id == order.id).all()
        has_return = False
        for item in items:
            ret = db.query(Return).filter(Return.order_item_id == item.id).first()
            if ret:
                has_return = True
                break
        if not has_return:
            clean_orders += 1

    return clean_orders * RECOVERY_PER_CLEAN_ORDER


def _compute_tier(score: float) -> str:
    """Compute tier label from score."""
    if score >= 80:
        return "Trusted"
    elif score >= 50:
        return "Standard"
    elif score >= 25:
        return "Watch"
    else:
        return "High Risk"


def recompute_score(db: Session, customer_id: int) -> dict:
    """
    Main scoring function. Recomputes the trust score for a customer.
    Combines rule-based penalties + IsolationForest anomaly + recovery.
    Saves the result to score_history and updates the customer record.

    Returns:
        dict with score, tier, is_new_customer, top_factors
    """
    from app.models import Customer, ScoreHistory, FlaggedEvent

    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        return {"score": 0, "tier": "High Risk", "is_new_customer": False, "top_factors": []}

    # Extract features
    features = extract_customer_features(db, customer_id)

    # Start from 100
    score = 100.0
    factors = []

    # Apply rule penalties
    rule_penalties = apply_rule_penalties(features)
    for rule_name, label, penalty in rule_penalties:
        score += penalty  # penalty is negative
        factors.append({"rule": rule_name, "label": label, "delta": penalty})

        # Log flagged event for significant penalties
        if penalty <= -10:
            existing_event = (
                db.query(FlaggedEvent)
                .filter(
                    FlaggedEvent.customer_id == customer_id,
                    FlaggedEvent.event_type == rule_name,
                )
                .order_by(FlaggedEvent.timestamp.desc())
                .first()
            )
            # Only log if no event of this type in the last hour
            should_log = True
            if existing_event and existing_event.timestamp:
                from datetime import timedelta
                if (datetime.now(timezone.utc) - existing_event.timestamp) < timedelta(hours=1):
                    should_log = False

            if should_log:
                event = FlaggedEvent(
                    customer_id=customer_id,
                    event_type=rule_name,
                    timestamp=datetime.now(timezone.utc),
                    details_json={
                        "label": label,
                        "penalty": penalty,
                        "features": {k: v for k, v in features.items() if isinstance(v, (int, float))},
                    },
                )
                db.add(event)

    # Apply anomaly score
    anomaly_penalty = compute_anomaly_score(db, customer_id, features)
    if anomaly_penalty < 0:
        score += anomaly_penalty
        factors.append({"rule": "anomaly_detection", "label": "Unusual behavioral pattern detected", "delta": anomaly_penalty})

    # Apply recovery
    recovery = compute_recovery(db, customer_id)
    if recovery > 0:
        score += recovery
        factors.append({"rule": "clean_history_bonus", "label": "Clean order history bonus", "delta": recovery})

    # Clamp score to 0–100
    score = max(0, min(100, round(score, 1)))
    tier = _compute_tier(score)

    # Update customer record
    customer.score = score
    customer.tier = tier

    # Save score history
    history_entry = ScoreHistory(
        customer_id=customer_id,
        date=datetime.now(timezone.utc),
        score=score,
        tier=tier,
        top_factors_json=factors,
    )
    db.add(history_entry)
    db.commit()

    return {
        "score": score,
        "tier": tier,
        "is_new_customer": customer.is_new_customer,
        "top_factors": factors,
    }
