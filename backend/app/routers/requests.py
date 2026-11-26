import re
from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from ..database import db, oid, clean, audit, notify, now
from ..security import current_user, require

router = APIRouter(prefix="/api/requests", tags=["requests"])
Category = Literal["Leave/Attendance", "Payroll", "IT Support", "ID Card", "Work From Home", "General HR Enquiry"]
Status = Literal["Submitted", "Under Review", "In Progress", "Resolved", "Rejected"]
TRANSITIONS = {"Submitted": {"Under Review", "Rejected"}, "Under Review": {"In Progress", "Resolved", "Rejected"},
               "In Progress": {"Resolved", "Rejected"}, "Resolved": set(), "Rejected": set()}


class RequestIn(BaseModel):
    category: Category
    subject: str = Field(min_length=3, max_length=120)
    description: str = Field(min_length=5, max_length=2000)
    priority: Literal["Low", "Medium", "High"] = "Medium"


class AssignIn(BaseModel):
    assigned_to: Optional[str] = None


class StatusIn(BaseModel):
    status: Status
    note: str = Field("", max_length=1000)


class CommentIn(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


def load(rid, user):
    r = db.service_requests.find_one({"_id": oid(rid)})
    if not r or (user["role"] == "EMPLOYEE" and r["owner_id"] != str(user["_id"])):
        raise HTTPException(404, "Request not found")
    return r


@router.post("", status_code=201)
def create(body: RequestIn, user=Depends(current_user)):
    t = now()
    doc = {**body.model_dump(), "owner_id": str(user["_id"]), "employee_id": user.get("employee_id"), "status": "Submitted",
           "assigned_to": None, "comments": [], "created_at": t, "updated_at": t,
           "history": [{"status": "Submitted", "by": user["name"], "note": "Request created", "at": t}]}
    doc["_id"] = db.service_requests.insert_one(doc).inserted_id
    audit(user, "request.create", doc["_id"])
    return clean(doc)


@router.get("")
def list_requests(status: Optional[str] = None, category: Optional[str] = None, priority: Optional[str] = None,
                  assigned_to: Optional[str] = None, q: Optional[str] = None, page: int = Query(1, ge=1),
                  size: int = Query(10, ge=1, le=50), user=Depends(current_user)):
    f = {}
    if user["role"] == "EMPLOYEE":
        f["owner_id"] = str(user["_id"])
    for k, v in (("status", status), ("category", category), ("priority", priority)):
        if v:
            f[k] = v
    if assigned_to:
        f["assigned_to"] = None if assigned_to == "none" else assigned_to
    if q:
        f["subject"] = {"$regex": re.escape(q), "$options": "i"}
    cur = db.service_requests.find(f, {"comments": 0, "history": 0}).sort("created_at", -1).skip((page - 1) * size).limit(size)
    return {"items": clean(list(cur)), "total": db.service_requests.count_documents(f), "page": page, "size": size}


@router.get("/{rid}")
def detail(rid: str, user=Depends(current_user)):
    return clean(load(rid, user))


@router.patch("/{rid}")
def assign(rid: str, body: AssignIn, user=Depends(require("HR", "ADMIN"))):
    r = load(rid, user)
    if body.assigned_to and not db.users.find_one({"_id": oid(body.assigned_to), "role": "HR", "active": True}):
        raise HTTPException(422, "Assignee must be an active HR user")
    db.service_requests.update_one({"_id": r["_id"]}, {"$set": {"assigned_to": body.assigned_to, "updated_at": now()}})
    audit(user, "request.assign", r["_id"], {"assigned_to": body.assigned_to})
    if body.assigned_to:
        notify(body.assigned_to, f"Request '{r['subject']}' was assigned to you", r["_id"])
        notify(r["owner_id"], f"Your request '{r['subject']}' was assigned to HR", r["_id"])
    return clean(db.service_requests.find_one({"_id": r["_id"]}))


@router.patch("/{rid}/status")
def set_status(rid: str, body: StatusIn, user=Depends(require("HR", "ADMIN"))):
    r = load(rid, user)
    if user["role"] == "HR" and r["assigned_to"] not in (None, str(user["_id"])):
        raise HTTPException(403, "This request is assigned to another HR user")
    if body.status not in TRANSITIONS[r["status"]]:
        raise HTTPException(409, f"Cannot change status from {r['status']} to {body.status}")
    t = now()
    s = {"status": body.status, "updated_at": t}
    if r["assigned_to"] is None and user["role"] == "HR":
        s["assigned_to"] = str(user["_id"])
    db.service_requests.update_one({"_id": r["_id"]}, {"$set": s, "$push": {"history": {
        "status": body.status, "by": user["name"], "note": body.note, "at": t}}})
    audit(user, "request.status", r["_id"], {"from": r["status"], "to": body.status})
    notify(r["owner_id"], f"Your request '{r['subject']}' is now {body.status}", r["_id"])
    return clean(db.service_requests.find_one({"_id": r["_id"]}))


@router.post("/{rid}/comments", status_code=201)
def comment(rid: str, body: CommentIn, user=Depends(current_user)):
    r = load(rid, user)
    c = {"by": user["name"], "role": user["role"], "text": body.text, "at": now()}
    db.service_requests.update_one({"_id": r["_id"]}, {"$push": {"comments": c}, "$set": {"updated_at": c["at"]}})
    return clean(c)
