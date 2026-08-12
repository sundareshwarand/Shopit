"""
Voice intent parser router.
Accepts a transcript and returns structured intent JSON for the frontend to act on.
Uses keyword/regex matching for lightweight intent parsing.
"""
import re
from fastapi import APIRouter, Depends
from ..schemas import VoiceIntentRequest, VoiceIntentResponse
from ..auth import get_current_user

router = APIRouter(prefix="/api/voice", tags=["Voice"])

# ── Customer Intent Patterns ─────────────────────────────────

CUSTOMER_PATTERNS = [
    # Navigation
    (r"\b(go to|open|show me|navigate to)\s+(my\s+)?(orders?|order history)\b", "navigate", "orders", {}),
    (r"\b(go to|open|show me|navigate to)\s+(my\s+)?(cart|shopping cart)\b", "navigate", "cart", {}),
    (r"\b(go to|open|show me|navigate to)\s+(my\s+)?(dashboard|account|profile)\b", "navigate", "dashboard", {}),
    (r"\b(go to|open|show me|navigate to)\s+(the\s+)?(home|shop|store|main)\b", "navigate", "home", {}),
    (r"\b(go to|open|show me|navigate to)\s+(my\s+)?(checkout)\b", "navigate", "checkout", {}),

    # Search
    (r"\b(search for|find|look for|show me|browse)\s+(.+)", "search", None, {}),

    # Cart actions
    (r"\b(add|put)\s+(this|it|the item)\s+(to|in)\s+(my\s+)?(cart|bag)\b", "add_to_cart", None, {}),

    # Checkout
    (r"\b(checkout|check out|place order|buy now|purchase)\b", "checkout", None, {}),

    # Track order
    (r"\b(track|where is|status of)\s+(my\s+)?(order|package|delivery)\b", "track_order", None, {}),

    # Return
    (r"\breturn\s+(my\s+)?(last\s+)?(order|item|purchase)\b(.+)?", "return_item", None, {}),

    # Check score
    (r"\b(what('?s| is)\s+my\s+score|check\s+my\s+score|my\s+trust\s+score|show\s+my\s+score)\b", "check_score", None, {}),

    # Read description
    (r"\b(read|tell me about|describe|what is)\s+(this|the)\s+(product|item)?\s*(description)?\b", "read_description", None, {}),
]

# ── Retailer Intent Patterns ─────────────────────────────────

RETAILER_PATTERNS = [
    # Navigation
    (r"\b(go to|open|show me|navigate to)\s+(the\s+)?(returns?|return management)\b", "navigate", "returns", {}),
    (r"\b(go to|open|show me|navigate to)\s+(the\s+)?(orders?|order management)\b", "navigate", "orders", {}),
    (r"\b(go to|open|show me|navigate to)\s+(the\s+)?(products?|catalog)\b", "navigate", "products", {}),
    (r"\b(go to|open|show me|navigate to)\s+(the\s+)?(risk|risk dashboard|analytics)\b", "navigate", "risk", {}),
    (r"\b(go to|open|show me|navigate to)\s+(the\s+)?(home|dashboard|overview)\b", "navigate", "home", {}),

    # Show risk list
    (r"\b(show|list|display)\s+(all\s+)?(high risk|flagged|risky|watch)\s+(customers?|accounts?|users?)\b", "show_risk_list", None, {}),

    # Download report
    (r"\b(download|generate|get|export)\s+(a\s+)?(report|pdf|csv)\s+(for|of|about)\s+(.+)", "download_report", None, {}),

    # Block customer
    (r"\b(block|ban|suspend|disable)\s+(this\s+)?(customer|account|user)\b", "block_customer", None, {}),
]


def parse_intent(transcript: str, role: str) -> VoiceIntentResponse:
    """
    Parse a voice transcript into a structured intent.
    Returns the first matching intent.
    """
    text = transcript.lower().strip()
    patterns = CUSTOMER_PATTERNS if role == "customer" else RETAILER_PATTERNS

    for pattern, intent, entity, params in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            # Extract dynamic entity from search
            if intent == "search" and match.lastindex and match.lastindex >= 2:
                entity = match.group(2).strip()

            # Extract reason from return intent
            if intent == "return_item":
                extra_params = dict(params)
                reason_match = re.search(r"because\s+(.+)", text)
                if reason_match:
                    extra_params["reason"] = reason_match.group(1).strip()
                return VoiceIntentResponse(
                    intent=intent,
                    entity=entity,
                    params=extra_params,
                    response_text=_get_response_text(intent, entity, extra_params),
                )

            # Extract customer name from download report
            if intent == "download_report" and match.lastindex and match.lastindex >= 5:
                entity = match.group(5).strip()

            return VoiceIntentResponse(
                intent=intent,
                entity=entity,
                params=params,
                response_text=_get_response_text(intent, entity, params),
            )

    # No match found
    return VoiceIntentResponse(
        intent="unknown",
        entity=None,
        params={"transcript": text},
        response_text="I'm sorry, I didn't understand that. Could you try rephrasing?",
    )


def _get_response_text(intent: str, entity: str | None, params: dict) -> str:
    """Generate a spoken confirmation message for the intent."""
    responses = {
        "navigate": f"Navigating to {entity or 'the page'}.",
        "search": f"Searching for {entity}." if entity else "What would you like to search for?",
        "add_to_cart": "Adding this item to your cart.",
        "checkout": "Taking you to checkout.",
        "track_order": "Showing your order status.",
        "return_item": f"Starting a return. {('Reason: ' + params.get('reason', '')) if params.get('reason') else 'Please select a reason.'}",
        "check_score": "Showing your trust score.",
        "read_description": "Reading the product description for you.",
        "show_risk_list": "Showing high risk customers.",
        "download_report": f"Generating report{' for ' + entity if entity else ''}.",
        "block_customer": "Are you sure you want to block this customer?",
        "unknown": "I'm sorry, I didn't understand that.",
    }
    return responses.get(intent, "Processing your request.")


@router.post("/intent", response_model=VoiceIntentResponse)
def get_voice_intent(req: VoiceIntentRequest, current_user: dict = Depends(get_current_user)):
    """
    Parse a voice transcript and return structured intent JSON.
    The frontend uses this to execute the appropriate action.
    """
    return parse_intent(req.transcript, req.role)
