from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from app.database import get_db
from app.models.models import Patient, MedicalRecord
from app.schemas.schemas import PatientCreate, PatientOut, PatientUpdate, MedicalRecordOut
from app.core.security import get_current_user, require_doctor

router = APIRouter(prefix="/api/patients", tags=["patients"])


@router.get("", response_model=List[PatientOut])
def list_patients(
    search: Optional[str] = Query(None),
    branch_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    q = db.query(Patient).options(joinedload(Patient.registered_branch))
    if search:
        q = q.filter(Patient.full_name.ilike(f"%{search}%"))
    if branch_id and branch_id != "all":
        if branch_id == "multi":
            # patients who visited more than one branch via medical records
            from sqlalchemy import func, distinct
            subq = (
                db.query(MedicalRecord.patient_id)
                .group_by(MedicalRecord.patient_id)
                .having(func.count(distinct(MedicalRecord.branch_id)) > 1)
                .subquery()
            )
            q = q.filter(Patient.id.in_(subq))
        else:
            from app.models.models import Appointment
            subq = (
                db.query(Appointment.patient_id)
                .filter(Appointment.branch_id == branch_id)
                .distinct()
                .subquery()
            )
            q = q.filter(Patient.id.in_(subq))
    return q.order_by(Patient.full_name).all()


@router.post("", response_model=PatientOut)
def create_patient(
    data: PatientCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    patient = Patient(**data.model_dump())
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient


@router.get("/{patient_id}", response_model=PatientOut)
def get_patient(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    p = db.query(Patient).options(joinedload(Patient.registered_branch)).filter(Patient.id == patient_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Пациент не найден")
    return p


@router.patch("/{patient_id}", response_model=PatientOut)
def update_patient(
    patient_id: int,
    data: PatientUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_doctor)   # ONLY DOCTORS
):
    p = db.query(Patient).filter(Patient.id == patient_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Пациент не найден")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(p, field, value)
    db.commit()
    db.refresh(p)
    return p


@router.get("/{patient_id}/history", response_model=List[MedicalRecordOut])
def get_patient_history(
    patient_id: int,
    branch_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    q = (
        db.query(MedicalRecord)
        .options(
            joinedload(MedicalRecord.doctor).joinedload(MedicalRecord.doctor.property.mapper.class_.branch),
            joinedload(MedicalRecord.branch),
            joinedload(MedicalRecord.booked_from_branch),
            joinedload(MedicalRecord.analyses),
            joinedload(MedicalRecord.tags),
        )
        .filter(MedicalRecord.patient_id == patient_id)
    )
    if branch_id and branch_id != "all":
        q = q.filter(MedicalRecord.branch_id == branch_id)
    records = q.order_by(MedicalRecord.visit_date.desc()).all()
    result = []
    for r in records:
        d = MedicalRecordOut.model_validate(r)
        d.tags = [t.tag for t in r.tags]
        result.append(d)
    return result


@router.get("/{patient_id}/branch-summary")
def get_branch_summary(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    from app.models.models import Branch
    from sqlalchemy import func
    branches = db.query(Branch).all()
    result = []
    for b in branches:
        count = db.query(MedicalRecord).filter(
            MedicalRecord.patient_id == patient_id,
            MedicalRecord.branch_id == b.id
        ).count()
        last = db.query(MedicalRecord).filter(
            MedicalRecord.patient_id == patient_id,
            MedicalRecord.branch_id == b.id
        ).order_by(MedicalRecord.visit_date.desc()).first()
        cross = db.query(MedicalRecord).filter(
            MedicalRecord.patient_id == patient_id,
            MedicalRecord.branch_id == b.id,
            MedicalRecord.is_cross_branch == True
        ).count()
        result.append({
            "branch_id": b.id,
            "branch_name": b.short_name,
            "branch_color": b.color,
            "visit_count": count,
            "last_visit": str(last.visit_date) if last else None,
            "cross_branch_count": cross,
        })
    return result
