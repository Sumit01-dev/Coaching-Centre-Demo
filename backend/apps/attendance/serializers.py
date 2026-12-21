from rest_framework import serializers

from apps.attendance.models import AttendanceRecord, AttendanceSession


class AttendanceRecordSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="student.get_full_name", read_only=True)
    student_username = serializers.CharField(source="student.username", read_only=True)
    batch_name = serializers.CharField(source="session.batch.name", read_only=True)
    date = serializers.DateField(source="session.date", read_only=True)

    class Meta:
        model = AttendanceRecord
        fields = [
            "id",
            "session",
            "student",
            "student_name",
            "student_username",
            "batch_name",
            "date",
            "status",
            "remarks",
        ]
        read_only_fields = ["id", "session"]


class AttendanceSessionSerializer(serializers.ModelSerializer):
    batch_name = serializers.CharField(source="batch.name", read_only=True)
    marked_by_name = serializers.CharField(source="marked_by.get_full_name", read_only=True)
    records = AttendanceRecordSerializer(many=True, required=False)

    class Meta:
        model = AttendanceSession
        fields = [
            "id",
            "batch",
            "batch_name",
            "date",
            "topic",
            "marked_by",
            "marked_by_name",
            "records",
            "created_at",
        ]
        read_only_fields = ["id", "marked_by", "created_at"]

    def create(self, validated_data):
        records_data = validated_data.pop("records", [])
        session, _ = AttendanceSession.objects.update_or_create(
            institute=validated_data["institute"],
            batch=validated_data["batch"],
            date=validated_data["date"],
            defaults={
                "topic": validated_data.get("topic", ""),
                "marked_by": validated_data.get("marked_by"),
            },
        )
        for rec in records_data:
            AttendanceRecord.objects.update_or_create(
                session=session,
                student=rec["student"],
                defaults={
                    "status": rec.get("status", AttendanceRecord.Status.PRESENT),
                    "remarks": rec.get("remarks", ""),
                },
            )
        return session
