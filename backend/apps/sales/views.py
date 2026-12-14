from decimal import Decimal

from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import mixins, permissions, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from apps.audit.services import Kind, log_request
from apps.common.permissions import IsBusinessMember, IsManager
from apps.common.utils import money_text

from .models import Sale, SaleReturn
from .serializers import (
    ReturnDecisionSerializer,
    SaleCreateSerializer,
    PublicReceiptSerializer,
    SaleManagerSerializer,
    SaleQuoteSerializer,
    SaleReturnCreateSerializer,
    SaleReturnManagerSerializer,
    SaleReturnSerializer,
    SaleSerializer,
    quote_to_dict,
)
from .reports import build_dashboard
from .services import (
    LineInput,
    ReturnLineInput,
    create_return,
    create_sale,
    decide_return,
    quote_sale,
    sale_id_from_token,
)


class SaleViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.CreateModelMixin,
                  viewsets.GenericViewSet):
    """Kassa. POST savdoni yakunlaydi, GET savdolar tarixi."""

    queryset = Sale.objects.none()  # API sxemasi uchun
    filterset_fields = ["branch", "payment_type", "cashier"]
    ordering_fields = ["created_at", "total"]

    def get_queryset(self):
        return Sale.objects.filter(
            business=self.request.business, branch__in=self.request.membership.allowed_branches()
        ).select_related("branch", "cashier", "customer__group").prefetch_related(
            "lines__variant__product", "lines__variant__color", "lines__variant__size",
            "lines__return_lines__sale_return",
        )

    def get_serializer_class(self):
        if self.action == "create":
            return SaleCreateSerializer
        if self.action == "quote":
            return SaleQuoteSerializer
        if getattr(self, "swagger_fake_view", False):
            return SaleManagerSerializer
        return SaleManagerSerializer if self.request.membership.is_manager else SaleSerializer

    def create(self, request, *args, **kwargs):
        s = self.get_serializer(data=request.data)
        s.is_valid(raise_exception=True)
        data = s.validated_data
        sale, created = create_sale(
            business=request.business, branch=data["branch"], user=request.user, membership=request.membership,
            lines=[LineInput(line["variant"], line["quantity"], line["discount_amount"]) for line in data["lines"]],
            payment_type=data["payment_type"], idempotency_key=data["idempotency_key"],
            allow_below_cost=data["allow_below_cost"], note=data["note"], customer=data["customer"],
            bonus_to_use=Decimal(data["bonus_to_use"]),
        )
        if created:
            log_request(request, Kind.SALE, f"Savdo № {sale.pk}: {money_text(sale.total)} ({sale.get_payment_type_display()})",
                        branch=sale.branch, ref=sale)
        out_cls = SaleManagerSerializer if request.membership.is_manager else SaleSerializer
        sale = self.get_queryset().get(pk=sale.pk)
        return Response(out_cls(sale, context={"request": request}).data, status=201 if created else 200)

    @action(detail=False, methods=["post"])
    def quote(self, request):
        """Savatning yakuniy narxi (aksiya, chegirma). Hech narsa saqlanmaydi, qoldiq o'zgarmaydi."""
        s = self.get_serializer(data=request.data)
        s.is_valid(raise_exception=True)
        quote = quote_sale(
            business=request.business, membership=request.membership,
            lines=[LineInput(line["variant"], line["quantity"], line["discount_amount"]) for line in s.validated_data["lines"]],
            customer=s.validated_data["customer"], bonus_to_use=Decimal(s.validated_data["bonus_to_use"]),
        )
        return Response(quote_to_dict(quote))


class SaleReturnViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.CreateModelMixin,
                        viewsets.GenericViewSet):
    """Yaroqsiz tovarni qaytarish. Sotuvchi so'rov yaratadi, huquqi bor xodim tasdiqlaydi yoki rad etadi."""

    queryset = SaleReturn.objects.none()  # API sxemasi uchun
    filterset_fields = ["status", "branch", "sale"]

    def get_queryset(self):
        return SaleReturn.objects.filter(
            business=self.request.business, branch__in=self.request.membership.allowed_branches()
        ).select_related("branch", "requested_by", "decided_by").prefetch_related(
            "lines__sale_line__variant__product", "lines__sale_line__variant__color", "lines__sale_line__variant__size"
        )

    def get_serializer_class(self):
        if self.action == "create":
            return SaleReturnCreateSerializer
        if self.action in ("approve", "reject"):
            return ReturnDecisionSerializer
        return self._out_cls()

    def _out_cls(self):
        if getattr(self, "swagger_fake_view", False) or self.request.membership.is_manager:
            return SaleReturnManagerSerializer
        return SaleReturnSerializer

    def _respond(self, sale_return, status=200):
        obj = self.get_queryset().get(pk=sale_return.pk)
        return Response(self._out_cls()(obj, context={"request": self.request}).data, status=status)

    def create(self, request, *args, **kwargs):
        s = self.get_serializer(data=request.data)
        s.is_valid(raise_exception=True)
        data = s.validated_data
        sale_return = create_return(
            sale=data["sale"], user=request.user, membership=request.membership, reason=data["reason"],
            lines=[ReturnLineInput(line["sale_line"], line["quantity"]) for line in data["lines"]],
        )
        log_request(request, Kind.RETURN, f"Qaytarish so'rovi: savdo № {sale_return.sale_id}, "
                    f"{money_text(sale_return.refund_total)}. Sabab: {sale_return.reason}",
                    branch=sale_return.branch, ref=sale_return)
        return self._respond(sale_return, status=201)

    def _decide(self, approve):
        sale_return = self.get_object()  # tenant va filial tekshiruvi
        s = self.get_serializer(data=self.request.data)
        s.is_valid(raise_exception=True)
        decide_return(sale_return.pk, user=self.request.user, membership=self.request.membership, approve=approve,
                      note=s.validated_data["note"])
        log_request(self.request, Kind.RETURN,
                    f"Qaytarish № {sale_return.pk} {'tasdiqlandi' if approve else 'rad etildi'} "
                    f"(savdo № {sale_return.sale_id}, {money_text(sale_return.refund_total)})",
                    branch=sale_return.branch, ref=sale_return)
        return self._respond(sale_return)

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        return self._decide(True)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        return self._decide(False)


def _decimals_to_str(value):
    # Boshqa API javoblari kabi pul summalari satr ko'rinishida qaytadi ("120000.00").
    if isinstance(value, Decimal):
        return f"{value:.2f}"
    if isinstance(value, dict):
        return {k: _decimals_to_str(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_decimals_to_str(v) for v in value]
    return value


@extend_schema(responses=OpenApiTypes.OBJECT, parameters=[
    OpenApiParameter("branch", int, description="Filial id (ixtiyoriy)"),
    OpenApiParameter("days", int, enum=[7, 30, 90], default=30)])
class DashboardView(APIView):
    """Egasi va menejer uchun umumiy ko'rsatkichlar. ?branch=<id> (ixtiyoriy), ?days=7|30|90."""

    permission_classes = [permissions.IsAuthenticated, IsBusinessMember, IsManager]

    def get(self, request):
        branches = request.membership.allowed_branches()
        branch_id = request.query_params.get("branch")
        if branch_id:
            if not branch_id.isdigit():
                raise ValidationError({"branch": "Noto'g'ri filial."})
            branches = branches.filter(pk=int(branch_id))
        days = request.query_params.get("days", "30")
        if days not in ("7", "30", "90"):
            raise ValidationError({"days": "7, 30 yoki 90 bo'lishi kerak."})
        data = build_dashboard(business=request.business, branches=branches, days=int(days))
        return Response(_decimals_to_str(data))


class PublicReceiptThrottle(AnonRateThrottle):
    rate = "60/min"


@extend_schema(responses=PublicReceiptSerializer)
class PublicReceiptView(APIView):
    """Xaridor chekdagi QR-kodni skaner qilganda ochiladigan chek. Kirish talab qilinmaydi."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [PublicReceiptThrottle]

    def get(self, request, token):
        sale_id = sale_id_from_token(token)
        sale = (
            Sale.objects.select_related("business", "branch", "cashier")
            .prefetch_related("lines__variant__product", "lines__variant__color", "lines__variant__size")
            .filter(pk=sale_id).first() if sale_id else None
        )
        if sale is None:
            raise NotFound("Chek topilmadi.")
        return Response(PublicReceiptSerializer(sale).data)
