from django.db.models import Count, Sum
from rest_framework import permissions, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.academics.models import Batch, Course, Enrollment
from apps.accounts.models import User
from apps.admissions.models import Lead
from apps.attendance.models import AttendanceRecord
from apps.communications.models import Announcement
from apps.communications.serializers import AnnouncementSerializer
from apps.core.mixins import InstituteIsolationMixin
from apps.core.permissions import require_roles
from apps.fees.models import FeeInvoice, FeePayment


class AnnouncementViewSet(InstituteIsolationMixin, viewsets.ModelViewSet):
    queryset = Announcement.objects.select_related("batch", "created_by").all()
    serializer_class = AnnouncementSerializer
    filterset_fields = ["target_role", "is_pinned", "batch"]
    search_fields = ["title", "content"]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role in (User.Role.ADMIN, User.Role.TEACHER):
            return qs
        return qs.filter(target_role__in=[Announcement.TargetRole.ALL, user.role])

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update", "destroy"):
            return [require_roles("ADMIN", "TEACHER", "COUNSELLOR")()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(institute=self.request.user.institute, created_by=self.request.user)


class ReportsOverviewView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        institute = request.user.institute
        if not institute:
            return Response({})

        total_students = User.objects.filter(institute=institute, role=User.Role.STUDENT, is_active=True).count()
        total_teachers = User.objects.filter(institute=institute, role=User.Role.TEACHER, is_active=True).count()
        total_courses = Course.objects.filter(institute=institute, is_active=True).count()
        total_batches = Batch.objects.filter(institute=institute, is_active=True).count()
        total_enrollments = Enrollment.objects.filter(institute=institute, status=Enrollment.Status.ACTIVE).count()

        leads_by_status = list(
            Lead.objects.filter(institute=institute).values("status").annotate(count=Count("id"))
        )
        total_fees_billed = FeeInvoice.objects.filter(institute=institute).aggregate(total=Sum("amount"))["total"] or 0
        total_fees_collected = FeePayment.objects.filter(invoice__institute=institute).aggregate(total=Sum("amount"))["total"] or 0

        attendance_summary = list(
            AttendanceRecord.objects.filter(session__institute=institute)
            .values("status")
            .annotate(count=Count("id"))
        )

        return Response(
            {
                "kpis": {
                    "total_students": total_students,
                    "total_teachers": total_teachers,
                    "total_courses": total_courses,
                    "total_batches": total_batches,
                    "total_enrollments": total_enrollments,
                    "total_fees_billed": float(total_fees_billed),
                    "total_fees_collected": float(total_fees_collected),
                },
                "leads_by_status": leads_by_status,
                "attendance_summary": attendance_summary,
            }
        )
