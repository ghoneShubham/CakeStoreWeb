from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles

from app.config import STATIC_DIR, UPLOADS_DIR
from app.database import init_db
from app.routes import admin, auth, shop


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Crumb & Candle API", lifespan=lifespan)

app.include_router(shop.router)
app.include_router(auth.router)
app.include_router(admin.router)


@app.get("/admin")
@app.get("/admin.html")
def redirect_admin():
    return RedirectResponse(url="/#/admin")


app.mount("/uploads", StaticFiles(directory=UPLOADS_DIR), name="uploads")
app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")
