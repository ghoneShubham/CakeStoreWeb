import os
from pathlib import Path
from zoneinfo import ZoneInfo


def _load_dotenv(env_path: Path) -> None:
    """Load key=value pairs from a local .env file without overriding existing env vars."""
    if not env_path.is_file():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key:
            os.environ.setdefault(key, value)


_load_dotenv(Path(__file__).resolve().parent.parent / ".env")

IST = ZoneInfo("Asia/Kolkata")

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:postgres@localhost:5432/bakery",
)
ADMIN_KEY = os.getenv("ADMIN_KEY")

PINCODES = {
    "400050": 80,
    "400052": 80,
    "400053": 120,
}  # pincode -> delivery fee (INR)

ADDONS = {
    "Candles": 30,
    "Sparklers": 60,
    "Cake topper": 120,
    "Greeting card": 50,
}

SLOTS = [
    "10 AM - 1 PM",
    "1 PM - 4 PM",
    "4 PM - 8 PM",
]
SLOT_START_HOURS = [10, 13, 16]

STATUSES = [
    "Pending payment",
    "Confirmed",
    "Baking",
    "Out for Delivery",
    "Delivered",
    "Cancelled",
]

DAILY_CAP = 20
MAX_ADVANCE_DAYS = 60
SAME_DAY_CUTOFF_HOUR = 14
FREE_DELIVERY_THRESHOLD = 2000
CUSTOM_CAKE_NOTICE_DAYS = 3
MAX_UPLOAD_BYTES = 5 * 1024 * 1024

UPLOADS_DIR = "uploads"
STATIC_DIR = "frontend/dist"

DEFAULT_PRODUCT_PHOTOS = {
    "Chocolate Truffle": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/"
        "Black%20Forest%20gateau.jpg?width=700"
    ),
    "Red Velvet": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/"
        "Red%20Velvet%20Cake%20Waldorf%20Astoria.jpg?width=700"
    ),
    "Mango Bento": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/"
        "Mango%20Sponge%20Cake%20-%20Bread%20Top%20%281159076220%29.jpg?width=700"
    ),
    "Walnut Brownie Box": (
        "https://commons.wikimedia.org/wiki/Special:FilePath/"
        "Amandine%20cake.jpg?width=700"
    ),
}

SEED_PRODUCTS = [
    {
        "name": "Chocolate Truffle",
        "category": "Signature Cakes",
        "flavor": "Chocolate",
        "occasion": "Birthday",
        "prices": {"500g": 650, "1kg": 1200, "2kg": 2300},
    },
    {
        "name": "Red Velvet",
        "category": "Signature Cakes",
        "flavor": "Red velvet",
        "occasion": "Anniversary",
        "prices": {"500g": 700, "1kg": 1300},
    },
    {
        "name": "Mango Bento",
        "category": "Bento Cakes",
        "flavor": "Mango",
        "occasion": "Gifting",
        "prices": {"250g": 399},
    },
    {
        "name": "Walnut Brownie Box",
        "category": "Brownies & Cupcakes",
        "flavor": "Chocolate",
        "occasion": "Gifting",
        "prices": {"Box of 6": 450},
    },
]
