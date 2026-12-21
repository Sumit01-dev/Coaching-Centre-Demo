from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.assessments.views import StudyMaterialViewSet, TestSubmissionViewSet, TestViewSet

router = DefaultRouter()
router.register("tests", TestViewSet, basename="test")
router.register("submissions", TestSubmissionViewSet, basename="test-submission")
router.register("materials", StudyMaterialViewSet, basename="study-material")

urlpatterns = [
    path("", include(router.urls)),
]
