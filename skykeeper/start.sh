#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

# Al iniciar se crean las tablas aunque el disco gratuito se haya reiniciado.
python manage.py migrate --noinput

# Un único proceso evita cargar varias veces los pesos de ResNet18.
export OMP_NUM_THREADS=1
export OPENBLAS_NUM_THREADS=1
exec python -m gunicorn config.wsgi:application \
    --bind "0.0.0.0:${PORT:-10000}" \
    --no-control-socket --workers 1 --threads 2 --timeout 120
