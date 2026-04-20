from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from typing import List
from app.database import get_db
from app.models.models import MedicalRecord, Analysis, RecordTag
from app.schemas.schemas import MedicalRecordCreate, MedicalRecordOut, MedicalRecordUpdate
from app.core.security import get_current_user, require_doctor

router = APIRouter(prefix="/api/records", tags=["medical_records"])


def _serialize(r: MedicalRecord) -> MedicalRecordOut:
    d = MedicalRecordOut.model_validate(r)
    d.tags = [t.tag for t in r.tags]
    return d


@router.post("", response_model=MedicalRecordOut)
def create_record(
    data: MedicalRecordCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_doctor)   # ← ONLY DOCTORS
):
    analyses = data.analyses or []
    tags = data.tags or []
    record_data = data.model_dump(exclude={"analyses", "tags"})
    record = MedicalRecord(**record_data, doctor_id=current_user.id)
    db.add(record)
    db.flush()

    for a in analyses:
        db.add(Analysis(record_id=record.id, **a.model_dump()))
    for tag in tags:
        if tag.strip():
            db.add(RecordTag(record_id=record.id, tag=tag.strip()))

    db.commit()
    db.refresh(record)
    record = _load(record.id, db)
    return _serialize(record)


@router.patch("/{record_id}", response_model=MedicalRecordOut)
def update_record(
    record_id: int,
    data: MedicalRecordUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_doctor)   # ← ONLY DOCTORS
):
    record = db.query(MedicalRecord).filter(MedicalRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Запись не найдена")
    if record.doctor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Можно редактировать только свои записи")

    scalar_fields = {"title", "diagnosis", "treatment", "notes", "blood_pressure", "pulse", "temperature", "weight"}
    for field, value in data.model_dump(exclude_unset=True, exclude={"analyses", "tags"}).items():
        if field in scalar_fields:
            setattr(record, field, value)

    if data.analyses is not None:
        db.query(Analysis).filter(Analysis.record_id == record_id).delete()
        for a in data.analyses:
            db.add(Analysis(record_id=record_id, **a.model_dump()))

    if data.tags is not None:
        db.query(RecordTag).filter(RecordTag.record_id == record_id).delete()
        for tag in data.tags:
            if tag.strip():
                db.add(RecordTag(record_id=record_id, tag=tag.strip()))

    db.commit()
    record = _load(record_id, db)
    return _serialize(record)


@router.delete("/{record_id}")
def delete_record(
    record_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_doctor)   # ← ONLY DOCTORS
):
    record = db.query(MedicalRecord).filter(MedicalRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Запись не найдена")
    if record.doctor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Можно удалять только свои записи")
    db.delete(record)
    db.commit()
    return {"ok": True}


def _load(record_id: int, db: Session) -> MedicalRecord:
    return db.query(MedicalRecord).options(
        joinedload(MedicalRecord.doctor).joinedload(MedicalRecord.doctor.property.mapper.class_.branch),
        joinedload(MedicalRecord.branch),
        joinedload(MedicalRecord.booked_from_branch),
        joinedload(MedicalRecord.analyses),
        joinedload(MedicalRecord.tags),
    ).filter(MedicalRecord.id == record_id).first()
