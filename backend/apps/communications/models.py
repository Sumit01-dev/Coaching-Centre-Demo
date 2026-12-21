from django.conf import settings
from django.db import models

from apps.academics.models import Batch
from apps.core.models import InstituteScopedModel


class Announcement(InstituteScopedModel):
    class TargetRole(models.TextChoices):
        ALL = "ALL", "Everyone"
        TEACHER = "TEACHER", "Teachers"
        STUDENT = "STUDENT", "Students"
        PARENT = "PARENT", "Parents"
        COUNSELLOR = "COUNSELLOR", "Counsellors"

    title = models.CharField(max_length=200)
    content = models.TextField()
    target_role = models.CharField(
        max_length=20,
        choices=TargetRole.choices,
        default=TargetRole.ALL,
    )
    batch = models.ForeignKey(
        Batch,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="announcements",
    )
    is_pinned = models.BooleanField(default=False)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="announcements",
    )

    class Meta:
        ordering = ["-is_pinned", "-created_at"]

    def __str__(self):
        return self.title
