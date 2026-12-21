from django.contrib.auth.models import AbstractUser
from django.db import models

from apps.core.models import Institute, TimeStampedModel


class User(AbstractUser):
    class Role(models.TextChoices):
        ADMIN = "ADMIN", "Admin"
        TEACHER = "TEACHER", "Teacher"
        STUDENT = "STUDENT", "Student"
        PARENT = "PARENT", "Parent"
        COUNSELLOR = "COUNSELLOR", "Counsellor"

    role = models.CharField(max_length=20, choices=Role.choices, default=Role.STUDENT)
    institute = models.ForeignKey(
        Institute,
        on_delete=models.CASCADE,
        related_name="users",
        null=True,
        blank=True,
    )
    phone = models.CharField(max_length=30, blank=True)
    bio = models.TextField(blank=True)
    is_demo_user = models.BooleanField(default=False)

    class Meta:
        ordering = ["first_name", "last_name", "username"]

    def __str__(self):
        full = self.get_full_name().strip()
        return f"{full or self.username} ({self.role})"


class ParentStudentLink(TimeStampedModel):
    institute = models.ForeignKey(
        Institute,
        on_delete=models.CASCADE,
        related_name="parent_student_links",
    )
    parent = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="linked_students",
        limit_choices_to={"role": User.Role.PARENT},
    )
    student = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="linked_parents",
        limit_choices_to={"role": User.Role.STUDENT},
    )
    relationship = models.CharField(max_length=50, default="Guardian")

    class Meta:
        unique_together = ("parent", "student")

    def __str__(self):
        return f"{self.parent.username} -> {self.student.username}"
