# SkyKeeper

SkyKeeper clasifica montajes astronómicos de ZTF en AGN, SN, VS, asteroid y bogus.
La interfaz híbrida utiliza Ionic, React y Capacitor. Django ejecuta ResNet18, entrenada en
el notebook del proyecto. La aplicación ejecuta el modelo localmente y registra
la clase, las cinco puntuaciones, la versión y el tiempo de cada solicitud.

## Estado actual

Está integrada la clasificación individual con el modelo real, la preparación de
los tres paneles, las validaciones de entrada y el registro en SQLite. También se
conserva la consulta de resultados por sesión y el consentimiento para guardar
la imagen. Grad-CAM, los lotes y las vistas de monitoreo y evaluación con imágenes
nuevas todavía están pendientes.

## Archivos principales

```text
skykeeper/
├── manage.py
├── requirements.txt
├── iniciar.command
├── cliente/
│   ├── src/                # Pantallas, navegación y comunicación con Django
│   ├── android/            # Proyecto para Android Studio
│   └── ios/                # Proyecto para Xcode
├── config/
├── apps/classifications/
│   ├── preprocessing.py     # Lectura y extracción de las tres vistas
│   ├── model_backend.py     # Carga única del modelo y predicción local
│   ├── inference.py         # Adaptadores local y HTTP
│   ├── services.py          # Coordinación y registro de las solicitudes
│   ├── forms.py            # Validaciones del montaje
│   ├── views.py            # Registro y consulta por sesión
│   └── test_local_model.py # Pruebas de procesamiento e integración real
├── modelos/resnet18_refinada/
│   ├── modelo.pt
│   └── configuracion.json
└── ejemplos/               # Montaje de referencia y 50 observaciones ZTF
```

Las imágenes de entrenamiento y el notebook se mantienen en el repositorio del
modelo. No es necesario copiarlos completos para utilizar esta aplicación.

## Cómo probar la interfaz híbrida

Para probarla desde el navegador necesitas Python 3.14, Node.js 22.12 o superior y npm.
La prueba local se realizó con Node.js 25.9.0. En macOS puedes ejecutar
`zsh iniciar.command` desde la carpeta que contiene `manage.py`. El script instala
las dependencias y vuelve a compilar la interfaz en cada inicio.

Si prefieres la instalación manual, ejecuta primero estos comandos y luego sigue
las instrucciones de instalación local de Django.

```sh
cd cliente
npm ci
npm run build
cd ..
```

Con el servidor activo, abre <http://127.0.0.1:8000/app/>. Selecciona
**Clasificar una imagen** y luego **Usar imagen de ejemplo**. Puedes completar
los datos opcionales o pasar directamente a la revisión. Si vuelves a la
pantalla anterior, se mantienen los datos hasta que envíes la solicitud.
Al presionar **Enviar a clasificar**, la aplicación obtiene el token CSRF
en `/api/sesion/` y envía el montaje a `/api/solicitudes/`.

El cliente espera hasta un minuto. Si se supera ese tiempo, el servidor
podría seguir procesando la solicitud. No se realizan reintentos automáticos.
Una vez finalizado el análisis, puedes revisar las cinco puntuaciones, el
identificador, la versión del modelo y el tiempo de procesamiento.

La raíz y la dirección anterior `/web/` redirigen a `/app/` en todos los entornos.
Para modificar la interfaz híbrida con Django activo en el puerto 8000,
ejecuta `npm run dev` desde `cliente` en una segunda terminal. Tras los cambios
vuelve a ejecutar `npm run build` para actualizar la interfaz servida por Django.

## Android e iOS

Las dos plataformas comparten las pantallas y se conectan al mismo servidor.
Antes de probar en equipos físicos se necesita una dirección HTTPS accesible
desde el teléfono. En `cliente/.env.local` define `VITE_API_URL` con el origen
del servidor, sin la ruta de la API. No incluyas claves privadas en esa variable.
Para usar el servicio publicado, configura `VITE_API_URL=https://skykeeper-app.onrender.com`.

Desde `cliente`, ejecuta `npm run sync`. Después abre la plataforma que corresponda
con `npx cap open android` en Android Studio o `npx cap open ios` en Xcode.
La sincronización copia el cliente a ambos proyectos. La compilación nativa y
las pruebas en dispositivos siguen pendientes.

