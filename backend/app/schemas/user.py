from pydantic import BaseModel, EmailStr, Field


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=1, max_length=255)


class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    is_active: bool
    auth_provider: str = "local"
    avatar_url: str | None = None

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class TokenRefresh(BaseModel):
    refresh_token: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# ── Google OAuth ─────────────────────────────────────────────
class GoogleAuthRequest(BaseModel):
    credential: str  # Google ID token


# ── Email OTP ────────────────────────────────────────────────
class OTPSendRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(default="", max_length=255)


class OTPVerifyRequest(BaseModel):
    email: EmailStr
    otp_code: str = Field(min_length=6, max_length=6)
    full_name: str = Field(default="", max_length=255)
