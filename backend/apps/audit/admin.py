from django.contrib import admin

from .models import ActivityLog


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ["created_at", "business", "user_name", "kind", "text"]
    list_filter = ["kind"]
    search_fields = ["text", "user_name"]
