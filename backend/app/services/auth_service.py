import logging
import secrets
from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from ..config import settings
from ..models.otp import OTPVerification
from ..models.user import User

logger = logging.getLogger(__name__)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire, "type": "access"})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_refresh_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire, "type": "refresh"})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_token(token: str) -> dict | None:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except JWTError:
        return None


def authenticate_user(db: Session, email: str, password: str) -> User | None:
    user = db.query(User).filter(User.email == email).first()
    if not user or not user.hashed_password or not verify_password(password, user.hashed_password):
        return None
    return user


def get_user_by_email(db: Session, email: str) -> User | None:
    return db.query(User).filter(User.email == email).first()


def create_user(db: Session, email: str, password: str, full_name: str) -> User:
    user = User(
        email=email,
        hashed_password=hash_password(password),
        full_name=full_name,
        auth_provider="local",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


# ── Google OAuth ─────────────────────────────────────────────

def verify_google_token(credential: str) -> dict | None:
    """Verify a Google ID token and return user info dict, or None on failure."""
    if not settings.GOOGLE_CLIENT_ID:
        logger.error("GOOGLE_CLIENT_ID not configured")
        return None
    try:
        from google.auth.transport import requests as google_requests
        from google.oauth2 import id_token as google_id_token

        idinfo = google_id_token.verify_oauth2_token(
            credential,
            google_requests.Request(),
            settings.GOOGLE_CLIENT_ID,
        )
        return {
            "email": idinfo["email"],
            "full_name": idinfo.get("name", idinfo.get("email", "").split("@")[0]),
            "avatar_url": idinfo.get("picture"),
        }
    except ImportError:
        logger.exception("google-auth dependencies are not installed")
        return None
    except Exception:
        logger.exception("Google token verification failed")
        return None


def get_or_create_google_user(db: Session, google_info: dict) -> User:
    """Find existing user by email or create a new Google-auth user."""
    user = get_user_by_email(db, google_info["email"])
    if user:
        # Update avatar if available
        if google_info.get("avatar_url") and user.avatar_url != google_info["avatar_url"]:
            user.avatar_url = google_info["avatar_url"]
            db.commit()
            db.refresh(user)
        return user

    user = User(
        email=google_info["email"],
        full_name=google_info["full_name"],
        avatar_url=google_info.get("avatar_url"),
        auth_provider="google",
        hashed_password=None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


# ── Email OTP ────────────────────────────────────────────────

def generate_otp() -> str:
    """Generate a cryptographically secure 6-digit OTP."""
    return f"{secrets.randbelow(900000) + 100000}"


def create_otp_record(db: Session, email: str) -> str:
    """Create an OTP record and return the OTP code."""
    # Invalidate any existing unexpired OTPs for this email
    db.query(OTPVerification).filter(
        OTPVerification.email == email,
        OTPVerification.verified == False,  # noqa: E712
    ).delete()

    otp_code = generate_otp()
    record = OTPVerification(
        email=email,
        otp_code=otp_code,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=settings.OTP_EXPIRE_MINUTES),
    )
    db.add(record)
    db.commit()
    return otp_code


def verify_otp(db: Session, email: str, otp_code: str) -> bool:
    """Verify an OTP code. Returns True if valid."""
    record = (
        db.query(OTPVerification)
        .filter(
            OTPVerification.email == email,
            OTPVerification.verified == False,  # noqa: E712
        )
        .order_by(OTPVerification.created_at.desc())
        .first()
    )

    if not record:
        return False

    # Check max attempts (5)
    if record.attempts >= 5:
        return False

    record.attempts += 1

    # Check expiry
    now = datetime.now(timezone.utc)
    expires_at = record.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if now > expires_at:
        db.commit()
        return False

    # Constant-time comparison
    if not secrets.compare_digest(record.otp_code, otp_code):
        db.commit()
        return False

    record.verified = True
    db.commit()
    return True


def get_or_create_otp_user(db: Session, email: str, full_name: str = "") -> User:
    """Find existing user or create one via OTP auth."""
    user = get_user_by_email(db, email)
    if user:
        return user

    user = User(
        email=email,
        full_name=full_name or email.split("@")[0],
        auth_provider="otp",
        hashed_password=None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