## Instalación local

Se utiliza Python 3.14. Las versiones de las dependencias están fijadas en
`requirements.txt`. El entorno anterior `.venv`, creado para la aplicación web,
no se sobrescribe; se crea uno nuevo llamado `.venv-modelo`.

En macOS o Linux, desde la carpeta donde está `manage.py`:

```sh
python3.14 -m venv .venv-modelo
source .venv-modelo/bin/activate
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py check
python manage.py runserver 127.0.0.1:8000
```

En Windows con PowerShell:

```powershell
py -3.14 -m venv .venv-modelo
.\.venv-modelo\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py check
python manage.py runserver 127.0.0.1:8000
```

Abre <http://127.0.0.1:8000/app/>. La primera instalación descarga las
bibliotecas necesarias. No se vuelve a entrenar el modelo ni se descargan pesos
de ImageNet durante una predicción.

El entorno `.venv-modelo` es independiente del entorno de entrenamiento. No
necesita rutas hacia otras carpetas personales y no modifica el `.venv` anterior.

## Entrada admitida

Carga un **montaje PNG con Science, Reference y Difference**, del mismo formato
que los datos del proyecto. El tamaño habitual es 225 × 111 píxeles. Se admiten
las variantes recortadas del formato de entrenamiento, con paneles de entre
43 y 63 píxeles de ancho y entre 48 y 63 de alto. El archivo no debe superar
5 MiB. Una fotografía general del cielo, un JPEG o un panel aislado no son
entradas compatibles con este modelo.

`preprocessing.py` elimina los títulos y márgenes, extrae las vistas en ese orden
y las centra en 63 × 63 píxeles con relleno de ceros. Comprueba que cada panel esté
en escala de grises. Las intensidades se dividen por 255 y la normalización de
ImageNet se aplica dentro de la red, una sola vez. El identificador, la fecha,
el instrumento y la procedencia no se utilizan para predecir.

## Montajes de ejemplo

El archivo `ejemplos/ZTF19abkexhe.png` procede de AstroAlertBench. Su etiqueta
AGN proviene de `stamp_classifier` y carece de confirmación independiente.
SkyKeeper lo utiliza para comprobar la integración del modelo.

En [ejemplos/ztf_2026-12-04](ejemplos/ztf_2026-12-04/) hay 50 montajes de
alertas públicas de ZTF seleccionadas el 4 de diciembre de 2026. Los objetos
se consultaron en ALeRCE y los recortes se obtuvieron de Fink. Cada nombre
combina el identificador del objeto y el de su detección (`candid`).

Para probarlos, selecciona un PNG por solicitud. El lote es una muestra fija
y no se actualiza al iniciar la aplicación.

## Modelo y categorías

`modelos/resnet18_refinada/modelo.pt` conserva el estado de la red seleccionada.
La configuración registra su huella SHA-256, versión, orden de clases,
procesamiento y resultados históricos. El archivo se verifica al cargarlo y el
modelo queda en memoria una vez por proceso, sin volver a entrenar.

El orden aprendido es `AGN`, `SN`, `VS`, `asteroid`, `bogus`. Para mantener la
compatibilidad con la base de datos de la aplicación, los dos últimos nombres
se muestran como `Asteroids` y `Bogus`. Esta traducción no cambia el orden de las
salidas ni sus puntuaciones.

Los valores de referencia del notebook son macro-F1 de validación 0,8398 y de
prueba 0,7972, con exactitud de prueba 0,7956. Son resultados históricos de la
muestra original con etiquetas automáticas. No deben interpretarse como una
confirmación física de los objetos ni como evaluación con imágenes nuevas.

## Conservación y consulta

Las solicitudes se guardan en `db.sqlite3`. Solo se conserva la imagen en `media/`
y sus metadatos si el usuario marca la autorización. El resultado técnico se
registra en ambos casos. Una solicitud solo puede consultarse desde la sesión
que la creó. Si esa sesión se pierde, actualmente no hay una vista de recuperación.

La aplicación valida el archivo, protege los formularios con CSRF y controla los
errores de carga del modelo. En Render se desactiva el modo de depuración y se exige HTTPS para las vistas de la aplicación.

