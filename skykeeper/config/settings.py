import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
SECRET_KEY = os.environ.get(
    "DJANGO_SECRET_KEY", "skykeeper-local-academic-prototype-only"
)
DEBUG = os.environ.get("DJANGO_DEBUG", "1") == "1"
ALLOWED_HOSTS = ["127.0.0.1", "localhost", "testserver"]


INSTALLED_APPS = [
    "django.contrib.sessions",
    "django.contrib.staticfiles",
    "apps.classifications",
]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]


ROOT_URLCONF = "config.urls"
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": ["django.template.context_processors.request"]
        },
    }
]
WSGI_APPLICATION = "config.wsgi.application"


DATABASES = {
    "default": {"ENGINE": "django.db.backends.sqlite3", "NAME": BASE_DIR / "db.sqlite3"}
}


LANGUAGE_CODE = "es-cl"
TIME_ZONE = "America/Santiago"
USE_I18N = True
USE_TZ = True
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


STATIC_URL = "/static/"
STATICFILES_DIRS = [BASE_DIR / "static"]
MEDIA_ROOT = BASE_DIR / "media"


DATA_UPLOAD_MAX_MEMORY_SIZE = 6 * 1024 * 1024
FILE_UPLOAD_MAX_MEMORY_SIZE = 1024 * 1024
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
SESSION_EXPIRE_AT_BROWSER_CLOSE = True
X_FRAME_OPTIONS = "DENY"


# La dirección se configura cuando esté disponible el servicio del modelo.
SKYKEEPER_MODEL_URL = os.environ.get("SKYKEEPER_MODEL_URL", "")
SKYKEEPER_MODEL_TOKEN = os.environ.get("SKYKEEPER_MODEL_TOKEN", "")
SKYKEEPER_MODEL_TIMEOUT = 60

# El modelo local es la opción normal. HTTP se conserva como integración opcional.
SKYKEEPER_MODEL_BACKEND = os.environ.get("SKYKEEPER_MODEL_BACKEND", "local")
SKYKEEPER_MODEL_DIR = Path(os.environ.get(
    "SKYKEEPER_MODEL_DIR", str(BASE_DIR / "modelos" / "resnet18_refinada")
))

# Orígenes de las vistas nativas de Capacitor en iOS y Android.
CSRF_TRUSTED_ORIGINS = ["capacitor://localhost", "https://localhost"]

# Render proporciona el nombre del servicio. En desarrollo se conserva SQLite.
RENDER_HOST = os.environ.get("RENDER_EXTERNAL_HOSTNAME", "").strip()
if RENDER_HOST or os.environ.get("RENDER") == "true":
    from django.core.exceptions import ImproperlyConfigured

    if not RENDER_HOST:
        raise ImproperlyConfigured("Falta el dominio del servicio de Render.")
    if not os.environ.get("DJANGO_SECRET_KEY", "").strip():
        raise ImproperlyConfigured("Configura DJANGO_SECRET_KEY en Render.")

    DEBUG = False
    ALLOWED_HOSTS = [RENDER_HOST]
    CSRF_TRUSTED_ORIGINS.append(f"https://{RENDER_HOST}")
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = True
    SECURE_HSTS_SECONDS = 3600
    SECURE_REDIRECT_EXEMPT = [r"^healthz/$"]
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True

    STATIC_ROOT = BASE_DIR / "staticfiles"
    MIDDLEWARE.insert(1, "whitenoise.middleware.WhiteNoiseMiddleware")

    if os.environ.get("DATABASE_URL"):
        import dj_database_url

        DATABASES["default"] = dj_database_url.config(conn_max_age=60, conn_health_checks=True)
