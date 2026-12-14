from django_filters import rest_framework as filters
from rest_framework import permissions, viewsets

from apps.common.permissions import IsBusinessMember, IsManager

from .models import ActivityLog
from .serializers import ActivityLogSerializer


class ActivityFilter(filters.FilterSet):
    date_from = filters.DateFilter(field_name="created_at", lookup_expr="date__gte")
    date_to = filters.DateFilter(field_name="created_at", lookup_expr="date__lte")
    exclude_kind = filters.ChoiceFilter(field_name="kind", choices=ActivityLog.Kind.choices, exclude=True)

    class Meta:
        model = ActivityLog
        fields = ["kind", "user", "branch"]


class ActivityLogViewSet(viewsets.ReadOnlyModelViewSet):
    """Faoliyat jurnali (faqat o'qish). Faqat egasi va menejer ko'radi."""

    serializer_class = ActivityLogSerializer
    permission_classes = [permissions.IsAuthenticated, IsBusinessMember, IsManager]
    queryset = ActivityLog.objects.none()  # API sxemasi uchun
    filterset_class = ActivityFilter
    search_fields = ["text", "user_name"]

    def get_queryset(self):
        return ActivityLog.objects.filter(business=self.request.business).select_related("branch")
