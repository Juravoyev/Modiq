from rest_framework import serializers

from .models import ActivityLog


class ActivityLogSerializer(serializers.ModelSerializer):
    kind_display = serializers.CharField(source="get_kind_display", read_only=True)
    branch_name = serializers.CharField(source="branch.name", read_only=True, default=None)

    class Meta:
        model = ActivityLog
        fields = ["id", "created_at", "user", "user_name", "branch", "branch_name", "kind", "kind_display", "text",
                  "ref_type", "ref_id"]
