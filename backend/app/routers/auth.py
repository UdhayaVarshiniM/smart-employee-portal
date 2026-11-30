from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr
from ..database import db  
from ..security import verify_pw, make_token, current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])

class Login(BaseModel):
    email: EmailStr
    password: str

def public(u):
    return {"id": str(u["_id"]), 
            "email": u["email"], 
            "name": u["name"], 
            "role": u["role"], 
            "employee_id": u.get("employee_id")
            }

@router.post("/login")
def login(body: Login):
    u = db.users.find_one({"email": body.email.lower()})
    if not u or not u["active"] or not verify_pw(body.password, u["password_hash"]):
        raise HTTPException(401, "Invalid email or password")
    return {"access_token": make_token(u), "user": public(u)}

@router.get("/me")
def me(user=Depends(current_user)):
    return public(user)
