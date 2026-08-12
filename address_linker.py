"""
Address linking service for multi-account fraud detection.
Normalizes and hashes delivery addresses, then cross-references
against existing accounts to detect shared-address abuse.
"""
import hashlib
import re
from sqlalchemy.orm import Session
from ..models import Customer, FlaggedEvent
from datetime import datetime, timezone

# Threshold score below which a linked account triggers a penalty
LINKED_SCORE_THRESHOLD = 50
# The penalty applied to the new account's starting score
LINKED_SCORE_PENALTY = 30


def normalize_address(address: str) -> str:
    """
    Normalize an address for consistent hashing.
    - Lowercase everything
    - Remove extra whitespace
    - Remove common unit/apartment variations
    - Remove punctuation
    """
    addr = address.lower().strip()
    # Remove common apartment/suite prefixes for the base address match
    addr = re.sub(r'\b(apt|apartment|suite|ste|unit|#)\s*\.?\s*\w+', '', addr)
    # Remove punctuation
    addr = re.sub(r'[^\w\s]', '', addr)
    # Collapse whitespace
    addr = re.sub(r'\s+', ' ', addr).strip()
    return addr


def hash_address(address: str) -> str:
    """Normalize and hash an address using SHA-256."""
    normalized = normalize_address(address)
    return hashlib.sha256(normalized.encode('utf-8')).hexdigest()


def check_address_links(db: Session, customer_id: int, address_hash: str) -> dict:
    """
    Check if the given address hash matches any existing accounts
    (excluding the given customer_id). If a match is found with a
    low-score account, return the linked account info and apply penalty.

    Returns:
        dict with keys:
        - linked: bool
        - linked_accounts: list of {id, name, score, tier}
        - penalty_applied: float (score reduction, 0 if no penalty)
        - starting_score: float (adjusted starting score)
    """
    result = {
        "linked": False,
        "linked_accounts": [],
        "penalty_applied": 0,
        "starting_score": 100.0,
    }

    # Find other accounts with the same address hash
    linked_customers = (
        db.query(Customer)
        .filter(Customer.address_hash == address_hash, Customer.id != customer_id)
        .all()
    )

    if not linked_customers:
        return result

    result["linked"] = True
    worst_score = 100.0

    for linked in linked_customers:
        result["linked_accounts"].append({
            "id": linked.id,
            "name": linked.name,
            "score": linked.score,
            "tier": linked.tier,
        })
        if linked.score < worst_score:
            worst_score = linked.score

    # If the worst linked account is below threshold, apply penalty
    if worst_score < LINKED_SCORE_THRESHOLD:
        # Cap the new account's starting score at the worst linked score
        # or apply a fixed penalty, whichever is lower
        penalty_score = min(worst_score, 100 - LINKED_SCORE_PENALTY)
        result["penalty_applied"] = 100 - penalty_score
        result["starting_score"] = max(0, penalty_score)

        # Log flagged event for each low-score linked account
        for linked in linked_customers:
            if linked.score < LINKED_SCORE_THRESHOLD:
                event = FlaggedEvent(
                    customer_id=customer_id,
                    event_type="linked_address_low_score",
                    related_customer_id=linked.id,
                    timestamp=datetime.now(timezone.utc),
                    details_json={
                        "message": f"Possible multi-account abuse — shared address with Account #{linked.id} ({linked.name}), score {linked.score:.0f}",
                        "linked_account_score": linked.score,
                        "linked_account_tier": linked.tier,
                        "penalty_applied": result["penalty_applied"],
                        "new_starting_score": result["starting_score"],
                    },
                )
                db.add(event)

        db.commit()

    return result
