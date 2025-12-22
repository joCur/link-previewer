from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import APIKeyCreate, APIKeyResponse, APIKeyCreated
from app.services.auth import AuthService
from app.dependencies import get_current_user
from app.models import User, APIKey

router = APIRouter(prefix="/api/keys", tags=["API Keys"])


@router.get(
    "",
    response_model=list[APIKeyResponse],
    summary="List API keys",
    description="""
Get all active API keys for the authenticated user.

The response includes the key prefix (first 10 characters) for identification,
but not the full key for security reasons.
    """,
    responses={
        200: {"description": "List of API keys"},
        401: {"description": "Not authenticated"},
    }
)
def list_api_keys(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(APIKey).filter(
        APIKey.user_id == current_user.id,
        APIKey.is_active == True
    ).all()


@router.post(
    "",
    response_model=APIKeyCreated,
    status_code=status.HTTP_201_CREATED,
    summary="Create API key",
    description="""
Create a new API key for accessing the metadata extraction endpoint.

**Important:** The full API key is only returned once upon creation.
Store it securely as it cannot be retrieved again.

The key format is: `lp_<random_string>`
    """,
    responses={
        201: {"description": "API key successfully created"},
        401: {"description": "Not authenticated"},
    }
)
def create_api_key(
    key_data: APIKeyCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    full_key, key_hash, key_prefix = AuthService.generate_api_key()
    api_key = APIKey(
        name=key_data.name,
        key_hash=key_hash,
        key_prefix=key_prefix,
        user_id=current_user.id
    )
    db.add(api_key)
    db.commit()
    db.refresh(api_key)

    return APIKeyCreated(
        id=api_key.id,
        name=api_key.name,
        key=full_key,
        key_prefix=api_key.key_prefix,
        created_at=api_key.created_at
    )


@router.delete(
    "/{key_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Revoke API key",
    description="""
Revoke an API key. The key will be immediately invalidated and can no longer
be used for authentication.

This action cannot be undone.
    """,
    responses={
        204: {"description": "API key successfully revoked"},
        401: {"description": "Not authenticated"},
        404: {"description": "API key not found"},
    }
)
def delete_api_key(
    key_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    api_key = db.query(APIKey).filter(
        APIKey.id == key_id,
        APIKey.user_id == current_user.id
    ).first()

    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="API key not found"
        )

    api_key.is_active = False
    db.commit()
