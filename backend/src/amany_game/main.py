"""FastAPI app: game API behind a PIN session, plus the built frontend."""

import random
import sqlite3
from collections.abc import Iterator
from typing import Annotated, Any

from fastapi import Cookie, Depends, FastAPI, HTTPException, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from amany_game import progress
from amany_game.auth import (
    SESSION_COOKIE,
    SESSION_MAX_AGE_SECONDS,
    LoginGuard,
    is_valid_session,
    pin_matches,
    session_token,
)
from amany_game.config import Settings, load_settings
from amany_game.db import connect


class LoginBody(BaseModel):
    pin: str


class CompleteBody(BaseModel):
    run_id: str
    seconds_left: float


class GoldenBody(BaseModel):
    request_id: str


def create_app(settings: Settings, rng: random.Random | None = None) -> FastAPI:
    rng = rng or random.Random()
    guard = LoginGuard()
    app = FastAPI(title="Amany's Schatkist", docs_url=None, redoc_url=None, openapi_url=None)

    def get_conn() -> Iterator[sqlite3.Connection]:
        conn = connect(settings.db_path)
        try:
            yield conn
        finally:
            conn.close()

    def require_session(amany_session: Annotated[str | None, Cookie()] = None) -> None:
        if not is_valid_session(settings.secret, settings.pin, amany_session):
            raise HTTPException(status_code=401, detail="Niet ingelogd")

    Conn = Annotated[sqlite3.Connection, Depends(get_conn)]
    authed = [Depends(require_session)]

    @app.post("/api/login", status_code=204)
    def login(body: LoginBody, response: Response) -> None:
        if guard.is_locked():
            raise HTTPException(status_code=429, detail="Te veel pogingen")
        if not pin_matches(settings.pin, body.pin):
            guard.record_failure()
            raise HTTPException(status_code=401, detail="Verkeerde code")
        response.set_cookie(
            SESSION_COOKIE,
            session_token(settings.secret, settings.pin),
            max_age=SESSION_MAX_AGE_SECONDS,
            httponly=True,
            samesite="lax",
            secure=settings.cookie_secure,
        )

    @app.get("/api/state", dependencies=authed)
    def state(conn: Conn) -> dict[str, Any]:
        return progress.get_state(conn)

    @app.post("/api/levels/{level_id}/complete", dependencies=authed)
    def complete(level_id: str, body: CompleteBody, conn: Conn) -> dict[str, Any]:
        try:
            return progress.complete_level(conn, level_id, body.run_id, body.seconds_left, rng)
        except progress.LevelNotFound:
            raise HTTPException(status_code=404, detail="Onbekend level") from None
        except progress.LevelLocked:
            raise HTTPException(status_code=409, detail="Level is nog op slot") from None
        except progress.InvalidResult as error:
            raise HTTPException(status_code=422, detail=str(error)) from None

    @app.post("/api/chests/golden", dependencies=authed)
    def golden(body: GoldenBody, conn: Conn) -> dict[str, Any]:
        try:
            return progress.buy_golden_chest(conn, body.request_id, rng)
        except progress.NotEnoughCoins:
            raise HTTPException(status_code=402, detail="Niet genoeg munten") from None

    if settings.frontend_dist.is_dir():
        app.mount("/", StaticFiles(directory=settings.frontend_dist, html=True), name="frontend")

    return app


def app_from_env() -> FastAPI:
    return create_app(load_settings())
