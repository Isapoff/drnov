from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, distinct
from datetime import date
from app.database import get_db
from app.models.models import Appointment, Patient, Branch, User
from app.core.security import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("")
def get_dashboard(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    today = date.today()

    today_total = db.query(Appointment).filter(Appointment.appointment_date == today).count()
    total_patients = db.query(Patient).count()
    cross_today = db.query(Appointment).filter(
        Appointment.appointment_date == today,
        Appointment.is_cross_branch == True
    ).count()

    branches = db.query(Branch).all()
    branch_loads = []
    for b in branches:
        cnt = db.query(Appointment).filter(
            Appointment.appointment_date == today,
            Appointment.branch_id == b.id
        ).count()
        total = db.query(Appointment).filter(Appointment.branch_id == b.id).count()
        branch_loads.append({
            "branch_id": b.id,
            "branch_name": b.short_name,
            "color": b.color,
            "today": cnt,
            "total": total,
        })

    recent = db.query(Appointment).options(
        joinedload(Appointment.patient),
        joinedload(Appointment.doctor).joinedload(User.branch),
        joinedload(Appointment.branch),
        joinedload(Appointment.booked_from_branch),
        joinedload(Appointment.booked_by),
    ).filter(
        Appointment.appointment_date == today
    ).order_by(Appointment.appointment_time).limit(10).all()

    # activity feed
    feed = []
    for a in recent[:5]:
        msg = f"{a.patient.full_name if a.patient else '—'} → {a.branch.short_name if a.branch else ''}, {a.appointment_time}"
        if a.is_cross_branch and a.booked_from_branch:
            msg = f"🔀 {a.patient.full_name if a.patient else '—'} из {a.booked_from_branch.short_name} → {a.branch.short_name if a.branch else ''}"
        feed.append({"message": msg, "time": str(a.appointment_time), "cross": a.is_cross_branch})

    return {
        "today_total": today_total,
        "total_patients": total_patients,
        "cross_branch_today": cross_today,
        "free_slots_today": max(0, 50 - today_total),
        "branch_loads": branch_loads,
        "feed": feed,
        "recent_count": len(recent),
    }
