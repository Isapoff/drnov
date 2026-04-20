from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import date
from app.database import get_db
from app.models.models import Appointment, Patient, User
from app.schemas.schemas import AppointmentCreate, AppointmentOut, AppointmentUpdate
from app.core.security import get_current_user

router = APIRouter(prefix="/api/appointments", tags=["appointments"])


def _load_appt(appt_id: int, db: Session) -> Appointment:
    return db.query(Appointment).options(
        joinedload(Appointment.patient).joinedload(Patient.registered_branch),
        joinedload(Appointment.doctor).joinedload(User.branch),
        joinedload(Appointment.branch),
        joinedload(Appointment.booked_from_branch),
        joinedload(Appointment.booked_by).joinedload(User.branch),
    ).filter(Appointment.id == appt_id).first()


@router.get("", response_model=List[AppointmentOut])
def list_appointments(
    branch_id: Optional[str] = Query(None),
    doctor_id: Optional[int] = Query(None),
    appt_date: Optional[date] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    q = db.query(Appointment).options(
        joinedload(Appointment.patient),
        joinedload(Appointment.doctor).joinedload(User.branch),
        joinedload(Appointment.branch),
        joinedload(Appointment.booked_from_branch),
        joinedload(Appointment.booked_by),
    )
    # doctors only see their own appointments
    if current_user.role == "doctor":
        q = q.filter(Appointment.doctor_id == current_user.id)
    elif branch_id and branch_id != "all":
        q = q.filter(Appointment.branch_id == branch_id)

    if doctor_id:
        q = q.filter(Appointment.doctor_id == doctor_id)
    if appt_date:
        q = q.filter(Appointment.appointment_date == appt_date)
    if status:
        q = q.filter(Appointment.status == status)

    return q.order_by(Appointment.appointment_date, Appointment.appointment_time).all()


@router.post("", response_model=AppointmentOut)
def create_appointment(
    data: AppointmentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # Create patient if new
    patient_id = data.patient_id
    if not patient_id:
        if not data.patient_name or not data.patient_phone:
            raise HTTPException(400, "Укажите имя и телефон нового пациента")
        patient = Patient(
            full_name=data.patient_name,
            phone=data.patient_phone,
            gender=data.patient_gender,
            birth_date=data.patient_birth_date,
            allergies=data.patient_allergies or "—",
            registered_by_branch_id=data.branch_id,
        )
        db.add(patient)
        db.flush()
        patient_id = patient.id

    appt = Appointment(
        patient_id=patient_id,
        doctor_id=data.doctor_id,
        branch_id=data.branch_id,
        appointment_date=data.appointment_date,
        appointment_time=data.appointment_time,
        reason=data.reason,
        is_cross_branch=data.is_cross_branch or False,
        booked_from_branch_id=data.booked_from_branch_id,
        booked_by_user_id=current_user.id,
    )
    db.add(appt)
    db.commit()
    db.refresh(appt)
    return _load_appt(appt.id, db)


@router.patch("/{appt_id}", response_model=AppointmentOut)
def update_appointment(
    appt_id: int,
    data: AppointmentUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    appt = db.query(Appointment).filter(Appointment.id == appt_id).first()
    if not appt:
        raise HTTPException(404, "Запись не найдена")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(appt, field, value)
    db.commit()
    return _load_appt(appt_id, db)


@router.delete("/{appt_id}")
def cancel_appointment(
    appt_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    appt = db.query(Appointment).filter(Appointment.id == appt_id).first()
    if not appt:
        raise HTTPException(404, "Запись не найдена")
    appt.status = "cancelled"
    db.commit()
    return {"ok": True}
