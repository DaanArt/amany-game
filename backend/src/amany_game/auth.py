"""PIN login, session cookie and brute-force lockout."""

import hashlib
import hmac
import threading
import time
from collections import deque

SESSION_COOKIE = "amany_session"
SESSION_MAX_AGE_SECONDS = 365 * 24 * 60 * 60

_MAX_FAILURES = 10
_WINDOW_SECONDS = 10 * 60
_LOCKOUT_SECONDS = 10 * 60


def session_token(secret: str, pin: str) -> str:
    """Stable across restarts; changing the PIN logs every device out."""
    return hmac.new(secret.encode(), f"amany-session:{pin}".encode(), hashlib.sha256).hexdigest()


def is_valid_session(secret: str, pin: str, cookie: str | None) -> bool:
    return cookie is not None and hmac.compare_digest(cookie, session_token(secret, pin))


def pin_matches(expected: str, given: str) -> bool:
    return hmac.compare_digest(expected.encode(), given.encode())


class LoginGuard:
    """Locks login for a while after too many wrong PINs."""

    def __init__(self, clock=time.monotonic) -> None:
        self._clock = clock
        self._failures: deque[float] = deque()
        self._locked_until = 0.0
        self._lock = threading.Lock()

    def is_locked(self) -> bool:
        with self._lock:
            return self._clock() < self._locked_until

    def record_failure(self) -> None:
        with self._lock:
            now = self._clock()
            self._failures.append(now)
            while self._failures and self._failures[0] < now - _WINDOW_SECONDS:
                self._failures.popleft()
            if len(self._failures) >= _MAX_FAILURES:
                self._locked_until = now + _LOCKOUT_SECONDS
                self._failures.clear()
