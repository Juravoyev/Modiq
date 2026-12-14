from .models import ActivityLog

Kind = ActivityLog.Kind


def log_activity(*, business, user, kind: str, text: str, branch=None, ref=None) -> ActivityLog:
    """Jurnalga yozuv qo'shadi. Amal bajarilgan joydan (view yoki service) chaqiriladi."""
    name = (getattr(user, "full_name", "") or getattr(user, "phone", "")) if user else ""
    return ActivityLog.objects.create(
        business=business, user=user, user_name=name, branch=branch, kind=kind, text=text[:300],
        ref_type=ref._meta.model_name if ref is not None else "", ref_id=ref.pk if ref is not None else None,
    )


def log_request(request, kind: str, text: str, branch=None, ref=None) -> ActivityLog:
    return log_activity(business=request.business, user=request.user, kind=kind, text=text, branch=branch, ref=ref)
