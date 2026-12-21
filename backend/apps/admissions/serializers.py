from rest_framework import serializers

from apps.admissions.models import Lead, LeadFollowUp


class LeadFollowUpSerializer(serializers.ModelSerializer):
    counsellor_name = serializers.CharField(source="counsellor.get_full_name", read_only=True)

    class Meta:
        model = LeadFollowUp
        fields = ["id", "lead", "counsellor", "counsellor_name", "note", "next_follow_up_date", "created_at"]
        read_only_fields = ["id", "lead", "counsellor", "created_at"]


class LeadSerializer(serializers.ModelSerializer):
    course_name = serializers.CharField(source="course_interest.name", read_only=True)
    counsellor_name = serializers.CharField(source="assigned_counsellor.get_full_name", read_only=True)
    follow_ups = LeadFollowUpSerializer(many=True, read_only=True)

    class Meta:
        model = Lead
        fields = [
            "id",
            "name",
            "email",
            "phone",
            "course_interest",
            "course_name",
            "source",
            "status",
            "assigned_counsellor",
            "counsellor_name",
            "notes",
            "converted_student",
            "follow_ups",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "converted_student", "created_at", "updated_at"]


class PublicEnquirySerializer(serializers.ModelSerializer):
    class Meta:
        model = Lead
        fields = ["id", "name", "email", "phone", "course_interest", "notes"]
        read_only_fields = ["id"]
