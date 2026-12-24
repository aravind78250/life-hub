import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, engine
from .routers import auth, todos, notes, movies, gold, cricket

load_dotenv()
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Life Hub API")

# Websites allowed to call this API. Local development is always allowed.
# In production, set FRONTEND_URL to your website address
# (several addresses can be separated by commas).
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
]
for url in os.getenv("FRONTEND_URL", "").split(","):
    url = url.strip().rstrip("/")
    if url:
        origins.append(url)

print("CORS origins:", origins, flush=True)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=r"https://life-hub[a-z0-9-]*\.vercel\.app",
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(todos.router)
app.include_router(notes.router)
app.include_router(movies.router)
app.include_router(gold.router)
app.include_router(cricket.router)


@app.get("/")
def health():
    return {"status": "ok"}


@app.get("/")
def health():
    return {"status": "ok", "allowed_origins": origins}