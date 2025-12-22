from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.database import get_db
from app.schemas import UserCreate, UserResponse, Token
from app.services.auth import AuthService
from app.dependencies import get_current_user
from app.models import User

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
limiter = Limiter(key_func=get_remote_address)


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user",
    description="""
Create a new user account.

**Password Requirements:**
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one digit

**Rate Limit:** 5 requests per minute per IP.
    """,
    responses={
        201: {"description": "User successfully created"},
        400: {"description": "Email already registered or invalid password"},
        429: {"description": "Rate limit exceeded"},
    }
)
@limiter.limit("5/minute")
def register(request: Request, user_data: UserCreate, db: Session = Depends(get_db)):
    existing_user = AuthService.get_user_by_email(db, user_data.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    user = AuthService.create_user(db, user_data.email, user_data.password)
    return user


@router.post(
    "/login",
    response_model=Token,
    summary="Login and get access token",
    description="""
Authenticate with email and password to receive a JWT access token.

The token should be included in subsequent requests as:
`Authorization: Bearer <token>`

**Token Expiry:** 24 hours

**Rate Limit:** 10 requests per minute per IP.
    """,
    responses={
        200: {"description": "Successfully authenticated"},
        401: {"description": "Incorrect email or password"},
        429: {"description": "Rate limit exceeded"},
    }
)
@limiter.limit("10/minute")
def login(request: Request, form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = AuthService.authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = AuthService.create_access_token(user.id)
    return Token(access_token=access_token)


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get current user",
    description="Get the currently authenticated user's information.",
    responses={
        200: {"description": "Current user information"},
        401: {"description": "Not authenticated or invalid token"},
    }
)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user
