"""Create the first administrator. Run from backend/: python -m scripts.create_admin"""
import getpass
from app.database import db, init_indexes, now
from app.security import hash_pw

init_indexes()
email = input("Admin email: ").strip().lower()
name = input("Admin name: ").strip()
pw = getpass.getpass("Password (min 8 chars): ")
assert len(pw) >= 8, "Password too short"
db.employees.insert_one({"employee_id": "ADM001", "name": name, "department": "Administration", "job_title": "Administrator",
                         "phone": "", "email": email, "status": "active", "created_at": now()})
db.users.insert_one({"email": email, "name": name, "password_hash": hash_pw(pw), "role": "ADMIN", "active": True,
                     "employee_id": "ADM001", "created_at": now()})
print("Administrator created.")
