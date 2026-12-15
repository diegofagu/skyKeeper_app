#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

# La instancia de Render trabaja con CPU y no requiere bibliotecas de CUDA.
python -m pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu -r requirements-render.txt
python -m pip check

(
    cd cliente
    npm ci --include=dev --no-audit --no-fund
    npm run build
)
test -s cliente/dist/index.html
python manage.py collectstatic --noinput
python manage.py check

# Si los pesos están incompletos o el modelo cambia de resultado, el build falla.
python - <<'PY'
from pathlib import Path
from apps.classifications.model_backend import get_predictor

model = get_predictor(Path("modelos/resnet18_refinada"))
with open("ejemplos/ZTF19abkexhe.png", "rb") as image:
    prediction = model.predict(image)
if prediction.predicted_class != "AGN" or abs(prediction.scores["AGN"] - 0.98874) > 0.001:
    raise SystemExit("Falló la verificación del modelo de SkyKeeper.")
print("Modelo verificado:", prediction.model_version)
PY
