from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import models, schemas
from app.database import get_db
from app.security import get_current_user


router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("/user/{user_id}", response_model=List[schemas.NotificationRead])
def list_notifications(
    user_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[models.Notification]:
    if current_user.role != "admin" and user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only view your own notifications")
    return (
        db.query(models.Notification)
        .filter(models.Notification.user_id == user_id)
        .order_by(models.Notification.created_at.desc())
        .all()
    )


@router.post("/{notification_id}/read", response_model=schemas.NotificationRead)
def mark_notification_read(
    notification_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> models.Notification:
    notification = db.get(models.Notification, notification_id)
    if notification is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    if current_user.role != "admin" and notification.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only update your own notifications")
    notification.is_read = True
    db.commit()
    db.refresh(notification)
    return notification
