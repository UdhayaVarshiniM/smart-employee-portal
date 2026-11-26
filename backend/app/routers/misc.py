from fastapi import APIRouter, Depends, HTTPException, Query
from ..database import db, oid, clean
from ..security import current_user, require

router = APIRouter(prefix="/api", tags=["notifications-dashboards-audit"])
SR = "service_requests"


def group(coll, match, field):
    return {r["_id"]: r["n"] for r in db[coll].aggregate([{"$match": match}, {"$group": {"_id": "$" + field, "n": {"$sum": 1}}}])}


@router.get("/notifications")
def notifications(user=Depends(current_user)):
    cur = db.notifications.find({"recipient_id": str(user["_id"])}).sort("created_at", -1).limit(50)
    return clean(list(cur))


@router.patch("/notifications/{nid}/read")
def mark_read(nid: str, user=Depends(current_user)):
    res = db.notifications.update_one({"_id": oid(nid), "recipient_id": str(user["_id"])}, {"$set": {"read": True}})
    if not res.matched_count:
        raise HTTPException(404, "Notification not found")
    return {"read": True}


@router.get("/dashboard/employee")
def dash_employee(user=Depends(current_user)):
    uid = str(user["_id"])
    s = group(SR, {"owner_id": uid}, "status")
    recent = db[SR].find({"owner_id": uid}, {"subject": 1, "status": 1}).sort("created_at", -1).limit(5)
    return {"total": sum(s.values()), "pending": s.get("Submitted", 0) + s.get("Under Review", 0),
            "in_progress": s.get("In Progress", 0), "resolved": s.get("Resolved", 0), "recent": clean(list(recent))}


@router.get("/dashboard/hr")
def dash_hr(_=Depends(require("HR", "ADMIN"))):
    s = group(SR, {}, "status")
    return {"unassigned": db[SR].count_documents({"assigned_to": None}), "awaiting_review": s.get("Submitted", 0),
            "in_progress": s.get("In Progress", 0), "resolved": s.get("Resolved", 0),
            "by_status": s, "by_category": group(SR, {}, "category")}


@router.get("/dashboard/admin")
def dash_admin(_=Depends(require("ADMIN"))):
    return {"total_employees": db.employees.count_documents({}), "active_employees": db.employees.count_documents({"status": "active"}),
            "total_requests": db[SR].count_documents({}), "by_status": group(SR, {}, "status"),
            "by_department": group("employees", {"status": "active"}, "department")}


@router.get("/audit-logs")
def audit_logs(page: int = Query(1, ge=1), size: int = Query(20, ge=1, le=100), _=Depends(require("ADMIN"))):
    cur = db.audit_logs.find().sort("created_at", -1).skip((page - 1) * size).limit(size)
    return {"items": clean(list(cur)), "total": db.audit_logs.count_documents({}), "page": page, "size": size}
