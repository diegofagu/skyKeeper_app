from django.conf import settings
from django.http import FileResponse, Http404, JsonResponse
from django.middleware.csrf import get_token
from django.urls import include, path, re_path
from django.views.generic import RedirectView
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET


@require_GET
@never_cache
def session_token(request):
    return JsonResponse({"csrfToken": get_token(request)})


@require_GET
def client(request, asset=None):
    # La aplicación solo expone el índice y los recursos compilados por Vite.
    folder = settings.BASE_DIR / "cliente" / "dist"
    file = folder / "assets" / asset if asset else folder / "index.html"
    if not file.is_file():
        raise Http404("El recurso solicitado no está disponible.")

    response = FileResponse(file.open("rb"))
    response["Cache-Control"] = "public, max-age=31536000, immutable" if asset else "no-cache"
    return response


@require_GET
@never_cache
def health(request):
    ready = (settings.BASE_DIR / "cliente" / "dist" / "index.html").is_file()
    return JsonResponse({"ready": ready}, status=200 if ready else 503)


urlpatterns = [
    path("healthz/", health, name="health"),
    path("api/sesion/", session_token, name="session-token"),
    path("app/", client, name="client"),
    re_path(r"^app/assets/(?P<asset>[\w.-]+\.(?:js|css|png|svg|woff2))$", client),
    path("", include("apps.classifications.urls")),
]

if settings.RENDER_HOST:
    urlpatterns.insert(0, path("", RedirectView.as_view(pattern_name="client")))
