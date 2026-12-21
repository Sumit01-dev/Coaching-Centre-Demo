from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.academics.views import BatchViewSet, CourseViewSet, EnrollmentViewSet, PublicCourseViewSet

router = DefaultRouter()
router.register("courses", CourseViewSet, basename="course")
router.register("batches", BatchViewSet, basename="batch")
router.register("enrollments", EnrollmentViewSet, basename="enrollment")
router.register("public/courses", PublicCourseViewSet, basename="public-course")

urlpatterns = [
    path("", include(router.urls)),
]
