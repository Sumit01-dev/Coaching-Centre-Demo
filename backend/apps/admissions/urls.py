from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.admissions.views import LeadViewSet, PublicEnquiryView

router = DefaultRouter()
router.register("leads", LeadViewSet, basename="lead")

urlpatterns = [
    path("public/enquiries/", PublicEnquiryView.as_view(), name="public_enquiry"),
    path("", include(router.urls)),
]
