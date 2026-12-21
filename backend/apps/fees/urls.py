from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.fees.views import FeeInvoiceViewSet, FeePaymentViewSet

router = DefaultRouter()
router.register("invoices", FeeInvoiceViewSet, basename="fee-invoice")
router.register("payments", FeePaymentViewSet, basename="fee-payment")

urlpatterns = [
    path("", include(router.urls)),
]
