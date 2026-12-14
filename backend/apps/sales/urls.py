from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import DashboardView, PublicReceiptView, SaleReturnViewSet, SaleViewSet

router = DefaultRouter()
# "returns" birinchi ro'yxatdan o'tadi: aks holda "" prefiksli savdo marshruti uni savdo id deb qabul qiladi.
router.register("returns", SaleReturnViewSet, basename="sale-return")
router.register("", SaleViewSet, basename="sale")

urlpatterns = [
    path("dashboard/", DashboardView.as_view(), name="dashboard"),
    path("public/<str:token>/", PublicReceiptView.as_view(), name="public-receipt"),
] + router.urls
