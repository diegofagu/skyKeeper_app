from django.conf import settings
from django.http import FileResponse, Http404, JsonResponse
from django.middleware.csrf import get_token
from django.urls import include, path, re_path
from django.shortcuts import redirect
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_safe


@require_safe
@never_cache
def session_token(request):
    return JsonResponse({"csrfToken": get_token(request)})


@require_safe
def client(request, asset=None):
    folder = settings.BASE_DIR / "cliente" / "dist"
    file = folder / "assets" / asset if asset else folder / "index.html"
    if not file.is_file():
        raise Http404("El recurso solicitado no está disponible.")

    response = FileResponse(file.open("rb"))
    response["Cache-Control"] = "public, max-age=31536000, immutable" if asset else "no-cache"
    return response


@require_safe
@never_cache
def health(request):
    ready = (settings.BASE_DIR / "cliente" / "dist" / "index.html").is_file()
    return JsonResponse({"ready": ready}, status=200 if ready else 503)


@require_safe
def app_entry(request):
    return redirect("client")


urlpatterns = [
    path("", app_entry),
    path("web/", app_entry),
    path("web", app_entry),
    path("healthz/", health, name="health"),
    path("api/sesion/", session_token, name="session-token"),
    path("app/", client, name="client"),
    re_path(r"^app/assets/(?P<asset>[\w.-]+\.(?:js|css|png|svg|woff2))$", client),
    path("", include("apps.classifications.urls")),
]
