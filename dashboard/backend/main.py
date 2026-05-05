import os
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from auth import authenticate_user, create_token, get_current_user
from routers import overview, sessions, instructors, cohorts, comments

app = FastAPI(title="Feedback Intelligence Dashboard")

@app.post("/api/auth/login")
def login(form: OAuth2PasswordRequestForm = Depends()):
    user = authenticate_user(form.username, form.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect credentials")
    return {"access_token": create_token(user["username"]), "token_type": "bearer"}

app.include_router(overview.router, prefix="/api/overview", dependencies=[Depends(get_current_user)])
app.include_router(sessions.router, prefix="/api/sessions", dependencies=[Depends(get_current_user)])
app.include_router(instructors.router, prefix="/api/instructors", dependencies=[Depends(get_current_user)])
app.include_router(cohorts.router, prefix="/api/cohorts", dependencies=[Depends(get_current_user)])
app.include_router(comments.router, prefix="/api/comments", dependencies=[Depends(get_current_user)])

STATIC_DIR = os.path.join(os.path.dirname(__file__), "../frontend/dist")
if os.path.exists(STATIC_DIR):
    app.mount("/assets", StaticFiles(directory=f"{STATIC_DIR}/assets"), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        return FileResponse(f"{STATIC_DIR}/index.html")
