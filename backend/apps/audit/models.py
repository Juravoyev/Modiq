from django.conf import settings
from django.db import models

from apps.common.models import BusinessOwnedModel


class ActivityLog(BusinessOwnedModel):
    """Faoliyat jurnali: kim, qachon, nima qildi. Yozuvlar faqat qo'shiladi, o'zgartirilmaydi va o'chirilmaydi."""

    class Kind(models.TextChoices):
        LOGIN = "login", "Kirish"
        SALE = "sale", "Savdo"
        RETURN = "return", "Qaytarish"
        STOCK = "stock", "Ombor"
        PRODUCT = "product", "Tovar"
        PRICE = "price", "Narx"
        PROMOTION = "promotion", "Aksiya"
        CUSTOMER = "customer", "Mijoz"
        STAFF = "staff", "Xodim"
        SETTINGS = "settings", "Sozlama"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL,
                             related_name="+")
    # Ism yozib qo'yiladi: xodim keyin o'chirilsa yoki ismi o'zgarsa ham jurnal o'zgarmaydi.
    user_name = models.CharField(max_length=150, blank=True)
    branch = models.ForeignKey("accounts.Branch", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    kind = models.CharField(max_length=16, choices=Kind.choices)
    text = models.CharField(max_length=300)
    # Bog'liq hujjat (masalan, savdo yoki tovar) sahifasiga havola uchun.
    ref_type = models.CharField(max_length=32, blank=True)
    ref_id = models.PositiveBigIntegerField(null=True, blank=True)

    class Meta:
        indexes = [models.Index(fields=["business", "-created_at"]), models.Index(fields=["business", "kind"])]
        ordering = ["-created_at", "-id"]

    def __str__(self):
        return f"{self.user_name}: {self.text}"
