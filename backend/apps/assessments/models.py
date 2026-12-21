import json
from django.conf import settings
from django.db import models

from apps.academics.models import Batch, Course
from apps.core.models import InstituteScopedModel, TimeStampedModel


class Test(InstituteScopedModel):
    batch = models.ForeignKey(Batch, on_delete=models.CASCADE, related_name="tests")
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    duration_minutes = models.PositiveIntegerField(default=30)
    total_marks = models.PositiveIntegerField(default=0)
    is_published = models.BooleanField(default=False)
    results_published = models.BooleanField(default=False)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="created_tests",
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} ({self.batch.name})"


class Question(TimeStampedModel):
    class Option(models.TextChoices):
        A = "A", "Option A"
        B = "B", "Option B"
        C = "C", "Option C"
        D = "D", "Option D"

    test = models.ForeignKey(Test, on_delete=models.CASCADE, related_name="questions")
    text = models.TextField()
    option_a = models.CharField(max_length=300)
    option_b = models.CharField(max_length=300)
    option_c = models.CharField(max_length=300)
    option_d = models.CharField(max_length=300)
    correct_option = models.CharField(max_length=1, choices=Option.choices)
    marks = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return f"Q{self.id}: {self.text[:40]}"


class TestSubmission(TimeStampedModel):
    test = models.ForeignKey(Test, on_delete=models.CASCADE, related_name="submissions")
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="test_submissions",
    )
    answers_json = models.TextField(default="{}")

    def get_answers(self):
        try:
            return json.loads(self.answers_json or "{}")
        except (TypeError, ValueError):
            return {}

    def set_answers(self, data):
        self.answers_json = json.dumps(data or {})
    score = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    total_marks = models.PositiveIntegerField(default=0)
    is_graded = models.BooleanField(default=False)
    submitted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("test", "student")
        ordering = ["-submitted_at"]

    def __str__(self):
        return f"{self.student.username} - {self.test.title} ({self.score}/{self.total_marks})"


class StudyMaterial(InstituteScopedModel):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    course = models.ForeignKey(
        Course,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="study_materials",
    )
    batch = models.ForeignKey(
        Batch,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="study_materials",
    )
    file = models.FileField(upload_to="study_materials/", null=True, blank=True)
    external_url = models.URLField(blank=True)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="uploaded_materials",
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title
