from django.conf import settings
from django.db import models

from apps.academics.models import Batch
from apps.core.models import InstituteScopedModel, TimeStampedModel


class AttendanceSession(InstituteScopedModel):
    batch = models.ForeignKey(Batch, on_delete=models.CASCADE, related_name="attendance_sessions")
    date = models.DateField()
    topic = models.CharField(max_length=200, blank=True)
    marked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="marked_sessions",
    )

    class Meta:
        unique_together = ("batch", "date")
        ordering = ["-date"]

    def __str__(self):
        return f"{self.batch.name} - {self.date}"


class AttendanceRecord(TimeStampedModel):
    class Status(models.TextChoices):
        PRESENT = "PRESENT", "Present"
        ABSENT = "ABSENT", "Absent"
        LATE = "LATE", "Late"

    session = models.ForeignKey(
        AttendanceSession,
        on_delete=models.CASCADE,
        related_name="records",
    )
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="attendance_records",
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PRESENT)
    remarks = models.CharField(max_length=200, blank=True)

    class Meta:
        unique_together = ("session", "student")
        ordering = ["student__first_name", "student__username"]

    def __str__(self):
        return f"{self.student.username} - {self.status}"
