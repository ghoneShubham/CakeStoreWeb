import json
import os
import uuid
from datetime import date, datetime, timedelta

from fastapi import APIRouter, File, Form, Header, HTTPException, UploadFile

from app.config import (
    ADDONS,
    CUSTOM_CAKE_NOTICE_DAYS,
    DAILY_CAP,
    FREE_DELIVERY_THRESHOLD,
    IST,
    MAX_ADVANCE_DAYS,
    MAX_UPLOAD_BYTES,
    PINCODES,
    SAME_DAY_CUTOFF_HOUR,
    SLOT_START_HOURS,
    SLOTS,
    UPLOADS_DIR,
)
from app.database import fetch_rows, get_db
from app.schemas import OrderCreate
from app.security import find_user_by_token

router = APIRouter(prefix="/api", tags=["shop"])


@router.get("/config")
def get_config():
    with get_db() as conn:
        return {
            "products": fetch_rows(conn, "products"),
            "addons": ADDONS,
            "slots": SLOTS,
            "pincodes": PINCODES,
        }


def _calculate_order_items(items, products: dict[int, dict]) -> tuple[list[dict], int, int]:
    """Validate requested items and compute line payloads, subtotal, and max lead hours."""
    lines = []
    subtotal = 0
    max_lead_hours = 0

    for item in items:
        product = products.get(item.product_id)
        invalid_addon = bool(set(item.addons) - set(ADDONS))
        if (
            not product
            or not product["in_stock"]
            or item.weight not in product["prices"]
            or item.diet not in product["diet"]
            or invalid_addon
        ):
            raise HTTPException(400, "An item is unavailable. Remove it and add it again.")

        addon_cost = sum(ADDONS[name] for name in set(item.addons))
        subtotal += (product["prices"][item.weight] + addon_cost) * item.qty
        max_lead_hours = max(max_lead_hours, product["lead_hours"])
        lines.append({**item.model_dump(), "name": product["name"]})

    return lines, subtotal, max_lead_hours


def _validate_slot(order_date: date, slot: str, lead_hours: int) -> None:
    if slot not in SLOTS:
        raise HTTPException(400, "Choose a time slot.")

    now = datetime.now(IST)
    slot_hour = SLOT_START_HOURS[SLOTS.index(slot)]
    slot_start = datetime.combine(order_date, datetime.min.time(), IST) + timedelta(hours=slot_hour)

    too_soon = slot_start < now + timedelta(hours=lead_hours)
    past_same_day_cutoff = order_date == now.date() and now.hour >= SAME_DAY_CUTOFF_HOUR
    too_far_ahead = order_date > now.date() + timedelta(days=MAX_ADVANCE_DAYS)

    if too_soon or past_same_day_cutoff or too_far_ahead:
        raise HTTPException(
            400,
            "That slot is too soon or too far ahead. Same-day orders close at 2 PM.",
        )


def _calculate_delivery_fee(order: OrderCreate, subtotal: int) -> int:
    if order.method != "delivery":
        return 0
    if order.pincode not in PINCODES or len(order.address) < 10:
        raise HTTPException(400, "Enter a full address in a pincode we deliver to.")
    return 0 if subtotal >= FREE_DELIVERY_THRESHOLD else PINCODES[order.pincode]


@router.post("/orders")
def create_order(order: OrderCreate, x_token: str = Header("")):
    with get_db() as conn:
        with conn.transaction():
            # Prevent concurrent orders from overselling the daily capacity.
            conn.execute("SELECT pg_advisory_xact_lock(1)")

            products = {p["id"]: p for p in fetch_rows(conn, "products")}
            lines, subtotal, lead_hours = _calculate_order_items(order.items, products)
            _validate_slot(order.date, order.slot, lead_hours)

            day_str = str(order.date)
            booked_count = sum(
                existing["date"] == day_str and existing["status"] != "Cancelled"
                for existing in fetch_rows(conn, "orders")
            )
            is_blackout = any(b["date"] == day_str for b in fetch_rows(conn, "blackouts"))
            if booked_count >= DAILY_CAP or is_blackout:
                raise HTTPException(400, "We are fully booked that day. Pick another date.")

            fee = _calculate_delivery_fee(order, subtotal)
            user = find_user_by_token(conn, x_token)
            order_data = {
                **order.model_dump(mode="json"),
                "items": lines,
                "fee": fee,
                "total": subtotal + fee,
                "status": "Pending payment",
                "user_id": user["id"] if user else None,
            }
            order_id = conn.execute(
                "INSERT INTO orders(data) VALUES(%s) RETURNING id",
                (json.dumps(order_data),),
            ).fetchone()[0]

    return {"id": order_id, "total": subtotal + fee}


async def _save_reference_image(image: UploadFile | None) -> str:
    if not image or not image.filename:
        return ""

    raw = await image.read(MAX_UPLOAD_BYTES + 1)
    if raw.startswith(b"\xff\xd8\xff"):
        ext = "jpg"
    elif raw.startswith(b"\x89PNG"):
        ext = "png"
    else:
        ext = None

    if not ext or len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(400, "Upload a JPG or PNG up to 5 MB.")

    os.makedirs(UPLOADS_DIR, exist_ok=True)
    filename = f"{uuid.uuid4().hex}.{ext}"
    with open(os.path.join(UPLOADS_DIR, filename), "wb") as file_obj:
        file_obj.write(raw)
    return filename


@router.post("/inquiries")
async def create_inquiry(
    name: str = Form(max_length=60),
    phone: str = Form(pattern=r"^[6-9]\d{9}$"),
    event_date: date = Form(),
    guests: str = Form(max_length=30),
    flavor: str = Form(max_length=60),
    method: str = Form(max_length=20),
    theme: str = Form(max_length=1000),
    image: UploadFile | None = File(None),
):
    min_date = datetime.now(IST).date() + timedelta(days=CUSTOM_CAKE_NOTICE_DAYS)
    if event_date < min_date:
        raise HTTPException(400, "Custom cakes need at least 72 hours' notice.")

    filename = await _save_reference_image(image)
    inquiry_data = {
        "name": name,
        "phone": phone,
        "event_date": str(event_date),
        "guests": guests,
        "flavor": flavor,
        "method": method,
        "theme": theme,
        "image": filename,
    }
    with get_db() as conn:
        conn.execute("INSERT INTO inquiries(data) VALUES(%s)", (json.dumps(inquiry_data),))

    return {"message": "Request received. We will send a quote on WhatsApp within 24 hours."}


@router.get("/track")
def track_order(id: int, phone: str):
    with get_db() as conn:
        order = next(
            (o for o in fetch_rows(conn, "orders") if o["id"] == id and o["phone"] == phone),
            None,
        )

    if not order:
        raise HTTPException(404, "No order matches that number and phone.")

    fields = ("id", "status", "date", "slot", "total", "method")
    return {key: order[key] for key in fields}
