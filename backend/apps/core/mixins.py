class InstituteIsolationMixin:
    """Filters queryset to the authenticated user's institute and injects institute on create."""

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if not user.is_authenticated or not user.institute_id:
            return qs.none()
        return qs.filter(institute_id=user.institute_id)

    def perform_create(self, serializer):
        serializer.save(institute=self.request.user.institute)
