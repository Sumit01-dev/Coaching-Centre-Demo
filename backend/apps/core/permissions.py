from rest_framework.permissions import BasePermission


class HasRolePermission(BasePermission):
    allowed_roles = ()

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if not self.allowed_roles:
            return True
        return request.user.role in self.allowed_roles


def require_roles(*roles):
    class _RolePerm(HasRolePermission):
        allowed_roles = roles

    return _RolePerm


class IsInstituteAdmin(HasRolePermission):
    allowed_roles = ("ADMIN",)


class IsTeacher(HasRolePermission):
    allowed_roles = ("TEACHER",)


class IsStudent(HasRolePermission):
    allowed_roles = ("STUDENT",)


class IsParent(HasRolePermission):
    allowed_roles = ("PARENT",)


class IsCounsellor(HasRolePermission):
    allowed_roles = ("COUNSELLOR",)
