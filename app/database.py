import json
from contextlib import contextmanager

import psycopg

from app.config import DATABASE_URL, DEFAULT_PRODUCT_PHOTOS, SEED_PRODUCTS

TABLES = ("products", "orders", "inquiries", "blackouts", "users")

LEGACY_IMAGE_REPLACEMENTS = (
    ("Chocolate%20cake%20and%20tea%20service.jpg", "Chocolate%20Fondant.jpg"),
    ("Chocolate%20Fondant.jpg", "Black%20Forest%20gateau.jpg"),
)


@contextmanager
def get_db():
    """Open an autocommit PostgreSQL connection for the duration of the block."""
    with psycopg.connect(DATABASE_URL, autocommit=True) as conn:
        yield conn


def fetch_rows(conn, table: str) -> list[dict]:
    """Return all rows from a JSON-backed table with their numeric `id` merged in."""
    result = conn.execute(f"SELECT id, data FROM {table} ORDER BY id")
    return [{**json.loads(data), "id": row_id} for row_id, data in result]


def _seed_products(conn) -> None:
    if conn.execute("SELECT 1 FROM products").fetchone():
        return

    for item in SEED_PRODUCTS:
        product = {
            **item,
            "diet": ["Eggless", "Egg"],
            "lead_hours": 4,
            "in_stock": True,
            "image": "",
            "slice_image": "",
            "allergens": "Dairy, gluten, soy, nuts",
            "storage": "Refrigerate; eat within 2 days.",
        }
        conn.execute("INSERT INTO products(data) VALUES(%s)", (json.dumps(product),))


def _backfill_product_photos(conn) -> None:
    for product in fetch_rows(conn, "products"):
        if not product["image"] and product["name"] in DEFAULT_PRODUCT_PHOTOS:
            product_id = product.pop("id")
            product["image"] = DEFAULT_PRODUCT_PHOTOS[product["name"]]
            conn.execute(
                "UPDATE products SET data=%s WHERE id=%s",
                (json.dumps(product), product_id),
            )

    for old_name, new_name in LEGACY_IMAGE_REPLACEMENTS:
        conn.execute(
            "UPDATE products SET data=REPLACE(data, %s, %s)",
            (old_name, new_name),
        )


def init_db() -> None:
    """Ensure required tables exist, seed default products, and apply photo updates."""
    with get_db() as conn:
        for table in TABLES:
            conn.execute(
                f"CREATE TABLE IF NOT EXISTS {table}(id SERIAL PRIMARY KEY, data TEXT)"
            )
        _seed_products(conn)
        _backfill_product_photos(conn)
