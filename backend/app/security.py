from datetime import timedelta
import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer
from pwdlib import PasswordHash
from .config import settings
from .database import db, oid, now

ph = PasswordHash.recommended()  # Argon2
bearer = HTTPBearer(auto_error=False)


def hash_pw(p): 
    return ph.hash(p)
def verify_pw(p, h): 
    return ph.verify(p, h)


def make_token(user):
    exp = now() + timedelta(minutes=settings.jwt_expire_minutes)
    return jwt.encode({"sub": str(user["_id"]), "role": user["role"], "exp": exp}, settings.jwt_secret, algorithm="HS256")


def current_user(creds=Depends(bearer)):
    if not creds:
        raise HTTPException(401, "Not authenticated")
    try:
        data = jwt.decode(creds.credentials, settings.jwt_secret, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired token")
    user = db.users.find_one({"_id": oid(data["sub"]), "active": True})
    if not user:
        raise HTTPException(401, "Account not found or deactivated")
    return user


def require(*roles):
    def dep(user=Depends(current_user)):
        if user["role"] not in roles:
            raise HTTPException(403, "You do not have permission for this action")
        return user
    return dep
