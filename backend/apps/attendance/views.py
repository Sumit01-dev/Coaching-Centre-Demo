from rest_framework import permissions, viewsets

from apps.accounts.models import ParentStudentLink, User
from apps.attendance.models import AttendanceRecord, AttendanceSession
from apps.attendance.serializers import AttendanceRecordSerializer, AttendanceSessionSerializer
from apps.core.mixins import InstituteIsolationMixin
from apps.core.permissions import require_roles


class AttendanceSessionViewSet(InstituteIsolationMixin, viewsets.ModelViewSet):
    queryset = AttendanceSession.objects.select_related("batch", "marked_by").prefetch_related("records__student").all()
    serializer_class = AttendanceSessionSerializer
    filterset_fields = ["batch", "date"]

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update", "destroy"):
            return [require_roles("ADMIN", "TEACHER")()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(institute=self.request.user.institute, marked_by=self.request.user)


class AttendanceRecordViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AttendanceRecord.objects.select_related("session", "session__batch", "student").all()
    serializer_class = AttendanceRecordSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ["student", "status", "session__batch"]

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset().filter(session__institute=user.institute)
        if user.role == User.Role.STUDENT:
            return qs.filter(student=user)
        if user.role == User.Role.PARENT:
            student_ids = ParentStudentLink.objects.filter(parent=user).values_list("student_id", flat=True)
            return qs.filter(student_id__in=student_ids)
        return qs
