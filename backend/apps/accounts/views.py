from django.contrib.auth import get_user_model
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from apps.accounts.models import ParentStudentLink
from apps.accounts.serializers import (
    CustomTokenObtainPairSerializer,
    ParentStudentLinkSerializer,
    UserSerializer,
)
from apps.core.mixins import InstituteIsolationMixin
from apps.core.permissions import IsInstituteAdmin, require_roles

User = get_user_model()


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class DemoLoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        role = (request.data.get("role") or "").upper()
        if role not in User.Role.values:
            return Response(
                {"detail": "Invalid role. Choose ADMIN, TEACHER, STUDENT, PARENT, or COUNSELLOR."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = (
            User.objects.filter(role=role, is_demo_user=True, institute__is_demo=True, is_active=True)
            .select_related("institute")
            .first()
        )
        if not user:
            return Response(
                {"detail": f"Demo account for role {role} is not available."},
                status=status.HTTP_404_NOT_FOUND,
            )

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": UserSerializer(user).data,
            }
        )


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        data = UserSerializer(request.user).data
        if request.user.role == User.Role.PARENT:
            links = ParentStudentLink.objects.filter(
                parent=request.user, institute=request.user.institute
            ).select_related("student")
            data["linked_students"] = [
                {
                    "id": link.student.id,
                    "full_name": link.student.get_full_name() or link.student.username,
                    "username": link.student.username,
                    "email": link.student.email,
                    "relationship": link.relationship,
                }
                for link in links
            ]
        return Response(data)


class UserViewSet(InstituteIsolationMixin, viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    filterset_fields = ["role", "is_active"]
    search_fields = ["username", "first_name", "last_name", "email", "phone"]

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update", "destroy"):
            return [IsInstituteAdmin()]
        return [require_roles("ADMIN", "TEACHER", "COUNSELLOR")()]


class ParentStudentLinkViewSet(InstituteIsolationMixin, viewsets.ModelViewSet):
    queryset = ParentStudentLink.objects.select_related("parent", "student").all()
    serializer_class = ParentStudentLinkSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        if self.request.user.role == User.Role.PARENT:
            return qs.filter(parent=self.request.user)
        return qs

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update", "destroy"):
            return [IsInstituteAdmin()]
        return [require_roles("ADMIN", "PARENT")()]
