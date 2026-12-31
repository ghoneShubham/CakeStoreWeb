import os, json, uuid, secrets
import psycopg
from contextlib import contextmanager
from datetime import datetime, date, timedelta
from zoneinfo import ZoneInfo
from fastapi import FastAPI, HTTPException, Header, Depends, UploadFile, Form, File
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

IST = ZoneInfo("Asia/Kolkata")
ADMIN_KEY = os.getenv("ADMIN_KEY")
UPLOADS = "/tmp/uploads" if os.getenv("VERCEL") else "uploads"
os.makedirs(UPLOADS, exist_ok=True)
PINCODES = {"400050": 80, "400052": 80, "400053": 120}  # pincode: delivery fee
ADDONS = {"Candles": 30, "Sparklers": 60, "Cake topper": 120, "Greeting card": 50}
SLOTS = ["10 AM - 1 PM", "1 PM - 4 PM", "4 PM - 8 PM"]
STATUSES = ["Pending payment", "Confirmed", "Baking", "Out for Delivery", "Delivered", "Cancelled"]
DAILY_CAP = 20
app = FastAPI()

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/bakery")

@contextmanager
def db():
    with psycopg.connect(DATABASE_URL, autocommit=True) as c:
        yield c

with db() as c:
    for t in ("products", "orders", "inquiries", "blackouts"):
        c.execute(f"CREATE TABLE IF NOT EXISTS {t}(id SERIAL PRIMARY KEY, data TEXT)")
    if not c.execute("SELECT 1 FROM products").fetchone():
        seed = [("Chocolate Truffle","Signature Cakes","Chocolate","Birthday",{"500g":650,"1kg":1200,"2kg":2300}),
                ("Red Velvet","Signature Cakes","Red velvet","Anniversary",{"500g":700,"1kg":1300}),
                ("Mango Bento","Bento Cakes","Mango","Gifting",{"250g":399}),
                ("Walnut Brownie Box","Brownies & Cupcakes","Chocolate","Gifting",{"Box of 6":450})]
        for n, cat, fl, oc, w in seed:
            p = dict(name=n, category=cat, flavor=fl, occasion=oc, prices=w, diet=["Eggless","Egg"],
                     lead_hours=4, in_stock=True, image="", slice_image="",
                     allergens="Dairy, gluten, soy, nuts", storage="Refrigerate; eat within 2 days.")
            c.execute("INSERT INTO products(data) VALUES(%s)", (json.dumps(p),))

def rows(c, t):
    return [{**json.loads(d), "id": i} for i, d in c.execute(f"SELECT id,data FROM {t} ORDER BY id")]

def admin(x_admin_key: str = Header("")):
    if not ADMIN_KEY or not secrets.compare_digest(x_admin_key.encode(), ADMIN_KEY.encode()):
        raise HTTPException(401, "Wrong admin key" if ADMIN_KEY else "ADMIN_KEY is not set on the server. Set it and restart.")

@app.get("/api/config")
def config():
    with db() as c:
        return {"products": rows(c, "products"), "addons": ADDONS, "slots": SLOTS, "pincodes": PINCODES}

class Item(BaseModel):
    product_id: int
    weight: str
    diet: str
    qty: int = Field(1, ge=1, le=10)
    message: str = Field("", max_length=30)
    addons: list[str] = []

