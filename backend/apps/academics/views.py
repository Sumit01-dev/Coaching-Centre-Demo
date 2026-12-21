from rest_framework import permissions, viewsets

from apps.academics.models import Batch, Course, Enrollment
from apps.academics.serializers import BatchSerializer, CourseSerializer, EnrollmentSerializer
from apps.accounts.models import ParentStudentLink, User
from apps.core.mixins import InstituteIsolationMixin
from apps.core.permissions import IsInstituteAdmin, require_roles


class PublicCourseViewSet(viewsets.ReadOnlyModelViewSet):
    """Publicly accessible list of active courses for the marketing website."""

    permission_classes = [permissions.AllowAny]
    serializer_class = CourseSerializer
    queryset = Course.objects.filter(is_active=True, institute__is_active=True).select_related("institute")
    pagination_class = None


class CourseViewSet(InstituteIsolationMixin, viewsets.ModelViewSet):
    queryset = Course.objects.prefetch_related("batches").all()
    serializer_class = CourseSerializer
    filterset_fields = ["is_active"]
    search_fields = ["name", "code", "description"]

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update", "destroy"):
            return [IsInstituteAdmin()]
        return [permissions.IsAuthenticated()]


class BatchViewSet(InstituteIsolationMixin, viewsets.ModelViewSet):
    queryset = Batch.objects.select_related("course").prefetch_related("teachers", "enrollments").all()
    serializer_class = BatchSerializer
    filterset_fields = ["course", "is_active"]
    search_fields = ["name", "course__name", "course__code"]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role == User.Role.TEACHER:
            return qs.filter(teachers=user)
        if user.role == User.Role.STUDENT:
            return qs.filter(enrollments__student=user, enrollments__status=Enrollment.Status.ACTIVE)
        return qs

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update", "destroy"):
            return [IsInstituteAdmin()]
        return [permissions.IsAuthenticated()]


class EnrollmentViewSet(InstituteIsolationMixin, viewsets.ModelViewSet):
    queryset = Enrollment.objects.select_related("student", "batch", "batch__course").all()
    serializer_class = EnrollmentSerializer
    filterset_fields = ["batch", "student", "status"]
    search_fields = ["student__username", "student__first_name", "student__last_name", "batch__name"]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role == User.Role.STUDENT:
            return qs.filter(student=user)
        if user.role == User.Role.PARENT:
            student_ids = ParentStudentLink.objects.filter(parent=user).values_list("student_id", flat=True)
            return qs.filter(student_id__in=student_ids)
        return qs

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update", "destroy"):
            return [require_roles("ADMIN", "COUNSELLOR")()]
        return [permissions.IsAuthenticated()]
