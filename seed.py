"""
Seed script for SHOPIT database.
Seeds one retailer account and 25 products across 5 categories.
Does NOT seed any customer data — customers sign up fresh.
"""
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "backend"))

from app.database import engine, SessionLocal, Base
from app.models import Retailer, Product
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

RETAILER = {
    "name": "ShopIT Admin",
    "email": "retailer@shopit.com",
    "password": "retailer123",
}

PRODUCTS = [
    # ── Electronics ──
    {
        "name": "Wireless Noise-Cancelling Headphones",
        "category": "Electronics",
        "price": 149.99,
        "base_return_days": 30,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod1/400/400",
        "description": "Premium over-ear headphones with active noise cancellation, 40-hour battery life, and Bluetooth 5.3. Crystal-clear audio with deep bass response."
    },
    {
        "name": "Smart Watch Series X",
        "category": "Electronics",
        "price": 299.99,
        "base_return_days": 30,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod2/400/400",
        "description": "Advanced smartwatch with health monitoring, GPS tracking, AMOLED display, and 7-day battery life. Water resistant to 50m."
    },
    {
        "name": "Portable Bluetooth Speaker",
        "category": "Electronics",
        "price": 79.99,
        "base_return_days": 30,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod3/400/400",
        "description": "Compact wireless speaker with 360° sound, IPX7 waterproof rating, and 24-hour playtime. Perfect for outdoor adventures."
    },
    {
        "name": "USB-C Fast Charging Hub",
        "category": "Electronics",
        "price": 49.99,
        "base_return_days": 30,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod4/400/400",
        "description": "7-in-1 USB-C hub with 4K HDMI, 100W PD charging, SD card reader, and three USB 3.0 ports. Compatible with all USB-C devices."
    },
    {
        "name": "Wireless Earbuds Pro",
        "category": "Electronics",
        "price": 129.99,
        "base_return_days": 30,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod5/400/400",
        "description": "True wireless earbuds with adaptive noise cancellation, spatial audio, and 30-hour total battery. IPX5 sweat resistant."
    },
    # ── Clothing ──
    {
        "name": "Classic Fit Denim Jacket",
        "category": "Clothing",
        "price": 89.99,
        "base_return_days": 30,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod6/400/400",
        "description": "Timeless denim jacket in medium wash. Features button closure, chest pockets, and adjustable waist tabs. 100% premium cotton."
    },
    {
        "name": "Premium Cotton T-Shirt",
        "category": "Clothing",
        "price": 34.99,
        "base_return_days": 30,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod7/400/400",
        "description": "Ultra-soft Pima cotton crew neck t-shirt. Pre-shrunk, tagless comfort fit. Available in multiple colors."
    },
    {
        "name": "Slim Fit Chino Pants",
        "category": "Clothing",
        "price": 59.99,
        "base_return_days": 30,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod8/400/400",
        "description": "Versatile stretch chino pants with modern slim fit. Wrinkle-resistant fabric perfect for work or weekend wear."
    },
    {
        "name": "Merino Wool Sweater",
        "category": "Clothing",
        "price": 79.99,
        "base_return_days": 30,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod9/400/400",
        "description": "Lightweight merino wool crew neck sweater. Temperature regulating, moisture-wicking, and machine washable."
    },
    {
        "name": "Athletic Performance Hoodie",
        "category": "Clothing",
        "price": 64.99,
        "base_return_days": 30,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod10/400/400",
        "description": "Technical fleece hoodie with thumb holes, zippered pockets, and reflective details. Quick-dry fabric for active lifestyles."
    },
    # ── Home & Kitchen ──
    {
        "name": "Smart Pour-Over Coffee Maker",
        "category": "Home & Kitchen",
        "price": 199.99,
        "base_return_days": 15,
        "base_return_fee": 10.0,
        "image_url": "https://picsum.photos/seed/prod11/400/400",
        "description": "Wi-Fi enabled pour-over coffee maker with precision temperature control, built-in grinder, and app scheduling."
    },
    {
        "name": "Ceramic Non-Stick Cookware Set",
        "category": "Home & Kitchen",
        "price": 159.99,
        "base_return_days": 15,
        "base_return_fee": 10.0,
        "image_url": "https://picsum.photos/seed/prod12/400/400",
        "description": "10-piece ceramic coated cookware set. PFOA-free, dishwasher safe, and oven safe to 450°F. Includes fry pans, saucepans, and stockpot."
    },
    {
        "name": "Bamboo Cutting Board Set",
        "category": "Home & Kitchen",
        "price": 39.99,
        "base_return_days": 15,
        "base_return_fee": 5.0,
        "image_url": "https://picsum.photos/seed/prod13/400/400",
        "description": "Set of 3 organic bamboo cutting boards with juice grooves and easy-grip handles. Antimicrobial and eco-friendly."
    },
    {
        "name": "Stainless Steel Water Bottle",
        "category": "Home & Kitchen",
        "price": 29.99,
        "base_return_days": 15,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod14/400/400",
        "description": "32oz insulated stainless steel bottle. Keeps drinks cold 24 hours or hot 12 hours. BPA-free with leak-proof lid."
    },
    {
        "name": "Smart LED Desk Lamp",
        "category": "Home & Kitchen",
        "price": 69.99,
        "base_return_days": 15,
        "base_return_fee": 5.0,
        "image_url": "https://picsum.photos/seed/prod15/400/400",
        "description": "Adjustable LED desk lamp with 5 color temperatures, wireless phone charging pad, and USB port. Touch controls with memory function."
    },
    # ── Sports & Outdoors ──
    {
        "name": "Yoga Mat Premium",
        "category": "Sports",
        "price": 49.99,
        "base_return_days": 14,
        "base_return_fee": 5.0,
        "image_url": "https://picsum.photos/seed/prod16/400/400",
        "description": "Extra thick 6mm eco-friendly yoga mat with alignment markers. Non-slip surface, includes carry strap. 72\" x 26\"."
    },
    {
        "name": "Resistance Band Set",
        "category": "Sports",
        "price": 24.99,
        "base_return_days": 14,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod17/400/400",
        "description": "Set of 5 latex resistance bands (5-50 lbs) with handles, door anchor, ankle straps, and carry bag. Full body workout kit."
    },
    {
        "name": "Trail Running Shoes",
        "category": "Sports",
        "price": 119.99,
        "base_return_days": 14,
        "base_return_fee": 5.0,
        "image_url": "https://picsum.photos/seed/prod18/400/400",
        "description": "All-terrain trail running shoes with Vibram outsole, waterproof membrane, and responsive cushioning. Superior grip on any surface."
    },
    {
        "name": "Insulated Hiking Backpack",
        "category": "Sports",
        "price": 89.99,
        "base_return_days": 14,
        "base_return_fee": 5.0,
        "image_url": "https://picsum.photos/seed/prod19/400/400",
        "description": "35L daypack with hydration sleeve, rain cover, and multiple compartments. Ventilated back panel for all-day comfort."
    },
    {
        "name": "Adjustable Dumbbell Set",
        "category": "Sports",
        "price": 249.99,
        "base_return_days": 14,
        "base_return_fee": 15.0,
        "image_url": "https://picsum.photos/seed/prod20/400/400",
        "description": "Quick-change adjustable dumbbells from 5 to 52.5 lbs each. Replaces 15 sets of weights. Compact design for home gyms."
    },
    # ── Accessories ──
    {
        "name": "Leather Minimalist Wallet",
        "category": "Accessories",
        "price": 44.99,
        "base_return_days": 30,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod21/400/400",
        "description": "Slim RFID-blocking wallet in full-grain leather. Holds 8 cards and cash with front pocket design."
    },
    {
        "name": "Polarized Aviator Sunglasses",
        "category": "Accessories",
        "price": 69.99,
        "base_return_days": 30,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod22/400/400",
        "description": "Classic aviator sunglasses with polarized lenses, UV400 protection, and lightweight titanium frames. Includes hard case."
    },
    {
        "name": "Canvas Weekender Bag",
        "category": "Accessories",
        "price": 79.99,
        "base_return_days": 30,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod23/400/400",
        "description": "Durable waxed canvas duffle bag with leather accents, shoe compartment, and adjustable shoulder strap. TSA carry-on size."
    },
    {
        "name": "Automatic Watch Classic",
        "category": "Accessories",
        "price": 189.99,
        "base_return_days": 30,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod24/400/400",
        "description": "Japanese automatic movement watch with sapphire crystal, stainless steel case, and genuine leather strap. 100m water resistant."
    },
    {
        "name": "Silk Blend Scarf",
        "category": "Accessories",
        "price": 39.99,
        "base_return_days": 30,
        "base_return_fee": 0.0,
        "image_url": "https://picsum.photos/seed/prod25/400/400",
        "description": "Luxurious silk-wool blend scarf with hand-rolled edges. Versatile design for year-round wear. 70\" x 20\"."
    },
]


def seed_database():
    """Create all tables and seed retailer + products."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # Seed retailer if not exists
        existing_retailer = db.query(Retailer).filter(Retailer.email == RETAILER["email"]).first()
        if not existing_retailer:
            retailer = Retailer(
                name=RETAILER["name"],
                email=RETAILER["email"],
                password_hash=pwd_context.hash(RETAILER["password"]),
            )
            db.add(retailer)
            db.commit()
            print(f"[OK] Seeded retailer: {RETAILER['email']}")
        else:
            print(f"  Retailer already exists: {RETAILER['email']}")

        # Seed products if table is empty
        product_count = db.query(Product).count()
        if product_count == 0:
            for p_data in PRODUCTS:
                product = Product(**p_data)
                db.add(product)
            db.commit()
            print(f"[OK] Seeded {len(PRODUCTS)} products across 5 categories")
        else:
            print(f"  Products already seeded: {product_count} products")

    except Exception as e:
        db.rollback()
        print(f"[ERROR] Seed error: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
    print("\n[OK] Database seeded successfully!")
