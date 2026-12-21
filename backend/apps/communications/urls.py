from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.communications.views import AnnouncementViewSet, ReportsOverviewView

router = DefaultRouter()
router.register("announcements", AnnouncementViewSet, basename="announcement")

urlpatterns = [
    path("reports/overview/", ReportsOverviewView.as_view(), name="reports_overview"),
    path("", include(router.urls)),
]
