from django.contrib.auth import get_user_model
from rest_framework import serializers

from apps.academics.models import Batch, Course, Enrollment

User = get_user_model()


class CourseSerializer(serializers.ModelSerializer):
    batch_count = serializers.IntegerField(source="batches.count", read_only=True)

    class Meta:
        model = Course
        fields = [
            "id",
            "name",
            "code",
            "description",
            "duration_months",
            "fee_amount",
            "is_active",
            "batch_count",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class BatchSerializer(serializers.ModelSerializer):
    course_name = serializers.CharField(source="course.name", read_only=True)
    course_code = serializers.CharField(source="course.code", read_only=True)
    teacher_names = serializers.SerializerMethodField()
    enrolled_count = serializers.IntegerField(source="enrollments.count", read_only=True)

    class Meta:
        model = Batch
        fields = [
            "id",
            "course",
            "course_name",
            "course_code",
            "name",
            "schedule",
            "start_date",
            "end_date",
            "capacity",
            "teachers",
            "teacher_names",
            "enrolled_count",
            "is_active",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def get_teacher_names(self, obj):
        return [t.get_full_name() or t.username for t in obj.teachers.all()]


class EnrollmentSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="student.get_full_name", read_only=True)
    student_email = serializers.EmailField(source="student.email", read_only=True)
    batch_name = serializers.CharField(source="batch.name", read_only=True)
    course_name = serializers.CharField(source="batch.course.name", read_only=True)

    class Meta:
        model = Enrollment
        fields = [
            "id",
            "student",
            "student_name",
            "student_email",
            "batch",
            "batch_name",
            "course_name",
            "enrolled_on",
            "status",
        ]
        read_only_fields = ["id", "enrolled_on"]
