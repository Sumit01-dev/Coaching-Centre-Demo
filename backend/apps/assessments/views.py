from decimal import Decimal
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.academics.models import Enrollment
from apps.accounts.models import ParentStudentLink, User
from apps.assessments.models import Question, StudyMaterial, Test, TestSubmission
from apps.assessments.serializers import (
    QuestionSerializer,
    StudentQuestionSerializer,
    StudyMaterialSerializer,
    TestSerializer,
    TestSubmissionSerializer,
)
from apps.core.mixins import InstituteIsolationMixin
from apps.core.permissions import require_roles


class TestViewSet(InstituteIsolationMixin, viewsets.ModelViewSet):
    queryset = Test.objects.select_related("batch", "created_by").prefetch_related("questions").all()
    serializer_class = TestSerializer
    filterset_fields = ["batch", "is_published", "results_published"]
    search_fields = ["title", "description"]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role == User.Role.STUDENT:
            batch_ids = Enrollment.objects.filter(
                student=user, status=Enrollment.Status.ACTIVE
            ).values_list("batch_id", flat=True)
            return qs.filter(batch_id__in=batch_ids, is_published=True)
        return qs

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update", "destroy", "add_question", "publish_results"):
            return [require_roles("ADMIN", "TEACHER")()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(institute=self.request.user.institute, created_by=self.request.user)

    @action(detail=True, methods=["get"], url_path="take")
    def take_test(self, request, pk=None):
        test = self.get_object()
        questions = StudentQuestionSerializer(test.questions.all(), many=True).data
        return Response(
            {
                "id": test.id,
                "title": test.title,
                "description": test.description,
                "duration_minutes": test.duration_minutes,
                "total_marks": test.total_marks,
                "questions": questions,
            }
        )

    @action(detail=True, methods=["post"], url_path="questions")
    def add_question(self, request, pk=None):
        test = self.get_object()
        serializer = QuestionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        question = serializer.save(test=test)
        test.total_marks = sum(q.marks for q in test.questions.all())
        test.save(update_fields=["total_marks"])
        return Response(QuestionSerializer(question).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="submit")
    def submit_test(self, request, pk=None):
        test = self.get_object()
        if TestSubmission.objects.filter(test=test, student=request.user).exists():
            return Response(
                {"detail": "You have already submitted this test."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        answers = request.data.get("answers") or {}
        score = Decimal("0")
        total_marks = 0
        for q in test.questions.all():
            total_marks += q.marks
            selected = (answers.get(str(q.id)) or answers.get(q.id) or "").upper()
            if selected == q.correct_option:
                score += Decimal(str(q.marks))

        submission = TestSubmission(
            test=test,
            student=request.user,
            score=score,
            total_marks=total_marks or test.total_marks,
            is_graded=True,
        )
        submission.set_answers(answers)
        submission.save()

        return Response(TestSubmissionSerializer(submission).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="publish-results")
    def publish_results(self, request, pk=None):
        test = self.get_object()
        test.results_published = True
        test.save(update_fields=["results_published", "updated_at"])
        return Response({"id": test.id, "results_published": True})


class TestSubmissionViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = TestSubmission.objects.select_related("test", "test__batch", "student").all()
    serializer_class = TestSubmissionSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ["test", "student"]

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset().filter(test__institute=user.institute)
        if user.role == User.Role.STUDENT:
            return qs.filter(student=user)
        if user.role == User.Role.PARENT:
            student_ids = ParentStudentLink.objects.filter(parent=user).values_list("student_id", flat=True)
            return qs.filter(student_id__in=student_ids, test__results_published=True)
        return qs


class StudyMaterialViewSet(InstituteIsolationMixin, viewsets.ModelViewSet):
    queryset = StudyMaterial.objects.select_related("course", "batch", "uploaded_by").all()
    serializer_class = StudyMaterialSerializer
    filterset_fields = ["course", "batch"]
    search_fields = ["title", "description"]

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update", "destroy"):
            return [require_roles("ADMIN", "TEACHER")()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(institute=self.request.user.institute, uploaded_by=self.request.user)
