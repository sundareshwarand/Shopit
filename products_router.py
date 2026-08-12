"""
Products router — catalog listing, product detail, and dynamic return policy.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List

from ..database import get_db
from ..models import Product, Customer
from ..schemas import ProductOut, PolicyOut
from ..auth import get_current_user

router = APIRouter(prefix="/api/products", tags=["Products"])


@router.get("", response_model=List[ProductOut])
def list_products(
    category: Optional[str] = Query(None, description="Filter by category"),
    search: Optional[str] = Query(None, description="Search by name"),
    min_price: Optional[float] = Query(None),
    max_price: Optional[float] = Query(None),
    db: Session = Depends(get_db),
):
    """List all products with optional filters."""
    query = db.query(Product)

    if category:
        query = query.filter(Product.category == category)
    if search:
        query = query.filter(Product.name.ilike(f"%{search}%"))
    if min_price is not None:
        query = query.filter(Product.price >= min_price)
    if max_price is not None:
        query = query.filter(Product.price <= max_price)

    return query.all()


@router.get("/categories")
def list_categories(db: Session = Depends(get_db)):
    """List all distinct product categories."""
    categories = db.query(Product.category).distinct().all()
    return [c[0] for c in categories]


@router.get("/{product_id}", response_model=ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)):
    """Get a single product by ID."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.get("/{product_id}/policy", response_model=PolicyOut)
def get_policy(product_id: int, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    """
    Compute the effective return policy for a customer-product pair.
    Policy varies based on the customer's trust score tier.
    """
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    if current_user["role"] != "customer":
        # Retailers see the base policy
        return PolicyOut(
            return_days=product.base_return_days,
            return_fee=product.base_return_fee,
            policy_type="full",
            message=f"Base return policy: {product.base_return_days} days, ${product.base_return_fee:.2f} restocking fee.",
        )

    customer = current_user["user"]
    score = customer.score

    if score >= 80:
        # Trusted: full base policy, free returns
        return PolicyOut(
            return_days=product.base_return_days,
            return_fee=0.0,
            policy_type="full",
            message=f"This item can be returned within {product.base_return_days} days for a full refund. Free returns!",
        )
    elif score >= 50:
        # Standard: base policy minus a few days, small restocking fee
        days = max(7, product.base_return_days - 5)
        fee = max(product.base_return_fee, 4.99)
        return PolicyOut(
            return_days=days,
            return_fee=fee,
            policy_type="standard",
            message=f"This item can be returned within {days} days. A ${fee:.2f} restocking fee applies.",
        )
    elif score >= 25:
        # Watch: shortened window, restocking fee
        days = 7
        fee = max(product.base_return_fee, 9.99)
        return PolicyOut(
            return_days=days,
            return_fee=fee,
            policy_type="restricted",
            message=f"This item can be returned within {days} days. A ${fee:.2f} restocking fee applies.",
        )
    else:
        # High Risk: final sale on flagged categories, store credit only
        if product.category in ["Electronics", "Clothing"]:
            return PolicyOut(
                return_days=0,
                return_fee=0.0,
                policy_type="final_sale",
                message="This item is final sale and cannot be returned.",
            )
        else:
            return PolicyOut(
                return_days=7,
                return_fee=14.99,
                policy_type="restricted",
                message="This item may be returned within 7 days for store credit only. A $14.99 restocking fee applies.",
            )
