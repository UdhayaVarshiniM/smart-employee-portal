"""Create or reset an admin. Run from backend/: python -m scripts.reset_admin"""
import getpass
from app.database import db, init_indexes, now
from app.security import hash_pw

init_indexes()
email = input("Admin email: ").strip().lower()
name = input("Admin name: ").strip()
pw = getpass.getpass("New password (min 8 chars): ")
assert len(pw) >= 8, "Password too short"
db.employees.update_one({"employee_id": "ADM001"}, {"$setOnInsert": {
    "name": name, "department": "Administration", "job_title": "Administrator",
    "phone": "", "email": email, "status": "active", "created_at": now()}}, upsert=True)
db.users.update_one({"email": email}, {"$set": {
    "name": name, "password_hash": hash_pw(pw), "role": "ADMIN", "active": True,
    "employee_id": "ADM001"}, "$setOnInsert": {"created_at": now()}}, upsert=True)
print("Done. You can sign in as", email)
