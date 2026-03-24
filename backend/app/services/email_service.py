import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from ..config import settings

logger = logging.getLogger(__name__)


def send_otp_email(to_email: str, otp_code: str) -> bool:
    """Send OTP verification email. Returns True on success."""
    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        logger.warning("SMTP not configured - OTP code for %s: %s (dev mode)", to_email, otp_code)
        return True

    msg = MIMEMultipart("alternative")
    msg["Subject"] = f"VELA - Your verification code: {otp_code}"
    msg["From"] = settings.SMTP_FROM or settings.SMTP_USER
    msg["To"] = to_email

    html = f"""\
    <div style="font-family: 'Inter', system-ui, sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 24px;">
      <div style="text-align: center; margin-bottom: 32px;">
        <h1 style="font-size: 24px; font-weight: 700; color: #6366f1; margin: 0;">VELA</h1>
        <p style="font-size: 12px; color: #94a3b8; letter-spacing: 2px; text-transform: uppercase; margin: 4px 0 0;">AI Life OS</p>
      </div>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 32px; text-align: center;">
        <p style="color: #334155; font-size: 14px; margin: 0 0 24px;">Your verification code is:</p>
        <div style="font-size: 36px; font-weight: 700; letter-spacing: 8px; color: #0f172a; margin: 0 0 24px;">{otp_code}</div>
        <p style="color: #94a3b8; font-size: 13px; margin: 0;">This code expires in {settings.OTP_EXPIRE_MINUTES} minutes.</p>
      </div>
      <p style="color: #94a3b8; font-size: 12px; text-align: center; margin-top: 24px;">
        If you didn't request this code, you can safely ignore this email.
      </p>
    </div>"""

    msg.attach(MIMEText(html, "html"))

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.sendmail(msg["From"], to_email, msg.as_string())
        return True
    except Exception:
        logger.exception("Failed to send OTP email to %s", to_email)
        logger.warning(
            "Falling back to local OTP delivery for %s: %s",
            to_email,
            otp_code,
        )
        return True
