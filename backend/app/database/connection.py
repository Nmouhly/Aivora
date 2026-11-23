# app/database/connection.py
from app.config.settings import settings  # Import de l'instance, pas du module
from sqlalchemy import URL, create_engine
from sqlalchemy.orm import sessionmaker, Session

# URL de connexion MySQL
DATABASE_URL = (
    URL.create(
        "mysql+pymysql", username=settings.DB_USER, password=settings.DB_PASSWORD,
        host=settings.DB_HOST, port=settings.DB_PORT, database=settings.DB_NAME,
    )
)

# Création de l'engine SQLAlchemy
engine = create_engine(DATABASE_URL, pool_pre_ping=True)

# Création d'une session
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Dependency FastAPI
def get_db() -> Session:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Initialisation des tables
def init_db():
    from app.database.models import Base

    Base.metadata.create_all(bind=engine)
