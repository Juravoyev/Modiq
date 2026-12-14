import uuid

from django.test import TestCase
from rest_framework.test import APIClient

from apps.accounts.models import Membership
from apps.audit.models import ActivityLog
from apps.common.testing import client_for, make_business, make_member, make_variant, put_stock


class ActivityLogTests(TestCase):
    def setUp(self):
        self.business, (self.branch,), self.owner, _ = make_business()
        self.variant = make_variant(self.business, sale="100000")
        put_stock(self.branch, self.variant, 5)
        self.cashier, _ = make_member(self.business, Membership.Role.CASHIER, [self.branch])

    def _sell(self, key=None):
        return client_for(self.cashier).post("/api/sales/", {
            "idempotency_key": str(key or uuid.uuid4()), "branch": self.branch.id, "payment_type": "cash",
            "lines": [{"variant": self.variant.id, "quantity": 1, "discount_amount": "0"}],
        }, format="json")

    def test_sale_is_logged_once_even_on_replay(self):
        key = uuid.uuid4()
        self._sell(key)
        self._sell(key)
        logs = ActivityLog.objects.filter(business=self.business, kind=ActivityLog.Kind.SALE)
        self.assertEqual(logs.count(), 1)
        self.assertEqual(logs[0].user, self.cashier)
        self.assertIn("100 000 so'm", logs[0].text)

    def test_price_change_is_logged(self):
        product = self.variant.product
        r = client_for(self.owner).patch(f"/api/catalog/products/{product.id}/", {"sale_price": "90000"}, format="json")
        self.assertEqual(r.status_code, 200, r.data)
        log = ActivityLog.objects.get(business=self.business, kind=ActivityLog.Kind.PRICE)
        self.assertIn("100 000 so'm → 90 000 so'm", log.text)

    def test_login_is_logged(self):
        r = APIClient().post("/api/auth/login/", {"phone": self.cashier.phone, "password": "Parol-12345"}, format="json")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertTrue(ActivityLog.objects.filter(user=self.cashier, kind=ActivityLog.Kind.LOGIN).exists())

    def test_only_managers_see_own_business_log(self):
        self._sell()
        other, _, other_owner, _ = make_business()
        r = client_for(self.owner).get("/api/audit/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["count"], 1)
        self.assertEqual(client_for(other_owner).get("/api/audit/").data["count"], 0)
        self.assertEqual(client_for(self.cashier).get("/api/audit/").status_code, 403)

    def test_log_is_read_only(self):
        self._sell()
        log_id = ActivityLog.objects.get().id
        c = client_for(self.owner)
        self.assertEqual(c.delete(f"/api/audit/{log_id}/").status_code, 405)
        self.assertEqual(c.patch(f"/api/audit/{log_id}/", {"text": "x"}, format="json").status_code, 405)
