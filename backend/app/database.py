from datetime import datetime, timezone
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException
from pymongo import MongoClient
from .config import settings

client = MongoClient(settings.mongo_uri, tz_aware=True)
db = client[settings.db_name]


def now():
    return datetime.now(timezone.utc)


def init_indexes():
    db.users.create_index("email", unique=True)
    db.employees.create_index("employee_id", unique=True)
    db.service_requests.create_index([("owner_id", 1), ("created_at", -1)])
    for f in ("status", "category", "assigned_to"):
        db.service_requests.create_index(f)
    db.notifications.create_index([("recipient_id", 1), ("created_at", -1)])
    db.audit_logs.create_index([("created_at", -1)])


def oid(v):
    try:
        return ObjectId(v)
    except (InvalidId, TypeError):
        raise HTTPException(422, "Invalid ID")


def clean(d):
    """ObjectId -> str, _id -> id, never expose password hashes."""
    if isinstance(d, list):
        return [clean(x) for x in d]
    if isinstance(d, dict):
        return {("id" if k == "_id" else k): clean(v) for k, v in d.items() if k != "password_hash"}
    return str(d) if isinstance(d, ObjectId) else d


def audit(actor, action, target, meta=None):
    db.audit_logs.insert_one({"actor_id": str(actor["_id"]), "actor_name": actor["name"], "action": action,
                              "target": str(target), "meta": meta or {}, "created_at": now()})


def notify(recipient_id, message, request_id):
    db.notifications.insert_one({"recipient_id": str(recipient_id), "message": message, "request_id": str(request_id),
                                 "read": False, "created_at": now()})
