# Smart Employee Service Portal

FastAPI + MongoDB backend, React (Vite) frontend. Roles: EMPLOYEE, HR, ADMIN.
Prerequisites: Python 3.12, Node.js 18+, MongoDB Community Server on localhost:27017.

## Run (Windows PowerShell)
Backend, in `backend/`:
```
python -m venv venv
venv\Scripts\python -m pip install -r requirements.txt
copy .env.example .env          # then set JWT_SECRET to a long random value
venv\Scripts\python -m scripts.seed_demo
venv\Scripts\python -m uvicorn app.main:app --reload
```
Frontend, in `frontend/` (new terminal):
```
npm install
copy .env.example .env
npm run dev
```
Open http://localhost:5173. API docs: http://localhost:8000/docs

## Demo logins (created by seed_demo)
| Role | Email | Password |
|---|---|---|
| Admin | admin@portal.com | Admin@12345 |
| HR | hr1@portal.com, hr2@portal.com | Hr@12345 |
| Employee | emp1@portal.com ... emp5@portal.com | Emp@12345 |

Demo passwords are for local testing only. Change them for any real use.
To create or reset your own admin: `venv\Scripts\python -m scripts.reset_admin`

## Status
Working MVP. Not implemented: profile page, change password, employee edit form, pytest suite, Docker, Azure guide.
