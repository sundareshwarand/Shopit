from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Any
from datetime import datetime


# ── Auth Schemas ──────────────────────────────────────────────

class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    address: str


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_id: int
    name: str


# ── Customer Schemas ──────────────────────────────────────────

class CustomerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    address: str
    signup_date: Optional[datetime] = None
    score: float
    tier: str
    status: str
    is_new_customer: bool


class CustomerSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    score: float
    tier: str
    status: str
    is_new_customer: bool
    signup_date: Optional[datetime] = None


# ── Product Schemas ───────────────────────────────────────────

class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    category: str
    price: float
    base_return_days: int
    base_return_fee: float
    image_url: Optional[str] = None
    description: Optional[str] = None


class PolicyOut(BaseModel):
    return_days: int
    return_fee: float
    policy_type: str  # "full", "standard", "restricted", "final_sale"
    message: str


# ── Order Schemas ─────────────────────────────────────────────

class OrderItemCreate(BaseModel):
    product_id: int
    quantity: int = 1
    size: Optional[str] = None
    color: Optional[str] = None


class OrderCreate(BaseModel):
    items: List[OrderItemCreate]
    delivery_address: Optional[str] = None


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    quantity: int
    size: Optional[str] = None
    color: Optional[str] = None
    price: float
    product: Optional[ProductOut] = None


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_id: int
    date: Optional[datetime] = None
    total_value: float
    status: str
    items: List[OrderItemOut] = []


class OrderStatusUpdate(BaseModel):
    status: str


# ── Return Schemas ────────────────────────────────────────────

class ReturnCreate(BaseModel):
    order_item_id: int
    reason_text: Optional[str] = None
    reason_source: str = "typed"  # typed, selected, voice


class ReturnOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    order_item_id: int
    date_returned: Optional[datetime] = None
    reason_text: Optional[str] = None
    reason_source: str
    refund_amount: float
    status: str
    order_item: Optional[OrderItemOut] = None


class ReturnStatusUpdate(BaseModel):
    status: str  # approved, denied


# ── Score Schemas ─────────────────────────────────────────────

class ScoreOut(BaseModel):
    score: float
    tier: str
    is_new_customer: bool
    top_factors: List[dict] = []


class ScoreHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_id: int
    date: Optional[datetime] = None
    score: float
    tier: str
    top_factors_json: Optional[Any] = None


# ── Flagged Event Schemas ─────────────────────────────────────

class FlaggedEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_id: int
    event_type: str
    related_customer_id: Optional[int] = None
    timestamp: Optional[datetime] = None
    details_json: Optional[Any] = None


# ── Report Schemas ────────────────────────────────────────────

class CustomerReport(BaseModel):
    customer: CustomerOut
    orders: List[OrderOut] = []
    returns: List[ReturnOut] = []
    score_history: List[ScoreHistoryOut] = []
    flagged_events: List[FlaggedEventOut] = []
    stats: dict = {}


# ── Voice Schemas ─────────────────────────────────────────────

class VoiceIntentRequest(BaseModel):
    transcript: str
    role: str = "customer"


class VoiceIntentResponse(BaseModel):
    intent: str
    entity: Optional[str] = None
    params: dict = {}
    response_text: str = ""


# ── Dashboard Stats ───────────────────────────────────────────

class DashboardStats(BaseModel):
    total_orders: int = 0
    total_returns: int = 0
    total_customers: int = 0
    flagged_accounts: int = 0
    total_revenue: float = 0.0
    return_value: float = 0.0
    return_rate: float = 0.0
    risk_distribution: dict = {}
