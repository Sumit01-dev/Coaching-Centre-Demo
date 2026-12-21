from django.contrib.auth import get_user_model
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from apps.accounts.models import ParentStudentLink
from apps.core.models import Institute

User = get_user_model()


class InstituteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Institute
        fields = ["id", "name", "slug", "email", "phone", "address", "is_demo"]


class UserSerializer(serializers.ModelSerializer):
    institute_name = serializers.CharField(source="institute.name", read_only=True)
    full_name = serializers.SerializerMethodField()
    password = serializers.CharField(write_only=True, required=False, min_length=6)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "role",
            "phone",
            "bio",
            "institute",
            "institute_name",
            "is_active",
            "is_demo_user",
            "password",
        ]
        read_only_fields = ["id", "institute", "is_demo_user"]

    def get_full_name(self, obj):
        return obj.get_full_name().strip() or obj.username

    def create(self, validated_data):
        password = validated_data.pop("password", "EduManage@123")
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        username_or_email = attrs.get(self.username_field, "")
        if "@" in username_or_email:
            matched = User.objects.filter(email__iexact=username_or_email).first()
            if matched:
                attrs[self.username_field] = matched.username
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data


class ParentStudentLinkSerializer(serializers.ModelSerializer):
    parent_name = serializers.CharField(source="parent.get_full_name", read_only=True)
    student_name = serializers.CharField(source="student.get_full_name", read_only=True)
    student_email = serializers.EmailField(source="student.email", read_only=True)

    class Meta:
        model = ParentStudentLink
        fields = [
            "id",
            "parent",
            "parent_name",
            "student",
            "student_name",
            "student_email",
            "relationship",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]
