from rest_framework import serializers

from apps.fees.models import FeeInvoice, FeePayment


class FeePaymentSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="invoice.student.get_full_name", read_only=True)
    invoice_title = serializers.CharField(source="invoice.title", read_only=True)
    recorded_by_name = serializers.CharField(source="recorded_by.get_full_name", read_only=True)

    class Meta:
        model = FeePayment
        fields = [
            "id",
            "invoice",
            "invoice_title",
            "student_name",
            "amount",
            "payment_method",
            "transaction_ref",
            "receipt_number",
            "paid_at",
            "recorded_by",
            "recorded_by_name",
        ]
        read_only_fields = ["id", "invoice", "receipt_number", "paid_at", "recorded_by"]


class FeeInvoiceSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="student.get_full_name", read_only=True)
    batch_name = serializers.CharField(source="batch.name", read_only=True)
    paid_amount = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    balance_amount = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    payments = FeePaymentSerializer(many=True, read_only=True)

    class Meta:
        model = FeeInvoice
        fields = [
            "id",
            "student",
            "student_name",
            "batch",
            "batch_name",
            "title",
            "amount",
            "paid_amount",
            "balance_amount",
            "due_date",
            "status",
            "notes",
            "payments",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]