class Order(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    phone: str = Field(pattern=r"^[6-9]\d{9}$")
    method: str = Field(pattern="^(delivery|pickup)$")
    address: str = Field("", max_length=300)
    pincode: str = ""
    date: date
    slot: str
    items: list[Item] = Field(min_length=1, max_length=20)

@app.post("/api/orders")
def order(o: Order, x_token: str = Header("")):
    with db() as c:
        c.execute("BEGIN"); c.execute("SELECT pg_advisory_xact_lock(1)")  # stops two buyers taking the last slot
        products = {p["id"]: p for p in rows(c, "products")}
        lines, total, lead = [], 0, 0
        for i in o.items:
            p = products.get(i.product_id)
            if not p or not p["in_stock"] or i.weight not in p["prices"] or i.diet not in p["diet"] or set(i.addons) - set(ADDONS):
                raise HTTPException(400, "An item is unavailable. Remove it and add it again.")
            total += (p["prices"][i.weight] + sum(ADDONS[a] for a in set(i.addons))) * i.qty
            lead = max(lead, p["lead_hours"])
            lines.append({**i.model_dump(), "name": p["name"]})
        if o.slot not in SLOTS:
            raise HTTPException(400, "Choose a time slot.")
        now = datetime.now(IST)
        start = datetime.combine(o.date, datetime.min.time(), IST) + timedelta(hours=[10,13,16][SLOTS.index(o.slot)])
        if start < now + timedelta(hours=lead) or (o.date == now.date() and now.hour >= 14) or o.date > now.date() + timedelta(days=60):
            raise HTTPException(400, "That slot is too soon or too far ahead. Same-day orders close at 2 PM.")
        day = str(o.date)
        booked = sum(x["date"] == day and x["status"] != "Cancelled" for x in rows(c, "orders"))
        if booked >= DAILY_CAP or any(b["date"] == day for b in rows(c, "blackouts")):
            raise HTTPException(400, "We are fully booked that day. Pick another date.")
        fee = 0
        if o.method == "delivery":
            if o.pincode not in PINCODES or len(o.address) < 10:
                raise HTTPException(400, "Enter a full address in a pincode we deliver to.")
            fee = 0 if total >= 2000 else PINCODES[o.pincode]
        data = {**o.model_dump(mode="json"), "items": lines, "fee": fee, "total": total + fee, "status": "Pending payment", "created": datetime.now(IST).isoformat(), "user_id": (find_user(c, x_token) or {}).get("id")}
        oid = c.execute("INSERT INTO orders(data) VALUES(%s) RETURNING id", (json.dumps(data),)).fetchone()[0]
        c.execute("COMMIT")
    return {"id": oid, "total": total + fee}

@app.post("/api/inquiries")
async def inquiry(name: str = Form(max_length=60), phone: str = Form(pattern=r"^[6-9]\d{9}$"),
        event_date: date = Form(), guests: str = Form(max_length=30), flavor: str = Form(max_length=60),
        method: str = Form(max_length=20), theme: str = Form(max_length=1000), image: UploadFile | None = File(None)):
    if event_date < datetime.now(IST).date() + timedelta(days=3):
        raise HTTPException(400, "Custom cakes need at least 72 hours' notice.")
    file = ""
    if image and image.filename:
        raw = await image.read(5 * 1024 * 1024 + 1)
        ext = "jpg" if raw.startswith(b"\xff\xd8\xff") else "png" if raw.startswith(b"\x89PNG") else None
        if not ext or len(raw) > 5 * 1024 * 1024:
            raise HTTPException(400, "Upload a JPG or PNG up to 5 MB.")
        file = f"{uuid.uuid4().hex}.{ext}"
        with open(f"{UPLOADS}/{file}", "wb") as f:
            f.write(raw)
    data = dict(name=name, phone=phone, event_date=str(event_date), guests=guests, flavor=flavor, method=method, theme=theme, image=file)
    with db() as c:
        c.execute("INSERT INTO inquiries(data) VALUES(%s)", (json.dumps(data),))
    return {"message": "Request received. We will send a quote on WhatsApp within 24 hours."}

@app.get("/api/admin", dependencies=[Depends(admin)])
def dashboard(day: str = ""):
    with db() as c:
        orders = [o for o in rows(c, "orders") if not day or o["date"] == day]
        sheet = {}
        for o in orders:
            if o["status"] in ("Confirmed", "Baking"):
                for i in o["items"]:
                    k = f'{i["weight"]} {i["name"]} ({i["diet"]})' + (f' - "{i["message"]}"' if i["message"] else "")
                    sheet[k] = sheet.get(k, 0) + i["qty"]
        return {"orders": orders, "sheet": sheet, "statuses": STATUSES, **{t: rows(c, t) for t in ("products", "inquiries", "blackouts")}}

@app.put("/api/admin/{table}/{rid}", dependencies=[Depends(admin)])
def update(table: str, rid: int, patch: dict):
    allowed = {"orders": STATUSES, "inquiries": ["New", "Done", "Cancelled"]}
    if table not in ("products", *allowed) or (table in allowed and (set(patch) != {"status"} or patch["status"] not in allowed[table])):
        raise HTTPException(400, "Invalid change")
    with db() as c:
        r = c.execute(f"SELECT data FROM {table} WHERE id=%s", (rid,)).fetchone()
        if not r:
            raise HTTPException(404, "Not found")
        c.execute(f"UPDATE {table} SET data=%s WHERE id=%s", (json.dumps({**json.loads(r[0]), **patch}), rid))

@app.post("/api/admin/{table}", dependencies=[Depends(admin)])
def create(table: str, data: dict):
    if table not in ("products", "blackouts"):
        raise HTTPException(400, "Invalid table")
    with db() as c:
        c.execute(f"INSERT INTO {table}(data) VALUES(%s)", (json.dumps(data),))

import hashlib
with db() as c:
    c.execute("CREATE TABLE IF NOT EXISTS users(id SERIAL PRIMARY KEY, data TEXT)")
    PHOTOS = {'Chocolate Truffle': 'https://commons.wikimedia.org/wiki/Special:FilePath/Chocolate%20Fondant.jpg?width=700', 'Red Velvet': 'https://commons.wikimedia.org/wiki/Special:FilePath/Red%20Velvet%20Cake%20Waldorf%20Astoria.jpg?width=700', 'Mango Bento': 'https://commons.wikimedia.org/wiki/Special:FilePath/Mango%20Sponge%20Cake%20-%20Bread%20Top%20%281159076220%29.jpg?width=700', 'Walnut Brownie Box': 'https://commons.wikimedia.org/wiki/Special:FilePath/Amandine%20cake.jpg?width=700'}
    for p in rows(c, "products"):
        if not p["image"] and p["name"] in PHOTOS:
            pid = p.pop("id"); p["image"] = PHOTOS[p["name"]]
            c.execute("UPDATE products SET data=%s WHERE id=%s", (json.dumps(p), pid))

with db() as c:  # replace the old tea tray photo in existing databases
    c.execute("UPDATE products SET data=REPLACE(data, %s, %s)", ("Chocolate%20cake%20and%20tea%20service.jpg", "Chocolate%20Fondant.jpg"))

with db() as c:  # replace the dark fondant photo in existing databases
    c.execute("UPDATE products SET data=REPLACE(data, %s, %s)", ("Chocolate%20Fondant.jpg", "Black%20Forest%20gateau.jpg"))

with db() as c:  # adds these cakes once, to new and existing databases
    names = {p["name"] for p in rows(c, "products")}
    for n, fl, oc, half, full, img in [('Princess Cake', 'Vanilla', 'Birthday', 750, 1400, 'https://commons.wikimedia.org/wiki/Special:FilePath/Princess%20cake%20in%20Gothenburg%20%286495006173%29%20%28cropped%29.jpg?width=700'), ('Fruit and Cream Cake', 'Fruit', 'Birthday', 700, 1300, 'https://commons.wikimedia.org/wiki/Special:FilePath/Cream%20and%20fruits%20Christmas%20cake%2C%20Italy.jpg?width=700'), ('White Ball Cake', 'Vanilla', 'Anniversary', 800, 1500, 'https://commons.wikimedia.org/wiki/Special:FilePath/White%20ball%20cake.jpg?width=700'), ('Rose Cake', 'Vanilla', 'Gifting', 850, 1600, 'https://commons.wikimedia.org/wiki/Special:FilePath/Cake%20with%20rose.jpg?width=700')]:
        if n not in names:
            p = dict(name=n, category="Signature Cakes", flavor=fl, occasion=oc, prices={"500g": half, "1kg": full},
                     diet=["Eggless", "Egg"], lead_hours=4, in_stock=True, image=img, slice_image="",
                     allergens="Dairy, gluten, soy, nuts", storage="Refrigerate; eat within 2 days.")
            c.execute("INSERT INTO products(data) VALUES(%s)", (json.dumps(p),))

with db() as c:  # tiered cakes, added once
    names = {p["name"] for p in rows(c, "products")}
    for n, fl, layers, small, big, f in [('Pink Blossom 2 Layer', 'Vanilla', 2, 1600, 2900, 'https://commons.wikimedia.org/wiki/Special:FilePath/Pink%20tiered%20cake%2C%202009.jpg?width=700'), ('Raspberry 2 Layer', 'Fruit', 2, 1800, 3200, 'https://commons.wikimedia.org/wiki/Special:FilePath/Wedding%20Cake%20Framboises%20-%20Cake%20Design.jpg?width=700'), ('Rose Garden 3 Layer', 'Vanilla', 3, 3200, 4600, 'https://commons.wikimedia.org/wiki/Special:FilePath/Wedding%20Cake%20-%20With%20Roses.jpg?width=700'), ('Summer Bloom 3 Layer', 'Fruit', 3, 3400, 4900, 'https://commons.wikimedia.org/wiki/Special:FilePath/Summer%20wedding%20cake%20with%20flower.jpg?width=700'), ('Grand Pillar 4 Layer', 'Vanilla', 4, 6200, 8500, 'https://commons.wikimedia.org/wiki/Special:FilePath/Wedding%20cake%20with%20pillar%20supports%2C%202009.jpg?width=700')]:
        if n not in names:
            p = dict(name=n, category="Layer Cakes", flavor=fl, occasion="Wedding", layers=layers,
                     prices={f"{layers}kg": small, f"{layers + 1}kg": big}, diet=["Eggless", "Egg"], lead_hours=72,
                     in_stock=True, image=f, slice_image="", allergens="Dairy, gluten, soy, nuts",
                     storage="Refrigerate; eat within 2 days.")
            c.execute("INSERT INTO products(data) VALUES(%s)", (json.dumps(p),))

def pw(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 200_000).hex()

def find_user(c, token):
    h = hashlib.sha256(token.encode()).hexdigest()
    return next((u for u in rows(c, "users") if token and u["token"] == h), None)

class Login(BaseModel):
    email: str = Field(pattern=r"^\S+@\S+\.\S+$", max_length=100)
    password: str = Field(min_length=8, max_length=100)
    name: str = Field("", max_length=60)

class Profile(BaseModel):
    name: str = Field("", max_length=60)
    phone: str = Field("", max_length=10)
    address: str = Field("", max_length=300)
    pincode: str = Field("", max_length=6)

@app.post("/api/auth/{mode}")
def auth(mode: str, x: Login):
    email, token = x.email.lower(), secrets.token_urlsafe(32)
    with db() as c:
        c.execute("BEGIN"); c.execute("SELECT pg_advisory_xact_lock(1)")
        u = next((u for u in rows(c, "users") if u["email"] == email), None)
        if mode == "register":
            if u:
                raise HTTPException(400, "That email is already registered. Log in instead.")
            salt = secrets.token_hex(16)
            u = {"email": email, "name": x.name.strip(), "salt": salt, "hash": pw(x.password, salt)}
            u["id"] = c.execute("INSERT INTO users(data) VALUES('{}') RETURNING id").fetchone()[0]
        elif not u or not secrets.compare_digest(u["hash"], pw(x.password, u["salt"])):
            raise HTTPException(401, "Wrong email or password.")
        uid = u.pop("id"); u["token"] = hashlib.sha256(token.encode()).hexdigest()
        c.execute("UPDATE users SET data=%s WHERE id=%s", (json.dumps(u), uid))
        c.execute("COMMIT")
    return {"token": token}

@app.get("/api/me")
def me(x_token: str = Header("")):
    with db() as c:
        u = find_user(c, x_token)
        if not u:
            raise HTTPException(401, "Please log in.")
        orders = [o for o in rows(c, "orders") if o.get("user_id") == u["id"]]
    return {**{k: u.get(k, "") for k in ("email", *Profile.model_fields)}, "orders": orders}

@app.put("/api/me")
def save_me(p: Profile, x_token: str = Header("")):
    with db() as c:
        u = find_user(c, x_token)
        if not u:
            raise HTTPException(401, "Please log in.")
        uid = u.pop("id")
        c.execute("UPDATE users SET data=%s WHERE id=%s", (json.dumps({**u, **p.model_dump()}), uid))
    return {}

def cancellable(o):
    return bool(o.get("created")) and o["status"] in ("Pending payment", "Confirmed") and datetime.now(IST) - datetime.fromisoformat(o["created"]) <= timedelta(hours=24)

class Cancel(BaseModel):
    id: int
    phone: str

@app.post("/api/cancel")
def cancel(x: Cancel):
    with db() as c:
        c.execute("BEGIN")
        r = c.execute("SELECT data FROM orders WHERE id=%s FOR UPDATE", (x.id,)).fetchone()
        o = json.loads(r[0]) if r else None
        if not o or o["phone"] != x.phone:
            raise HTTPException(404, "No order matches that number and phone.")
        if not cancellable(o):
            raise HTTPException(400, "This order can no longer be cancelled. Please contact us.")
        c.execute("UPDATE orders SET data=%s WHERE id=%s", (json.dumps({**o, "status": "Cancelled"}), x.id))
        c.execute("COMMIT")
    return {}

@app.delete("/api/admin/blackouts/{rid}", dependencies=[Depends(admin)])
def unblock(rid: int):
    with db() as c:
        c.execute("DELETE FROM blackouts WHERE id=%s", (rid,))

@app.get("/api/track")
def track(id: int, phone: str):
    with db() as c:
        o = next((o for o in rows(c, "orders") if o["id"] == id and o["phone"] == phone), None)
    if not o:
        raise HTTPException(404, "No order matches that number and phone.")
    return {**{k: o[k] for k in ("id", "status", "date", "slot", "total", "method")}, "cancellable": cancellable(o)}

app.mount("/uploads", StaticFiles(directory=UPLOADS), name="uploads")
app.mount("/", StaticFiles(directory="static", html=True), name="static")
