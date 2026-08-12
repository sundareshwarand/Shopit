from sqlalchemy import (
    Column, Integer, String, Float, DateTime, Text, Boolean, ForeignKey, JSON
)
from sqlalchemy.orm import relationship
from datetime import datetime, timezone

from .database import Base


class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    address = Column(Text, nullable=False)
    address_hash = Column(String(64), nullable=False, index=True)
    signup_date = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    score = Column(Float, default=100.0)
    tier = Column(String(20), default="Trusted")
    status = Column(String(20), default="active")  # active, blocked
    is_new_customer = Column(Boolean, default=True)

    orders = relationship("Order", back_populates="customer", cascade="all, delete-orphan")
    score_history = relationship("ScoreHistory", back_populates="customer", cascade="all, delete-orphan")
    flagged_events = relationship(
        "FlaggedEvent",
        back_populates="customer",
        foreign_keys="FlaggedEvent.customer_id",
        cascade="all, delete-orphan",
    )


class Retailer(Base):
    __tablename__ = "retailers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    category = Column(String(50), nullable=False, index=True)
    price = Column(Float, nullable=False)
    base_return_days = Column(Integer, default=30)
    base_return_fee = Column(Float, default=0.0)
    image_url = Column(String(500), nullable=True)
    description = Column(Text, nullable=True)

    order_items = relationship("OrderItem", back_populates="product")


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False, index=True)
    date = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    total_value = Column(Float, nullable=False)
    status = Column(String(20), default="pending")  # pending, confirmed, shipped, delivered, cancelled

    customer = relationship("Customer", back_populates="orders")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    quantity = Column(Integer, default=1)
    size = Column(String(20), nullable=True)
    color = Column(String(30), nullable=True)
    price = Column(Float, nullable=False)

    order = relationship("Order", back_populates="items")
    product = relationship("Product", back_populates="order_items")
    returns = relationship("Return", back_populates="order_item", cascade="all, delete-orphan")


class Return(Base):
    __tablename__ = "returns"

    id = Column(Integer, primary_key=True, index=True)
    order_item_id = Column(Integer, ForeignKey("order_items.id"), nullable=False, index=True)
    date_returned = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    reason_text = Column(Text, nullable=True)
    reason_source = Column(String(20), default="typed")  # typed, selected, voice
    refund_amount = Column(Float, default=0.0)
    status = Column(String(20), default="pending")  # pending, approved, denied

    order_item = relationship("OrderItem", back_populates="returns")


class ScoreHistory(Base):
    __tablename__ = "score_history"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False, index=True)
    date = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    score = Column(Float, nullable=False)
    tier = Column(String(20), nullable=False)
    top_factors_json = Column(JSON, nullable=True)

    customer = relationship("Customer", back_populates="score_history")


class FlaggedEvent(Base):
    __tablename__ = "flagged_events"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False, index=True)
    event_type = Column(String(50), nullable=False)
    related_customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    details_json = Column(JSON, nullable=True)

    customer = relationship("Customer", back_populates="flagged_events", foreign_keys=[customer_id])
    related_customer = relationship("Customer", foreign_keys=[related_customer_id])
