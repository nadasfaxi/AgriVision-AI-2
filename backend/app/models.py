import enum
import uuid
from datetime import datetime

from geoalchemy2 import Geometry
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime, ForeignKey, Enum, Text, JSON
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base


def gen_uuid():
    return str(uuid.uuid4())


class UserRole(str, enum.Enum):
    farmer = "farmer"
    cooperative = "cooperative"
    agronomist = "agronomist"
    student = "student"


class SeverityLevel(str, enum.Enum):
    info = "info"
    warning = "warning"
    critical = "critical"


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password = Column(String, nullable=False)  # hash bcrypt
    role = Column(Enum(UserRole), default=UserRole.farmer)
    language = Column(String, default="fr")
    dark_mode = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    parcels = relationship("Parcel", back_populates="owner", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    plant_scans = relationship("PlantScan", back_populates="user", cascade="all, delete-orphan")


class Parcel(Base):
    __tablename__ = "parcels"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    geom = Column(Geometry(geometry_type="POINT", srid=4326), nullable=True)
    polygon_coordinates = Column(JSON, nullable=True)
    surface_ha = Column(Float, nullable=False)
    crop_type = Column(String, nullable=False)
    plant_date = Column(DateTime, nullable=True)
    irrigation_method = Column(String, default="goutte-a-goutte")
    created_at = Column(DateTime, default=datetime.utcnow)

    owner = relationship("User", back_populates="parcels")
    ndvi_records = relationship("NdviRecord", back_populates="parcel", cascade="all, delete-orphan")
    weather_data = relationship("WeatherData", back_populates="parcel", cascade="all, delete-orphan")
    irrigation_recs = relationship("IrrigationRec", back_populates="parcel", cascade="all, delete-orphan")
    predictions = relationship("Prediction", back_populates="parcel", cascade="all, delete-orphan")


class NdviRecord(Base):
    __tablename__ = "ndvi_records"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    parcel_id = Column(UUID(as_uuid=False), ForeignKey("parcels.id"), nullable=False)
    ndvi_value = Column(Float, nullable=False)
    image_url = Column(String, nullable=True)
    recorded_at = Column(DateTime, default=datetime.utcnow)

    parcel = relationship("Parcel", back_populates="ndvi_records")


class WeatherData(Base):
    __tablename__ = "weather_data"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    parcel_id = Column(UUID(as_uuid=False), ForeignKey("parcels.id"), nullable=False)
    temp = Column(Float, nullable=True)
    humidity = Column(Float, nullable=True)
    wind = Column(Float, nullable=True)
    rain = Column(Float, nullable=True)
    date = Column(DateTime, default=datetime.utcnow)

    parcel = relationship("Parcel", back_populates="weather_data")


class IrrigationRec(Base):
    __tablename__ = "irrigation_recs"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    parcel_id = Column(UUID(as_uuid=False), ForeignKey("parcels.id"), nullable=False)
    water_needed_m3 = Column(Float, nullable=False)
    etp_mm = Column(Float, nullable=True)
    optimal_date = Column(DateTime, nullable=True)
    duration_min = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    parcel = relationship("Parcel", back_populates="irrigation_recs")


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    parcel_id = Column(UUID(as_uuid=False), ForeignKey("parcels.id"), nullable=False)
    model_type = Column(String, nullable=False)  # ndvi_forecast, water_stress, drought_risk, yield
    ndvi_predicted = Column(Float, nullable=True)
    yield_pred = Column(Float, nullable=True)
    risk_level = Column(String, nullable=True)  # faible / moyen / eleve
    created_at = Column(DateTime, default=datetime.utcnow)

    parcel = relationship("Parcel", back_populates="predictions")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False)
    type = Column(String, nullable=False)  # stress_hydrique, gel, secheresse, maladie, irrigation
    message = Column(Text, nullable=False)
    severity = Column(Enum(SeverityLevel), default=SeverityLevel.info)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="notifications")


class PlantScan(Base):
    __tablename__ = "plant_scans"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False)
    image_url = Column(String, nullable=False)
    species = Column(String, nullable=True)
    confidence = Column(Float, nullable=True)
    diseases = Column(Text, nullable=True)  # JSON stringifie : nom, probabilite, gravite
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="plant_scans")
