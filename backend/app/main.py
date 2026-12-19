from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import Base, engine
from .routers import auth, todos, notes, movies, gold, cricket

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Life Hub API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
    ],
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
