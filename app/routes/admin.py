import json

from fastapi import APIRouter, Depends, HTTPException

from app.config import STATUSES
from app.database import fetch_rows, get_db
from app.security import require_admin

router = APIRouter(
    prefix="/api/admin",
    tags=["admin"],
    dependencies=[Depends(require_admin)],
)


def _build_production_sheet(orders: list[dict]) -> dict[str, int]:
    sheet: dict[str, int] = {}
    for order in orders:
        if order["status"] not in ("Confirmed", "Baking"):
            continue
        for item in order["items"]:
            note = f' - "{item["message"]}"' if item["message"] else ""
            label = f'{item["weight"]} {item["name"]} ({item["diet"]}){note}'
            sheet[label] = sheet.get(label, 0) + item["qty"]
    return sheet


@router.get("")
def get_dashboard(day: str = ""):
    with get_db() as conn:
        orders = [o for o in fetch_rows(conn, "orders") if not day or o["date"] == day]
        return {
            "orders": orders,
            "sheet": _build_production_sheet(orders),
            "statuses": STATUSES,
            "products": fetch_rows(conn, "products"),
            "inquiries": fetch_rows(conn, "inquiries"),
            "blackouts": fetch_rows(conn, "blackouts"),
        }


@router.put("/{table}/{row_id}")
def update_record(table: str, row_id: int, patch: dict):
    is_invalid_table = table not in ("orders", "products")
    is_invalid_order_patch = table == "orders" and (
        set(patch) != {"status"} or patch["status"] not in STATUSES
    )
    if is_invalid_table or is_invalid_order_patch:
        raise HTTPException(400, "Invalid change")

    with get_db() as conn:
        row = conn.execute(f"SELECT data FROM {table} WHERE id=%s", (row_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Not found")

        updated = {**json.loads(row[0]), **patch}
        conn.execute(f"UPDATE {table} SET data=%s WHERE id=%s", (json.dumps(updated), row_id))


@router.post("/{table}")
def create_record(table: str, data: dict):
    if table not in ("products", "blackouts"):
        raise HTTPException(400, "Invalid table")

    with get_db() as conn:
        conn.execute(f"INSERT INTO {table}(data) VALUES(%s)", (json.dumps(data),))
