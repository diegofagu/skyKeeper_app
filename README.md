# SkyKeeper

SkyKeeper permite clasificar observaciones astronómicas del **Zwicky Transient Facility (ZTF)** desde el navegador. A partir de un montaje de tres imágenes, el modelo ResNet18 calcula una puntuación para cada una de cinco categorías. La aplicación destaca la categoría con mayor puntuación y muestra las demás para facilitar la comparación.

[Probar SkyKeeper en Render](https://skykeeper-app.onrender.com/app/) · [Guía técnica](skykeeper/README.md) · [Explorar 50 montajes de ejemplo](skykeeper/ejemplos/ztf_2026-12-04/)

## Primera clasificación

1. Abre la aplicación y selecciona **Clasificar una imagen**.
2. Pulsa **Usar imagen de ejemplo** para cargar [ZTF19abkexhe.png](skykeeper/ejemplos/ZTF19abkexhe.png). Puedes dejar en blanco la fecha, el instrumento y la procedencia.
3. Selecciona **Revisar información**. Comprueba la vista previa y decide si autorizas guardar la imagen y los datos opcionales.
4. Pulsa **Enviar a clasificar**. En el resultado, abre **Datos de la solicitud** para consultar el identificador, la versión del modelo y el tiempo de procesamiento.

Con el modelo incluido en el repositorio, el ejemplo obtiene **AGN con un 98,87 %**. Este valor corresponde a la puntuación del modelo para esa observación. La identificación del objeto requiere una revisión científica independiente.

## Qué imágenes admite

Cada solicitud admite **un montaje PNG de hasta 5 MiB**. El tamaño habitual es de 225 × 111 píxeles. Los tres paneles deben estar en escala de grises y conservar el orden del ejemplo.

![Montaje ZTF19abkexhe con las vistas Science, Reference y Difference](skykeeper/ejemplos/ZTF19abkexhe.png)

| Panel | Qué representa |
| --- | --- |
| Science | La observación actual de una región del cielo. |
| Reference | Una imagen de referencia de la misma región. |
| Difference | Los cambios que se aprecian al comparar ambas vistas. |

Una fotografía convencional del cielo o un panel aislado carece de la estructura que espera el modelo. Para probar otra observación, descarga uno de los [50 montajes ZTF](skykeeper/ejemplos/ztf_2026-12-04/) y selecciónalo desde tu equipo.

## Cómo funciona

La interfaz de Ionic y React adapta la distribución al ancho de la pantalla. En el celular, los campos se presentan debajo de la imagen. A partir de 840 píxeles, la vista previa y el formulario se muestran en dos columnas. La raíz del sitio y la ruta anterior `/web/` redirigen a `/app/`.

Al confirmar el envío, Django valida el archivo y los datos opcionales. En la configuración predeterminada, el servidor separa los paneles, centra cada uno en un espacio de 63 × 63 píxeles y los procesa con ResNet18. El modelo utiliza los píxeles de las tres vistas para calcular las puntuaciones.

| Clase | Interpretación |
| --- | --- |
| AGN | Núcleo galáctico activo |
| Asteroids | Candidato a asteroide |
| Bogus | Artefacto o detección espuria |
| SN | Supernova |
| VS | Estrella variable |

El navegador espera hasta un minuto. Si se cumple ese plazo, avisa al usuario y evita repetir el envío automáticamente, ya que el servidor podría seguir procesando la solicitud.

### Registro y consulta

Django registra el estado de cada solicitud. Cuando la clasificación termina correctamente, guarda la clase estimada, las cinco puntuaciones, la versión del modelo y el tiempo de procesamiento. La imagen y los datos opcionales solo se conservan si el usuario marca la autorización.

El acceso al resultado queda asociado a la sesión que creó la solicitud. Para corregir una imagen o sus datos, vuelve a la pantalla de carga antes de confirmar el envío.

## Estructura del repositorio

El código de la aplicación se encuentra en [skykeeper/](skykeeper/). Las rutas de la tabla parten de esa carpeta.

| Ruta | Responsabilidad |
| --- | --- |
| [cliente/src/](skykeeper/cliente/src/) | Pantallas, navegación, estilos responsivos y comunicación con la API. |
| [cliente/android/](skykeeper/cliente/android/) y [cliente/ios/](skykeeper/cliente/ios/) | Proyectos de Capacitor que comparten la interfaz web. |
| [config/](skykeeper/config/) | Configuración de Django, rutas de acceso y servicio de la interfaz compilada. |
| [apps/classifications/](skykeeper/apps/classifications/) | Validación de solicitudes, clasificación, almacenamiento, consulta por sesión y pruebas. |
| [modelos/resnet18_refinada/](skykeeper/modelos/resnet18_refinada/) | Pesos entrenados y configuración del modelo. |
| [ejemplos/](skykeeper/ejemplos/) | Montaje de referencia y colección de 50 observaciones adicionales. |
| [iniciar.command](skykeeper/iniciar.command) | Preparación del entorno, compilación del cliente e inicio local en macOS. |
| [build.sh](skykeeper/build.sh) y [start.sh](skykeeper/start.sh) | Construcción, verificación del modelo, migraciones e inicio del servicio en Render. |

Para seguir una solicitud en el código, comienza en [api.ts](skykeeper/cliente/src/api.ts). Django la recibe en [views.py](skykeeper/apps/classifications/views.py) y coordina la clasificación en [services.py](skykeeper/apps/classifications/services.py). La extracción de los paneles está en [preprocessing.py](skykeeper/apps/classifications/preprocessing.py) y la ejecución local de ResNet18 en [model_backend.py](skykeeper/apps/classifications/model_backend.py).

## Ejecución local

En macOS, con Python 3.14, Node.js 22.12 o superior y npm instalados, se ejecuta desde la raíz del repositorio

```bash
zsh skykeeper/iniciar.command
```

Cuando se inicie el servidor, se debe abrir [SkyKeeper en tu equipo](http://127.0.0.1:8000/app/). Los pesos del modelo se incluyen en el repositorio, por lo que se puede clasificar el ejemplo sin entrenar la red.

La [guía técnica](skykeeper/README.md) contiene la instalación manual para macOS, Linux y Windows, las variables de entorno, las pruebas automatizadas y la configuración de Render.
