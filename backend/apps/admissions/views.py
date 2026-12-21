from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.academics.models import Batch, Enrollment
from apps.admissions.models import Lead, LeadFollowUp
from apps.admissions.serializers import (
    LeadFollowUpSerializer,
    LeadSerializer,
    PublicEnquirySerializer,
)
from apps.core.mixins import InstituteIsolationMixin
from apps.core.models import Institute
from apps.core.permissions import require_roles

User = get_user_model()


class PublicEnquiryView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = PublicEnquirySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        institute = Institute.objects.filter(is_active=True).first()
        if not institute:
            return Response(
                {"detail": "No active institute configured."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        counsellor = User.objects.filter(
            institute=institute, role=User.Role.COUNSELLOR, is_active=True
        ).first()

        lead = serializer.save(
            institute=institute,
            source=Lead.Source.WEBSITE,
            status=Lead.Status.NEW,
            assigned_counsellor=counsellor,
        )
        return Response(
            {
                "id": lead.id,
                "message": "Thank you! Your enquiry has been received. Our counsellor will contact you shortly.",
            },
            status=status.HTTP_201_CREATED,
        )


class LeadViewSet(InstituteIsolationMixin, viewsets.ModelViewSet):
    queryset = Lead.objects.select_related("course_interest", "assigned_counsellor").prefetch_related("follow_ups").all()
    serializer_class = LeadSerializer
    permission_classes = [require_roles("ADMIN", "COUNSELLOR")]
    filterset_fields = ["status", "source", "assigned_counsellor"]
    search_fields = ["name", "email", "phone", "notes"]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role == User.Role.COUNSELLOR:
            return qs.filter(assigned_counsellor=user) | qs.filter(assigned_counsellor__isnull=True, institute=user.institute)
        return qs

    @action(detail=True, methods=["post"], url_path="follow-ups")
    def add_follow_up(self, request, pk=None):
        lead = self.get_object()
        serializer = LeadFollowUpSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        follow_up = serializer.save(lead=lead, counsellor=request.user)
        if lead.status == Lead.Status.NEW:
            lead.status = Lead.Status.FOLLOW_UP
            lead.save(update_fields=["status", "updated_at"])
        return Response(LeadFollowUpSerializer(follow_up).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="convert")
    def convert_to_student(self, request, pk=None):
        lead = self.get_object()
        if lead.status == Lead.Status.CONVERTED and lead.converted_student_id:
            return Response(
                {"detail": "Lead is already converted."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        batch_id = request.data.get("batch_id")
        password = request.data.get("password") or "Student@123"
        base_username = lead.email.split("@")[0].lower().replace(" ", "_")
        username = base_username
        counter = 1
        while User.objects.filter(username=username).exists():
            username = f"{base_username}_{counter}"
            counter += 1

        name_parts = lead.name.strip().split(" ", 1)
        first_name = name_parts[0]
        last_name = name_parts[1] if len(name_parts) > 1 else ""

        with transaction.atomic():
            student = User.objects.create_user(
                username=username,
                email=lead.email,
                password=password,
                first_name=first_name,
                last_name=last_name,
                phone=lead.phone,
                role=User.Role.STUDENT,
                institute=lead.institute,
            )
            if batch_id:
                batch = Batch.objects.filter(id=batch_id, institute=lead.institute).first()
                if batch:
                    Enrollment.objects.get_or_create(
                        institute=lead.institute,
                        student=student,
                        batch=batch,
                        defaults={"status": Enrollment.Status.ACTIVE},
                    )
            lead.status = Lead.Status.CONVERTED
            lead.converted_student = student
            lead.save(update_fields=["status", "converted_student", "updated_at"])

        return Response(
            {
                "lead_id": lead.id,
                "student_id": student.id,
                "username": student.username,
                "message": "Lead converted to student account successfully.",
            },
            status=status.HTTP_201_CREATED,
        )
