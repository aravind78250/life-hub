import os

import certifi
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.orm import sessionmaker, declarative_base

load_dotenv()

URL_OBJ = URL.create(
    "mysql+pymysql",
    username=os.getenv("DB_USER"),
    password=os.getenv("DB_PASSWORD"),
    host=os.getenv("DB_HOST"),
    port=int(os.getenv("DB_PORT", "3306")),
    database=os.getenv("DB_NAME"),
)

# Cloud databases require an encrypted (TLS) connection.
# Set DB_SSL=true in the hosting dashboard. Leave it unset for local MySQL.
connect_args = {}
if os.getenv("DB_SSL", "").strip().lower() in ("1", "true", "yes"):
    connect_args["ssl"] = {"ca": certifi.where()}

engine = create_engine(
    URL_OBJ,
    pool_pre_ping=True,   # test a connection before using it
    pool_recycle=280,     # replace connections before the cloud database closes them
    connect_args=connect_args,
)
SessionLocal = sessionmaker(bind=engine, autoflush=False)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
