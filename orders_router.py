"""
Orders router — create orders, view order history, update order status.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List

from ..database import get_db
from ..models import Order, OrderItem, Product, Customer
from ..schemas import OrderCreate, OrderOut, OrderStatusUpdate
from ..auth import get_current_user, require_role
from datetime import datetime, timezone

router = APIRouter(prefix="/api/orders", tags=["Orders"])


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_order(order_data: OrderCreate, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    """Create a new order (checkout)."""
    if current_user["role"] != "customer":
        raise HTTPException(status_code=403, detail="Only customers can place orders")

    customer = current_user["user"]

    if customer.status == "blocked":
        raise HTTPException(status_code=403, detail="Your account has been suspended. You cannot place orders.")

    if not order_data.items:
        raise HTTPException(status_code=400, detail="Order must have at least one item")

    # Update delivery address if provided
    if order_data.delivery_address:
        from ..services.address_linker import hash_address, check_address_links
        customer.address = order_data.delivery_address
        customer.address_hash = hash_address(order_data.delivery_address)
        # Re-check address links on address change
        check_address_links(db, customer.id, customer.address_hash)

    # Build order items and calculate total
    total = 0.0
    items = []

    for item_data in order_data.items:
        product = db.query(Product).filter(Product.id == item_data.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item_data.product_id} not found")

        item_price = product.price * item_data.quantity
        total += item_price

        items.append(OrderItem(
            product_id=product.id,
            quantity=item_data.quantity,
            size=item_data.size,
            color=item_data.color,
            price=product.price,
        ))

    # Create order
    order = Order(
        customer_id=customer.id,
        date=datetime.now(timezone.utc),
        total_value=round(total, 2),
        status="confirmed",
    )
    db.add(order)
    db.flush()  # Get order.id

    for item in items:
        item.order_id = order.id
        db.add(item)

    # Update new customer flag after 3rd order
    order_count = db.query(Order).filter(Order.customer_id == customer.id).count()
    if order_count >= 3 and customer.is_new_customer:
        customer.is_new_customer = False

    db.commit()
    db.refresh(order)

    # Reload with items and products
    order = (
        db.query(Order)
        .options(joinedload(Order.items).joinedload(OrderItem.product))
        .filter(Order.id == order.id)
        .first()
    )

    return order


@router.get("", response_model=List[OrderOut])
def list_orders(db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    """List orders — customers see their own, retailers see all."""
    query = (
        db.query(Order)
        .options(joinedload(Order.items).joinedload(OrderItem.product))
    )

    if current_user["role"] == "customer":
        query = query.filter(Order.customer_id == current_user["user_id"])

    return query.order_by(Order.date.desc()).all()


@router.get("/{order_id}", response_model=OrderOut)
def get_order(order_id: int, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    """Get a single order by ID."""
    order = (
        db.query(Order)
        .options(joinedload(Order.items).joinedload(OrderItem.product))
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    # Customers can only see their own orders
    if current_user["role"] == "customer" and order.customer_id != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Access denied")

    return order


@router.patch("/{order_id}/status", response_model=OrderOut)
def update_order_status(
    order_id: int,
    update: OrderStatusUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_role("retailer")),
):
    """Update order status (retailer only)."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    valid_statuses = ["pending", "confirmed", "shipped", "delivered", "cancelled"]
    if update.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")

    order.status = update.status
    db.commit()
    db.refresh(order)

    order = (
        db.query(Order)
        .options(joinedload(Order.items).joinedload(OrderItem.product))
        .filter(Order.id == order.id)
        .first()
    )

    return order
