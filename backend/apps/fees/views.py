from decimal import Decimal
from django.db import transaction
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.models import ParentStudentLink, User
from apps.core.mixins import InstituteIsolationMixin
from apps.core.permissions import require_roles
from apps.fees.models import FeeInvoice, FeePayment
from apps.fees.serializers import FeeInvoiceSerializer, FeePaymentSerializer


class FeeInvoiceViewSet(InstituteIsolationMixin, viewsets.ModelViewSet):
    queryset = FeeInvoice.objects.select_related("student", "batch").prefetch_related("payments").all()
    serializer_class = FeeInvoiceSerializer
    filterset_fields = ["student", "batch", "status"]
    search_fields = ["title", "student__username", "student__first_name", "student__last_name"]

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
        if self.action in ("create", "update", "partial_update", "destroy", "record_payment"):
            return [require_roles("ADMIN", "COUNSELLOR")()]
        return [permissions.IsAuthenticated()]

    @action(detail=True, methods=["post"], url_path="record-payment")
    def record_payment(self, request, pk=None):
        invoice = self.get_object()
        serializer = FeePaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        pay_amount = Decimal(str(serializer.validated_data["amount"]))
        if pay_amount <= 0:
            return Response({"detail": "Payment amount must be positive."}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            payment = serializer.save(invoice=invoice, recorded_by=request.user)
            total_paid = sum(p.amount for p in FeePayment.objects.filter(invoice=invoice))
            if total_paid >= invoice.amount:
                invoice.status = FeeInvoice.Status.PAID
            elif total_paid > 0:
                invoice.status = FeeInvoice.Status.PARTIAL
            invoice.save(update_fields=["status", "updated_at"])

        return Response(FeePaymentSerializer(payment).data, status=status.HTTP_201_CREATED)


class FeePaymentViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = FeePayment.objects.select_related("invoice", "invoice__student", "recorded_by").all()
    serializer_class = FeePaymentSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ["payment_method", "invoice"]

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset().filter(invoice__institute=user.institute)
        if user.role == User.Role.STUDENT:
            return qs.filter(invoice__student=user)
        if user.role == User.Role.PARENT:
            student_ids = ParentStudentLink.objects.filter(parent=user).values_list("student_id", flat=True)
            return qs.filter(invoice__student_id__in=student_ids)
        return qs
