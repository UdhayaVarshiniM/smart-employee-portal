import re
from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, EmailStr, Field
from pymongo.errors import DuplicateKeyError
from ..database import db, clean, audit, now
from ..security import current_user, require, hash_pw

router = APIRouter(prefix="/api/employees", tags=["employees"])

class EmployeeIn(BaseModel):
    employee_id: str = Field(min_length=2, max_length=20)
    name: str = Field(min_length=2, max_length=80)
    department: str = Field(min_length=2, max_length=60)
    job_title: str = Field(min_length=2, max_length=60)
    phone: str = Field("", max_length=20)
    email: EmailStr
    password: str = Field(min_length=8)
    role: Literal["EMPLOYEE", "HR", "ADMIN"] = "EMPLOYEE"

class EmployeeUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=80)
    department: Optional[str] = Field(None, min_length=2, max_length=60)
    job_title: Optional[str] = Field(None, min_length=2, max_length=60)
    phone: Optional[str] = Field(None, max_length=20)
    role: Optional[Literal["EMPLOYEE", "HR", "ADMIN"]] = None

def get_or_404(eid):
    e = db.employees.find_one({"employee_id": eid})
    if not e:
        raise HTTPException(404, "Employee not found")
    return e


@router.post("", status_code=201)
def create(body: EmployeeIn, admin=Depends(require("ADMIN"))):
    t = now()
    emp = {"employee_id": body.employee_id, "name": body.name, "department": body.department, "job_title": body.job_title,
           "phone": body.phone, "email": body.email.lower(), "status": "active", "created_at": t}
    try:
        db.employees.insert_one(emp)
        db.users.insert_one({"email": emp["email"], "name": body.name, "password_hash": hash_pw(body.password), "role": body.role,
                             "active": True, "employee_id": body.employee_id, "created_at": t})
    except DuplicateKeyError:
        db.employees.delete_one({"employee_id": body.employee_id, "created_at": t})
        raise HTTPException(409, "Employee ID or email already exists")
    audit(admin, "employee.create", body.employee_id, {"role": body.role})
    return clean(emp)


@router.get("")
def list_employees(q: Optional[str] = None, department: Optional[str] = None, status: Optional[str] = None, page: int = Query(1, ge=1), size: int = Query(10, ge=1, le=50), _=Depends(require("ADMIN"))):
    f = {}
    if q:
        rx = {"$regex": re.escape(q), "$options": "i"}
        f["$or"] = [{"name": rx}, {"employee_id": rx}, {"department": rx}]
    if department:
        f["department"] = department
    if status:
        f["status"] = status
    items = db.employees.find(f).sort("employee_id", 1).skip((page - 1) * size).limit(size)
    return {"items": clean(list(items)), "total": db.employees.count_documents(f), "page": page, "size": size}


@router.get("/{employee_id}")
def detail(employee_id: str, user=Depends(current_user)):
    if user["role"] != "ADMIN" and user.get("employee_id") != employee_id:
        raise HTTPException(403, "You can only view your own profile")
    return clean(get_or_404(employee_id))


@router.put("/{employee_id}")
def update(employee_id: str, body: EmployeeUpdate, admin=Depends(require("ADMIN"))):
    get_or_404(employee_id)
    data = body.model_dump(exclude_none=True)
    role = data.pop("role", None)
    if data:
        db.employees.update_one({"employee_id": employee_id}, {"$set": data})
    uset = {k: v for k, v in {"name": data.get("name"), "role": role}.items() if v}
    if uset:
        db.users.update_one({"employee_id": employee_id}, {"$set": uset})
    audit(admin, "employee.update", employee_id, {"fields": list(body.model_dump(exclude_none=True))})
    return clean(get_or_404(employee_id))


@router.patch("/{employee_id}/deactivate")
def deactivate(employee_id: str, admin=Depends(require("ADMIN"))):
    get_or_404(employee_id)
    if admin.get("employee_id") == employee_id:
        raise HTTPException(409, "You cannot deactivate your own account")
    db.employees.update_one({"employee_id": employee_id}, {"$set": {"status": "inactive"}})
    db.users.update_one({"employee_id": employee_id}, {"$set": {"active": False}})
    audit(admin, "employee.deactivate", employee_id)
    return clean(get_or_404(employee_id))
