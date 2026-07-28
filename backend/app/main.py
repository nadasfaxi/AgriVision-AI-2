from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from app.database import Base, engine
from app.routers import auth, parcels, ndvi, irrigation, predictions, notifications

# Cree les tables si elles n'existent pas encore (pour le dev ; utiliser Alembic en prod)
Base.metadata.create_all(bind=engine)

inspector = inspect(engine)
if "parcels" in inspector.get_table_names():
    parcel_columns = {column["name"] for column in inspector.get_columns("parcels")}
    if "polygon_coordinates" not in parcel_columns:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE parcels ADD COLUMN polygon_coordinates JSON"))

app = FastAPI(
    title="AgriVision AI API",
    description="Plateforme intelligente d'aide a la decision agricole",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # URL du frontend React (Vite)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(parcels.router)
app.include_router(ndvi.router)
app.include_router(irrigation.router)
app.include_router(predictions.router)
app.include_router(notifications.router)


@app.get("/")
def root():
    return {"message": "AgriVision AI API", "status": "ok"}


@app.get("/health")
def health():
    return {"status": "healthy"}
