from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .database import init_indexes
from .routers import auth, employees, requests, misc


@asynccontextmanager
async def lifespan(_):
    init_indexes()
    yield


app = FastAPI(title="Smart Employee Service Portal", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+", allow_methods=["*"], allow_headers=["*"])
for r in (auth, employees, requests, misc):
    app.include_router(r.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
