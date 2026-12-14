from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/catalog/", include("apps.catalog.urls")),
    path("api/inventory/", include("apps.inventory.urls")),
    path("api/sales/", include("apps.sales.urls")),
    path("api/pricing/", include("apps.pricing.urls")),
    path("api/customers/", include("apps.customers.urls")),
    path("api/insights/", include("apps.insights.urls")),
    path("api/assistant/", include("apps.assistant.urls")),
    path("api/audit/", include("apps.audit.urls")),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
]

if settings.DEBUG:
    # Productionda /media/ ni Nginx beradi.
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
