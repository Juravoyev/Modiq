from dataclasses import dataclass
from datetime import timedelta
from decimal import ROUND_HALF_UP, Decimal

from django.core import signing
from django.db import IntegrityError, transaction
from django.db.models import Sum
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.inventory.models import StockMovement
from apps.inventory.services import change_stock
from apps.customers.bonus import lock_customer, record_return, record_sale, round_soum
from apps.pricing.services import CartLine, price_cart

from .models import Sale, SaleLine, SaleReturn, SaleReturnLine

ZERO = Decimal("0.00")


# Kassa savatidagi qator: (variant, miqdor, qo'lda chegirma).
LineInput = CartLine

# Chekdagi QR-kod havolasi: savdo id imzolangan holda. Id ni o'zgartirib boshqa chekni ochib bo'lmaydi.
_receipt_signer = signing.Signer(salt="modiq.public-receipt")


def receipt_token(sale) -> str:
    return _receipt_signer.sign(str(sale.pk)).replace(":", ".")


def sale_id_from_token(token: str) -> int | None:
    try:
        return int(_receipt_signer.unsign(token.replace(".", ":")))
    except (signing.BadSignature, ValueError):
        return None


def create_sale(*, business, branch, user, membership, lines, payment_type, idempotency_key,
                allow_below_cost=False, note="", customer=None, bonus_to_use=ZERO):
    """Savdoni yakunlaydi. (sale, created) qaytaradi. created=False — bu takroriy so'rov edi."""
    existing = Sale.objects.filter(business=business, idempotency_key=idempotency_key).first()
    if existing is not None:
        return existing, False
    try:
        return _create_sale(business, branch, user, membership, lines, payment_type, idempotency_key,
                            allow_below_cost, note, customer, bonus_to_use), True
    except IntegrityError:
        # Xuddi shu kalit bilan parallel so'rov bizdan oldin yakunlandi.
        existing = Sale.objects.filter(business=business, idempotency_key=idempotency_key).first()
        if existing is None:
            raise
        return existing, False


def quote_sale(*, business, membership, lines, customer=None, bonus_to_use=ZERO):
    """Savdoni yakunlamasdan narxini hisoblaydi (kassa ekrani uchun). Hech narsa yozilmaydi."""
    return price_cart(business=business, membership=membership, lines=lines, customer=customer,
                      bonus_to_use=bonus_to_use)


@transaction.atomic
def _create_sale(business, branch, user, membership, lines, payment_type, idempotency_key, allow_below_cost, note,
                 customer, bonus_to_use):
    if customer is not None:
        # Bonus balansi tekshiruvidan oldin mijoz qulflanadi (ikki kassada bir vaqtda ishlatish poygasi).
        customer = lock_customer(customer)
    quote = price_cart(business=business, membership=membership, lines=lines, customer=customer,
                       bonus_to_use=bonus_to_use)
    if quote.below_cost_skus:
        below = ", ".join(quote.below_cost_skus)
        if not membership.is_manager:
            raise ValidationError({"detail": f"Narx xarid narxidan past: {below}. "
                                             "Buning uchun menejer yoki do'kon egasi kerak.",
                                   "code": "below_cost"})
        if not allow_below_cost:
            raise ValidationError({"detail": f"Narx xarid narxidan past: {below}. "
                                             "Davom etish uchun buni tasdiqlang.", "code": "below_cost"})

    # Savdo qatori birinchi yaratiladi: bir xil idempotency_key bilan parallel so'rov shu yerda kutib turadi.
    sale = Sale.objects.create(
        business=business, branch=branch, cashier=user, customer=customer, idempotency_key=idempotency_key,
        payment_type=payment_type, subtotal=quote.subtotal, discount_total=quote.discount_total, total=quote.total,
        cost_total=quote.cost_total, bonus_spent=quote.bonus_used, bonus_earned=quote.bonus_earned, note=note,
    )
    # Qoldiq qatorlari variant id tartibida qulflanadi (deadlock bo'lmasligi uchun).
    for pl in sorted(quote.lines, key=lambda ln: ln.variant.id):
        change_stock(business=business, branch=branch, variant=pl.variant, delta=-pl.quantity,
                     kind=StockMovement.Kind.SALE, user=user, ref=sale)
        SaleLine.objects.create(
            sale=sale, variant=pl.variant, quantity=pl.quantity, unit_price=pl.unit_price, unit_cost=pl.unit_cost,
            auto_discount=pl.auto_discount, discount_source=pl.discount_source, promotion=pl.promotion,
            discount_label=pl.discount_label, discount_amount=pl.manual_discount, bonus_amount=pl.bonus_amount,
            line_total=pl.line_total, below_cost=pl.below_cost,
        )
    if customer is not None:
        record_sale(sale, user=user)
    return sale