## Opciones de configuración

| Variable | Uso |
| --- | --- |
| `SKYKEEPER_MODEL_BACKEND` | `local` por defecto; `http` conserva la integración con un servicio separado. |
| `SKYKEEPER_MODEL_DIR` | Carpeta del modelo. Por defecto se resuelve desde `manage.py`, sin rutas personales. |
| `SKYKEEPER_MODEL_URL` | Dirección del servicio externo, solo con backend `http`. |
| `SKYKEEPER_MODEL_TOKEN` | Token opcional del servicio HTTP. |
| `DJANGO_SECRET_KEY` | Clave obligatoria en Render. |
| `DJANGO_DEBUG` | `1` para desarrollo y `0` al publicar. |

El servicio HTTP recibe `image`, `request_id` y `metadata` y debe devolver el mismo
identificador, `predicted_class`, `model_version` y `scores`. Sus nombres de clase
son los de la aplicación: `AGN`, `SN`, `VS`, `Asteroids` y `Bogus`. Las puntuaciones
deben ser finitas, estar entre 0 y 1 y sumar 1 con tolerancia de 0,001. Las URL
externas requieren HTTPS; HTTP solo se admite para localhost.

## Pruebas

Con el entorno activo:

```sh
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test apps.classifications --verbosity 2
```

Las pruebas cubren el formulario, permisos de sesión, consentimiento, errores,
extracción y relleno de los paneles, correspondencia de categorías, carga única y
una solicitud web con el archivo real del modelo. La última compara una imagen
con una puntuación de referencia; comprueba la integración, no una nueva
validación científica.

La interfaz se carga en `/app/`. Las rutas del servicio son `/api/sesion/`, `/api/solicitudes/`, `/solicitudes/<uuid>/`,
`/api/solicitudes/<uuid>/` y `/solicitudes/<uuid>/imagen/`. Crear una solicitud
responde con HTTP 201; el campo `status` indica si la clasificación terminó,
falló o no estuvo disponible.

## Despliegue en Render

Para publicar la versión híbrida, crea un **Web Service** con el repositorio que
contiene esta carpeta. El servicio de Streamlit puede mantenerse por separado.

| Campo de Render | Valor |
| --- | --- |
| Language | Python 3 |
| Root Directory | `skykeeper` |
| Build Command | `bash build.sh` |
| Start Command | `bash start.sh` |
| Health Check Path | `/healthz/` |

Conserva la clave aleatoria de Render en `DJANGO_SECRET_KEY`. Configura
`DJANGO_DEBUG=0`, `PYTHON_VERSION=3.14.6` y `SKYKEEPER_MODEL_BACKEND=local`.
El dominio y el puerto se obtienen de `RENDER_EXTERNAL_HOSTNAME` y `PORT`.
El cliente web se comunica con el mismo dominio, por lo que no requiere
`VITE_API_URL`. En las compilaciones nativas se necesita la URL HTTPS del servicio.

Durante la compilación se instalan las dependencias para CPU en Linux, se genera
la interfaz con Vite y se prueba el modelo
con la imagen del proyecto. Si falla esa clasificación, el despliegue se detiene.
Cada inicio aplica las migraciones antes de levantar un proceso de Gunicorn.
El modelo se carga con la primera clasificación. La ruta de salud comprueba
que el servidor pueda localizar la interfaz compilada.

Para comprobar el despliegue, abre la dirección pública y verifica que redirija a
`/app/`. Selecciona la imagen de ejemplo y envíala a clasificar. El resultado de
referencia es AGN, con una puntuación aproximada del 98,87 %. Los enlaces a solicitudes anteriores abren el resultado en la misma interfaz
si la sesión de origen sigue disponible.

### Datos de la demostración

Sin `DATABASE_URL` se utiliza SQLite. En el plan gratuito los datos locales se
pierden cuando la instancia se suspende, reinicia o vuelve a desplegarse.
Utiliza el montaje de ejemplo para las pruebas. Si se configura `DATABASE_URL`
con la URL interna de PostgreSQL, las solicitudes, las sesiones y las
puntuaciones permanecen en esa base mientras esté activa. Las imágenes
autorizadas se guardan en el disco local y requieren una solución independiente
para conservarse entre reinicios.
