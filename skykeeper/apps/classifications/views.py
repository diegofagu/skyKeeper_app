from django.http import FileResponse, Http404, JsonResponse
from django.shortcuts import get_object_or_404, redirect
from django.urls import reverse
from django.views.decorators.http import require_GET, require_POST

from .forms import ClassificationForm
from .models import ClassificationRequest
from .services import ClassificationService

ERROR_MESSAGES = {
    "model_load_failed": (
        "No fue posible cargar el modelo entrenado. Revisa su instalación "
        "y los archivos de la carpeta modelos antes de volver a intentarlo."
    ),
    "invalid_model_input": (
        "La imagen no corresponde a un montaje ZTF de tres paneles en escala "
        "de grises. Utiliza un montaje PNG del mismo formato que los datos del proyecto."
    ),
    "model_not_configured": (
        "El servicio de clasificación todavía no está configurado. "
        "Por este motivo, no se ha generado una predicción."
    ),
    "invalid_model_url": "La dirección configurada para el servicio de clasificación no es válida.",
    "model_timeout": (
        "El modelo no respondió dentro del tiempo de espera. "
        "Puedes volver a intentar la carga."
    ),
    "model_unreachable": (
        "No fue posible conectar con el modelo. " "Puedes volver a intentar la carga."
    ),
    "invalid_response": (
        "La respuesta del modelo no tiene el formato esperado. "
        "Por este motivo, no se puede presentar una clasificación."
    ),
}


def submit_request(request, form):
    """Vincula la solicitud con la sesión desde la que se envió el montaje."""
    classification = ClassificationService().submit(form.cleaned_data)
    request_ids = request.session.get("classification_ids", [])
    request_ids.append(str(classification.id))
    request.session["classification_ids"] = request_ids
    return classification


def get_session_request(request, request_id):
    request_ids = request.session.get("classification_ids", [])
    if str(request_id) not in request_ids:
        raise Http404("La solicitud no está disponible en esta sesión.")

    return get_object_or_404(ClassificationRequest, pk=request_id)


def serialize_request(classification):
    return {
        "request_id": str(classification.id),
        "status": classification.status,
        "predicted_class": classification.predicted_class or None,
        "model_version": classification.model_version or None,
        "scores": {score.label: score.value for score in classification.scores.all()},
        "elapsed_ms": classification.elapsed_ms,
        "error_code": classification.error_code or None,
        "message": ERROR_MESSAGES.get(classification.error_code, ""),
        "result_url": reverse(
            "classifications:detail",
            args=[classification.id],
        ),
    }


@require_POST
def api_submit(request):
    """Confirma el registro de la solicitud y devuelve el estado de la clasificación."""
    form = ClassificationForm(request.POST, request.FILES)
    if not form.is_valid():
        return JsonResponse({"errors": form.errors.get_json_data()}, status=400)

    classification = submit_request(request, form)

    return JsonResponse(serialize_request(classification), status=201)


@require_GET
def api_detail(request, pk):
    classification = get_session_request(request, pk)
    return JsonResponse(serialize_request(classification))


@require_GET
def detail(request, pk):
    get_session_request(request, pk)
    return redirect(reverse("client", query={"resultado": pk}))


@require_GET
def image(request, pk):
    classification = get_session_request(request, pk)
    if not classification.image:
        raise Http404("La imagen no fue conservada.")

    try:
        image_file = classification.image.open("rb")
    except FileNotFoundError as error:
        raise Http404("La imagen no está disponible.") from error

    response = FileResponse(image_file)
    response["Cache-Control"] = "private, no-store"
    return response