# Yaroqsiz tovar sotuvdan keyin shu muddat ichida qaytariladi.
RETURN_WINDOW = timedelta(hours=24)


def return_deadline(sale):
    return sale.created_at + RETURN_WINDOW


def returned_quantities(sale_line_ids):
    """Har bir savdo qatoridan qaytarilgan yoki qaytarish kutilayotgan miqdor (rad etilganlar hisobga olinmaydi)."""
    rows = (SaleReturnLine.objects.filter(sale_line_id__in=sale_line_ids)
            .exclude(sale_return__status=SaleReturn.Status.REJECTED)
            .values("sale_line_id").annotate(q=Sum("quantity")))
    return {r["sale_line_id"]: r["q"] for r in rows}


@dataclass
class ReturnLineInput:
    sale_line: object
    quantity: int


@transaction.atomic
def create_return(*, sale, user, membership, lines, reason) -> SaleReturn:
    """Qaytarish hujjatini yaratadi. Huquqi bor xodimda darhol tasdiqlanadi, aks holda tasdiq kutadi."""
    # Savdo qulflanadi: bir vaqtda ikki qaytarish bir xil tovarni ikki marta qaytara olmaydi.
    sale = Sale.objects.select_for_update().get(pk=sale.pk)
    if timezone.now() > return_deadline(sale):
        raise ValidationError({"detail": "Qaytarish muddati (24 soat) o'tib ketgan.", "code": "return_expired"})
    if not reason.strip():
        raise ValidationError({"reason": "Yaroqsizlik sababini yozing."})
    if not lines:
        raise ValidationError({"detail": "Kamida bitta tovarni tanlang."})
    ids = [line.sale_line.id for line in lines]
    if len(ids) != len(set(ids)):
        raise ValidationError({"detail": "Bir tovar qaytarishda faqat bir marta bo'lishi kerak."})

    already = returned_quantities(ids)
    rows = []
    for line in lines:
        sl = line.sale_line
        if sl.sale_id != sale.id:
            raise ValidationError({"detail": "Tovar bu savdoga tegishli emas."})
        left = sl.quantity - already.get(sl.id, 0)
        if line.quantity > left:
            raise ValidationError({"detail": f"{sl.variant.sku}: ko'pi bilan {left} dona qaytarish mumkin.",
                                   "code": "return_quantity_exceeded"})
        # Mijozga chegirma bilan to'lagan narxi qaytariladi (qator summasining ulushi).
        refund = (sl.line_total * line.quantity / sl.quantity).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        # Bonus bilan to'langan qism ham shu ulushda (yig'ilib borish usulida: bir necha qaytarishda jami oshib ketmaydi).
        done = already.get(sl.id, 0)
        bonus = (round_soum(sl.bonus_amount * (done + line.quantity) / sl.quantity)
                 - round_soum(sl.bonus_amount * done / sl.quantity))
        rows.append((sl, line.quantity, refund, bonus))

    approved = membership.may_approve_returns
    sale_return = SaleReturn.objects.create(
        business=sale.business, sale=sale, branch=sale.branch, reason=reason.strip(), requested_by=user,
        status=SaleReturn.Status.APPROVED if approved else SaleReturn.Status.PENDING,
        decided_by=user if approved else None, decided_at=timezone.now() if approved else None,
        refund_total=sum((r for _, _, r, _ in rows), ZERO),
        cost_total=sum((sl.unit_cost * q for sl, q, _, _ in rows), ZERO),
        bonus_refund=sum((b for _, _, _, b in rows), ZERO),
    )
    SaleReturnLine.objects.bulk_create([
        SaleReturnLine(sale_return=sale_return, sale_line=sl, quantity=q, refund_amount=r, bonus_refund=b,
                       unit_cost=sl.unit_cost)
        for sl, q, r, b in rows
    ])
    if approved:
        record_return(sale_return, user=user)
    return sale_return


@transaction.atomic
def decide_return(return_id: int, *, user, membership, approve: bool, note="") -> SaleReturn:
    if not membership.may_approve_returns:
        raise PermissionDenied("Qaytarishni tasdiqlash huquqingiz yo'q.")
    sale_return = SaleReturn.objects.select_for_update().get(pk=return_id)
    if sale_return.status != SaleReturn.Status.PENDING:
        raise ValidationError({"detail": "Bu qaytarish allaqachon ko'rib chiqilgan.", "code": "invalid_status"})
    sale_return.status = SaleReturn.Status.APPROVED if approve else SaleReturn.Status.REJECTED
    sale_return.decided_by = user
    sale_return.decided_at = timezone.now()
    sale_return.decision_note = note
    sale_return.save(update_fields=["status", "decided_by", "decided_at", "decision_note", "updated_at"])
    if approve:
        record_return(sale_return, user=user)
    return sale_return
