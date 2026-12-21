from django.conf import settings
from django.db import models

from apps.core.models import InstituteScopedModel


class Course(InstituteScopedModel):
    name = models.CharField(max_length=200)
    code = models.CharField(max_length=40)
    description = models.TextField(blank=True)
    duration_months = models.PositiveIntegerField(default=6)
    fee_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        unique_together = ("institute", "code")
        ordering = ["name"]

    def __str__(self):
        return f"{self.code} - {self.name}"


class Batch(InstituteScopedModel):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name="batches")
    name = models.CharField(max_length=150)
    schedule = models.CharField(max_length=200, help_text="e.g. Mon/Wed/Fri 4:00 PM - 6:00 PM")
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    capacity = models.PositiveIntegerField(default=40)
    teachers = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        related_name="teaching_batches",
        blank=True,
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["-start_date", "name"]

    def __str__(self):
        return f"{self.name} ({self.course.code})"


class Enrollment(InstituteScopedModel):
    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        COMPLETED = "COMPLETED", "Completed"
        DROPPED = "DROPPED", "Dropped"

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="enrollments",
    )
    batch = models.ForeignKey(Batch, on_delete=models.CASCADE, related_name="enrollments")
    enrolled_on = models.DateField(auto_now_add=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)

    class Meta:
        unique_together = ("student", "batch")
        ordering = ["-enrolled_on"]

    def __str__(self):
        return f"{self.student.username} -> {self.batch.name}"
