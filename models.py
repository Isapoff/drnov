from sqlalchemy import Column, Integer, String, Date, DateTime, Boolean, Text, ForeignKey, Enum, Float
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base


class RoleEnum(str, enum.Enum):
    admin = "admin"
    doctor = "doctor"


class AppointmentStatus(str, enum.Enum):
    scheduled = "scheduled"
    in_progress = "in_progress"
    completed = "completed"
    cancelled = "cancelled"


class Branch(Base):
    __tablename__ = "branches"
    id         = Column(String, primary_key=True)
    name       = Column(String(100), nullable=False)
    short_name = Column(String(50),  nullable=False)
    address    = Column(String(200), nullable=False)
    phone      = Column(String(50))
    hours      = Column(String(100))
    color      = Column(String(20), default="#2196f3")

    users        = relationship("User",        back_populates="branch",
                                foreign_keys="User.branch_id")
    appointments = relationship("Appointment", back_populates="branch",
                                foreign_keys="Appointment.branch_id")


class User(Base):
    __tablename__ = "users"
    id               = Column(Integer, primary_key=True, index=True)
    full_name        = Column(String(200), nullable=False)
    email            = Column(String(200), unique=True, index=True, nullable=False)
    hashed_password  = Column(String(200), nullable=False)
    role             = Column(Enum(RoleEnum), nullable=False)
    branch_id        = Column(String, ForeignKey("branches.id"), nullable=False)
    specialization   = Column(String(100))
    experience_years = Column(Integer, default=0)
    is_active        = Column(Boolean, default=True)
    created_at       = Column(DateTime(timezone=True), server_default=func.now())

    branch               = relationship("Branch", back_populates="users",
                                        foreign_keys=[branch_id])
    appointments         = relationship("Appointment", back_populates="doctor",
                                        foreign_keys="Appointment.doctor_id")
    booked_appointments  = relationship("Appointment", back_populates="booked_by",
                                        foreign_keys="Appointment.booked_by_user_id")
    medical_records      = relationship("MedicalRecord", back_populates="doctor",
                                        foreign_keys="MedicalRecord.doctor_id")


class Patient(Base):
    __tablename__ = "patients"
    id                      = Column(Integer, primary_key=True, index=True)
    full_name               = Column(String(200), nullable=False, index=True)
    birth_date              = Column(Date)
    gender                  = Column(String(10))
    phone                   = Column(String(50), nullable=False)
    email                   = Column(String(200))
    address                 = Column(String(300))
    allergies               = Column(Text, default="—")
    chronic_conditions      = Column(Text, default="—")
    blood_pressure          = Column(String(20))
    pulse                   = Column(Integer)
    temperature             = Column(Float)
    weight                  = Column(Float)
    registered_at           = Column(DateTime(timezone=True), server_default=func.now())
    registered_by_branch_id = Column(String, ForeignKey("branches.id"))

    registered_branch = relationship("Branch", foreign_keys=[registered_by_branch_id])
    appointments      = relationship("Appointment", back_populates="patient",
                                     foreign_keys="Appointment.patient_id")
    medical_records   = relationship("MedicalRecord", back_populates="patient",
                                     foreign_keys="MedicalRecord.patient_id",
                                     order_by="MedicalRecord.visit_date.desc()")


class Appointment(Base):
    __tablename__ = "appointments"
    id                    = Column(Integer, primary_key=True, index=True)
    patient_id            = Column(Integer, ForeignKey("patients.id"),  nullable=False)
    doctor_id             = Column(Integer, ForeignKey("users.id"),     nullable=False)
    branch_id             = Column(String,  ForeignKey("branches.id"),  nullable=False)
    appointment_date      = Column(Date,    nullable=False)
    appointment_time      = Column(String(10), nullable=False)
    reason                = Column(Text)
    status                = Column(Enum(AppointmentStatus), default=AppointmentStatus.scheduled)
    is_cross_branch       = Column(Boolean, default=False)
    booked_from_branch_id = Column(String,  ForeignKey("branches.id"))
    booked_by_user_id     = Column(Integer, ForeignKey("users.id"))
    created_at            = Column(DateTime(timezone=True), server_default=func.now())

    patient            = relationship("Patient",  back_populates="appointments",
                                      foreign_keys=[patient_id])
    doctor             = relationship("User",     back_populates="appointments",
                                      foreign_keys=[doctor_id])
    branch             = relationship("Branch",   back_populates="appointments",
                                      foreign_keys=[branch_id])
    booked_from_branch = relationship("Branch",   foreign_keys=[booked_from_branch_id])
    booked_by          = relationship("User",     back_populates="booked_appointments",
                                      foreign_keys=[booked_by_user_id])


class MedicalRecord(Base):
    __tablename__ = "medical_records"
    id                    = Column(Integer, primary_key=True, index=True)
    patient_id            = Column(Integer, ForeignKey("patients.id"),     nullable=False)
    doctor_id             = Column(Integer, ForeignKey("users.id"),        nullable=False)
    branch_id             = Column(String,  ForeignKey("branches.id"),     nullable=False)
    appointment_id        = Column(Integer, ForeignKey("appointments.id"), nullable=True)
    visit_date            = Column(Date,    nullable=False)
    title                 = Column(String(300), nullable=False)
    diagnosis             = Column(Text, nullable=False)
    treatment             = Column(Text, nullable=False)
    notes                 = Column(Text)
    blood_pressure        = Column(String(20))
    pulse                 = Column(Integer)
    temperature           = Column(Float)
    weight                = Column(Float)
    is_cross_branch       = Column(Boolean, default=False)
    booked_from_branch_id = Column(String, ForeignKey("branches.id"))
    created_at            = Column(DateTime(timezone=True), server_default=func.now())
    updated_at            = Column(DateTime(timezone=True), onupdate=func.now())

    patient            = relationship("Patient",  back_populates="medical_records",
                                      foreign_keys=[patient_id])
    doctor             = relationship("User",     back_populates="medical_records",
                                      foreign_keys=[doctor_id])
    branch             = relationship("Branch",   foreign_keys=[branch_id])
    booked_from_branch = relationship("Branch",   foreign_keys=[booked_from_branch_id])
    analyses           = relationship("Analysis",  back_populates="record",
                                      cascade="all, delete-orphan")
    tags               = relationship("RecordTag", back_populates="record",
                                      cascade="all, delete-orphan")


class Analysis(Base):
    __tablename__ = "analyses"
    id        = Column(Integer, primary_key=True, index=True)
    record_id = Column(Integer, ForeignKey("medical_records.id"), nullable=False)
    name      = Column(String(200), nullable=False)
    value     = Column(String(300), nullable=False)
    norm      = Column(String(200), default="—")

    record = relationship("MedicalRecord", back_populates="analyses")


class RecordTag(Base):
    __tablename__ = "record_tags"
    id        = Column(Integer, primary_key=True, index=True)
    record_id = Column(Integer, ForeignKey("medical_records.id"), nullable=False)
    tag       = Column(String(100), nullable=False)

    record = relationship("MedicalRecord", back_populates="tags")
