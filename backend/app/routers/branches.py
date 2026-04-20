from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.models import Branch, User
from app.schemas.schemas import BranchOut, UserOut, UserCreate
from app.core.security import get_current_user, hash_password

branches_router = APIRouter(prefix="/api/branches", tags=["branches"])
users_router = APIRouter(prefix="/api/users", tags=["users"])


@branches_router.get("", response_model=List[BranchOut])
def list_branches(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    return db.query(Branch).all()


@users_router.get("", response_model=List[UserOut])
def list_users(
    branch_id: str = None,
    role: str = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    q = db.query(User).filter(User.is_active == True)
    if branch_id:
        q = q.filter(User.branch_id == branch_id)
    if role:
        q = q.filter(User.role == role)
    return q.all()


@users_router.post("", response_model=UserOut)
def create_user(data: UserCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    user = User(
        full_name=data.full_name,
        email=data.email,
        hashed_password=hash_password(data.password),
        role=data.role,
        branch_id=data.branch_id,
        specialization=data.specialization,
        experience_years=data.experience_years,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
