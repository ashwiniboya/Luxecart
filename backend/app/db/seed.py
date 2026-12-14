"""Fills the database with starter data. Safe to run twice: it skips if data exists.
Run from backend/:  python -m app.db.seed
"""
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import select

from app.db.session import SessionLocal
from app.models import (
    Category, Coupon, Product, ProductImage, ProductVariant, ShippingMethod,
)
from app.utils.slug import slugify

CATEGORIES = [
    ("Clothing", "Tailored silhouettes in considered fabrics."),
    ("Bags", "Heirloom leather, built to be carried for years."),
    ("Footwear", "Quietly confident, made to last."),
    ("Watches & Jewelry", "Precision and detail, worn daily."),
    ("Home & Living", "Texture and warmth for slower days."),
]

CLOTHING_SIZES = ["S", "M", "L", "XL"]
SHOE_SIZES = ["7", "8", "9", "10"]

# name, category, brand, price, discount %, sizes, featured, trending, description
PRODUCTS = [
    ("Merino Wool Overcoat", "Clothing", "Maison Aurel", "18500", 10, CLOTHING_SIZES, True, True,
     "A longline overcoat cut from dense merino wool, with a clean single-breasted front and a soft, structured drape."),
    ("Silk Evening Shirt", "Clothing", "Maison Aurel", "6200", 0, CLOTHING_SIZES, False, False,
     "Fluid mulberry silk with mother-of-pearl buttons. Dresses up easily and feels weightless."),
    ("Cashmere Crewneck Sweater", "Clothing", "Nordhaven", "9800", 15, CLOTHING_SIZES, False, True,
     "Grade-A cashmere knitted for softness and warmth, with a relaxed fit that holds its shape."),
    ("Tailored Linen Trousers", "Clothing", "Nordhaven", "5400", 0, CLOTHING_SIZES, False, False,
     "Pleated, high-rise trousers in washed European linen. Breathable and effortlessly sharp."),
    ("Leather Tote Bag", "Bags", "Casa Vellum", "14500", 0, None, True, False,
     "Full-grain vegetable-tanned leather with a suede-lined interior. It develops a rich patina with use."),
    ("Structured Mini Satchel", "Bags", "Casa Vellum", "11200", 20, None, False, True,
     "A compact top-handle satchel with hand-finished edges and a detachable shoulder strap."),
    ("Suede Weekender", "Bags", "Casa Vellum", "21000", 0, None, False, False,
     "Generously sized for short trips, in soft Italian suede with brass hardware."),
    ("Leather Chelsea Boots", "Footwear", "Calder & Rowe", "12800", 0, SHOE_SIZES, True, False,
     "Goodyear-welted Chelsea boots in polished calf leather, resolable and built for years of wear."),
    ("Minimalist White Sneakers", "Footwear", "Calder & Rowe", "7600", 10, SHOE_SIZES, False, True,
     "Clean, handcrafted court sneakers in smooth leather with a cushioned insole."),
    ("Automatic Steel Watch", "Watches & Jewelry", "Horologia", "32000", 0, None, True, False,
     "A 40mm brushed-steel automatic with a sapphire crystal and a slim, dress-ready profile."),
    ("Gold-Plated Hoop Earrings", "Watches & Jewelry", "Aurelle", "3800", 25, None, False, False,
     "Lightweight 18k gold-plated hoops with a polished finish. Hypoallergenic posts."),
    ("Handwoven Wool Throw", "Home & Living", "Atelier Hearth", "5600", 15, None, False, True,
     "A generously sized throw handwoven from undyed wool, with hand-knotted fringe."),
]


def seed() -> None:
    with SessionLocal() as db:
        if db.scalar(select(Category.id).limit(1)):
            print("Database already has data. Nothing to do.")
            return

        # Categories
        cat_by_name: dict[str, Category] = {}
        for i, (name, desc) in enumerate(CATEGORIES):
            slug = slugify(name)
            cat = Category(
                name=name, slug=slug, description=desc, sort_order=i,
                image_url=f"https://picsum.photos/seed/cat-{slug}/800/1000",
            )
            db.add(cat)
            cat_by_name[name] = cat
        db.flush()

        # Products, images and variants
        total = len(PRODUCTS)
        for idx, (name, cat, brand, price, discount, sizes, featured, trending, desc) in enumerate(PRODUCTS, start=1):
            slug = slugify(name)
            product = Product(
                category_id=cat_by_name[cat].id, name=name, slug=slug, brand=brand,
                description=desc, base_price=Decimal(price), discount_percent=discount,
                is_featured=featured, is_trending=trending,
                sales_count=(total - idx + 1) * 9,
            )
            db.add(product)
            db.flush()

            for n in range(3):
                db.add(ProductImage(
                    product_id=product.id,
                    url=f"https://picsum.photos/seed/{slug}-{n + 1}/800/1000",
                    alt_text=f"{name} - view {n + 1}",
                    sort_order=n, is_primary=(n == 0),
                ))

            # Gold hoops are deliberately out of stock so we can test that state later
            stock = 0 if name == "Gold-Plated Hoop Earrings" else 20
            for size in (sizes or [None]):
                db.add(ProductVariant(
                    product_id=product.id,
                    sku=f"LX-{idx:03d}-{size or 'STD'}",
                    size=size, stock_quantity=stock,
                ))

        # Shipping methods
        db.add_all([
            ShippingMethod(name="Standard", description="Delivered in 5-7 days",
                           price=Decimal("99"), estimated_days_min=5, estimated_days_max=7),
            ShippingMethod(name="Express", description="Delivered in 2-3 days",
                           price=Decimal("249"), estimated_days_min=2, estimated_days_max=3),
        ])

        # Coupons
        db.add_all([
            Coupon(code="WELCOME10", description="10% off your order",
                   discount_type="percent", discount_value=Decimal("10"),
                   min_order_amount=Decimal("1000"),
                   expires_at=datetime.now(timezone.utc) + timedelta(days=365)),
            Coupon(code="FLAT500", description="Rs. 500 off orders above Rs. 5000",
                   discount_type="fixed", discount_value=Decimal("500"),
                   min_order_amount=Decimal("5000"),
                   expires_at=datetime.now(timezone.utc) + timedelta(days=365)),
        ])

        db.commit()
        print(f"Seeded {len(CATEGORIES)} categories, {total} products, 2 shipping methods, 2 coupons.")


if __name__ == "__main__":
    seed()