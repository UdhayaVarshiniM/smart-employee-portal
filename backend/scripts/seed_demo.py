"""Demo users and sample requests. Run from backend/: python -m scripts.seed_demo (safe to re-run)"""
from app.database import db, init_indexes, now
from app.security import hash_pw

init_indexes()
PEOPLE = [
    ("ADM002", "Admin User", "Administration", "Administrator", "admin@portal.com", "Admin@12345", "ADMIN"),
    ("HR001", "Priya Sharma", "Human Resources", "HR Manager", "hr1@portal.com", "Hr@12345", "HR"),
    ("HR002", "Karthik Raj", "Human Resources", "HR Executive", "hr2@portal.com", "Hr@12345", "HR"),
    ("EMP001", "Ravi Kumar", "Finance", "Accountant", "emp1@portal.com", "Emp@12345", "EMPLOYEE"),
    ("EMP002", "Anitha Selvam", "IT", "Developer", "emp2@portal.com", "Emp@12345", "EMPLOYEE"),
    ("EMP003", "Suresh Babu", "Operations", "Coordinator", "emp3@portal.com", "Emp@12345", "EMPLOYEE"),
    ("EMP004", "Divya Lakshmi", "Marketing", "Executive", "emp4@portal.com", "Emp@12345", "EMPLOYEE"),
    ("EMP005", "Arun Prakash", "Sales", "Associate", "emp5@portal.com", "Emp@12345", "EMPLOYEE"),
]
for eid, name, dept, title, email, pw, role in PEOPLE:
    t = now()
    db.employees.update_one({"employee_id": eid}, {"$setOnInsert": {
        "name": name, "department": dept, "job_title": title, "phone": "",
        "email": email, "status": "active", "created_at": t}}, upsert=True)
    db.users.update_one({"email": email}, {"$set": {
        "name": name, "password_hash": hash_pw(pw), "role": role, "active": True,
        "employee_id": eid}, "$setOnInsert": {"created_at": t}}, upsert=True)

if db.service_requests.count_documents({}) == 0:
    emp = db.users.find_one({"email": "emp1@portal.com"})
    hr = db.users.find_one({"email": "hr1@portal.com"})
    for cat, subj, desc, pri, status in [
        ("Leave/Attendance", "Leave request for next week", "Need 3 days leave.", "Medium", "Submitted"),
        ("IT Support", "Laptop not connecting to VPN", "VPN fails since Monday.", "High", "In Progress"),
        ("Payroll", "Salary slip not available", "October slip is missing.", "Low", "Resolved"),
    ]:
        t = now()
        hist = [{"status": "Submitted", "by": emp["name"], "note": "Request created", "at": t}]
        if status != "Submitted":
            hist.append({"status": status, "by": hr["name"], "note": "Updated by HR", "at": t})
        db.service_requests.insert_one({
            "category": cat, "subject": subj, "description": desc, "priority": pri, "status": status,
            "owner_id": str(emp["_id"]), "employee_id": emp["employee_id"],
            "assigned_to": None if status == "Submitted" else str(hr["_id"]),
            "comments": [], "history": hist, "created_at": t, "updated_at": t})
print("Demo data ready.")
