"""
api/middleware/auth_middleware.py

Modular authentication middleware.

Current state:
  - Placeholder token-based auth (Bearer token = static secret)
  - Auth can be disabled via AUTH_ENABLED=false for local dev

Firebase Google Auth integration (future):
  - Set FIREBASE_PROJECT_ID and FIREBASE_CREDENTIALS_PATH in .env
  - Swap out `_verify_placeholder_token` with `_verify_firebase_token`
  - The middleware contract (request.state.user_id) stays the same —
    no changes needed in routers or service layer.

Design principle:
  Every auth path populates `request.state.user_id` and
  `request.state.session_id` — routers access these fields only,
  never touching auth logic directly.
"""

import logging
import time
from typing import Optional

from fastapi import Request, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response

from api.config import (
    AUTH_ENABLED,
    AUTH_SECRET_KEY,
    AUTH_ALGORITHM,
    FIREBASE_PROJECT_ID,
)

logger = logging.getLogger(__name__)

# Public endpoints that bypass auth checks
PUBLIC_PATHS = {"/health", "/docs", "/openapi.json", "/redoc"}

bearer_scheme = HTTPBearer(auto_error=False)


class AuthMiddleware(BaseHTTPMiddleware):
    """
    ASGI middleware that runs on every request.

    Flow:
      1. Skip auth for public paths
      2. If AUTH_ENABLED=false → inject anonymous user and pass through
      3. Extract Bearer token from Authorization header
      4. Verify token (placeholder or Firebase)
      5. Populate request.state.user_id / session_id
    """

    async def dispatch(self, request: Request, call_next) -> Response:
        # Always allow public paths
        if request.url.path in PUBLIC_PATHS:
            request.state.user_id = "anonymous"
            request.state.session_id = None
            return await call_next(request)

        # Auth disabled (dev mode)
        if not AUTH_ENABLED:
            request.state.user_id = "dev_user"
            request.state.session_id = request.headers.get("X-Session-Id")
            return await call_next(request)

        # Extract token
        token = self._extract_token(request)
        if not token:
            return self._unauthorized("Missing or malformed Authorization header.")

        # Verify token
        user_id = await self._verify_token(token)
        if not user_id:
            return self._unauthorized("Invalid or expired token.")

        request.state.user_id = user_id
        request.state.session_id = request.headers.get("X-Session-Id")
        logger.debug(f"Authenticated user: {user_id}")

        return await call_next(request)

    # ─── Token Extraction ─────────────────────────────────────────────────────

    @staticmethod
    def _extract_token(request: Request) -> Optional[str]:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            return auth_header[len("Bearer "):]
        return None

    # ─── Token Verification ───────────────────────────────────────────────────

    async def _verify_token(self, token: str) -> Optional[str]:
        """
        Route to the correct verifier based on config.

        To plug in Firebase:
          1. Set FIREBASE_PROJECT_ID in .env
          2. This method automatically switches to _verify_firebase_token
        """
        if FIREBASE_PROJECT_ID:
            return await self._verify_firebase_token(token)
        return self._verify_placeholder_token(token)

    @staticmethod
    def _verify_placeholder_token(token: str) -> Optional[str]:
        """
        Placeholder: accept any token that matches the secret key.
        In production, replace with JWT validation.
        """
        if token == AUTH_SECRET_KEY:
            return "placeholder_user"
        # Also support simple JWT-style tokens via PyJWT
        try:
            import jwt
            payload = jwt.decode(
                token,
                AUTH_SECRET_KEY,
                algorithms=[AUTH_ALGORITHM],
                options={"verify_exp": True},
            )
            return payload.get("sub", "unknown_user")
        except Exception:
            return None

    @staticmethod
    async def _verify_firebase_token(token: str) -> Optional[str]:
        """
        Firebase Google Auth token verification.

        FUTURE IMPLEMENTATION:
        Uncomment and install firebase-admin:
            pip install firebase-admin

        import firebase_admin
        from firebase_admin import auth as firebase_auth, credentials

        # Initialise once at startup (not here):
        # cred = credentials.Certificate(FIREBASE_CREDENTIALS_PATH)
        # firebase_admin.initialize_app(cred)

        try:
            decoded = firebase_auth.verify_id_token(token)
            return decoded.get("uid")
        except Exception as e:
            logger.warning(f"Firebase token verification failed: {e}")
            return None
        """
        # Placeholder until Firebase SDK is configured
        logger.warning(
            "Firebase token verification called but not yet configured. "
            "Set FIREBASE_CREDENTIALS_PATH in .env and implement this method."
        )
        return None

    # ─── Response Helpers ─────────────────────────────────────────────────────

    @staticmethod
    def _unauthorized(detail: str) -> Response:
        from fastapi.responses import JSONResponse
        return JSONResponse(
            status_code=status.HTTP_401_UNAUTHORIZED,
            content={"success": False, "error": "Unauthorized", "detail": detail},
            headers={"WWW-Authenticate": "Bearer"},
        )


# ─── Dependency-style auth (for individual route protection) ──────────────────

async def get_current_user(request: Request) -> str:
    """
    FastAPI dependency. Use in routers that need the authenticated user ID.

    Example:
        @router.post("/query")
        async def query(user_id: str = Depends(get_current_user)):
            ...
    """
    user_id = getattr(request.state, "user_id", None)
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated.",
        )
    return user_id


async def get_session_id(request: Request) -> Optional[str]:
    """FastAPI dependency to extract session ID from request state."""
    return getattr(request.state, "session_id", None)
