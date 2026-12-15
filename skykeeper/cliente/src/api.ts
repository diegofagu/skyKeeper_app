import { Capacitor } from "@capacitor/core";

export interface Observacion {
  fecha: string;
  instrumento: string;
  procedencia: string;
  conservar: boolean;
}

export const clases = {
  AGN: "Núcleos galácticos activos",
  SN: "Supernovas",
  VS: "Estrellas variables",
  Asteroids: "Candidatos a asteroides",
  Bogus: "Artefactos o detecciones espurias",
};

type Clase = keyof typeof clases;

export interface Resultado {
  request_id: string;
  status: "completed" | "failed" | "unavailable" | "processing";
  predicted_class: Clase | null;
  scores: Record<Clase, number>;
  elapsed_ms: number;
  model_version: string | null;
  message: string;
  error_code: string | null;
}

export class ErrorSolicitud extends Error {
  constructor(
    mensaje: string,
    public titulo = "No pudimos conectar con el servidor",
  ) {
    super(mensaje);
  }
}

function servidor() {
  if (!Capacitor.isNativePlatform()) return "";
  const url = import.meta.env.VITE_API_URL?.trim();
  if (!url?.startsWith("https://")) {
    throw new ErrorSolicitud(
      "Configura VITE_API_URL con la dirección HTTPS de Django antes de compilar.",
      "Falta configurar el servidor",
    );
  }
  return new URL(url).origin;
}

// Inicia la sesión y envía el montaje con el token de protección de Django.
export async function clasificar(
  imagen: File,
  datos: Observacion,
): Promise<Resultado> {
  const base = servidor();
  const control = new AbortController();
  const limite = window.setTimeout(() => control.abort(), 60000);
  const opciones = { credentials: "include" as const, signal: control.signal };

  try {
    const inicio = await fetch(base + "/api/sesion/", opciones);
    if (!inicio.ok)
      throw new ErrorSolicitud(
        "No fue posible iniciar la sesión. Vuelve a intentarlo.",
      );
    const { csrfToken } = await inicio.json();

    const formulario = new FormData();
    formulario.append("image", imagen);
    formulario.append("observed_on", datos.fecha);
    formulario.append("instrument", datos.instrumento.trim());
    formulario.append("source", datos.procedencia.trim());
    if (datos.conservar) formulario.append("retain_input", "on");

    const headers: Record<string, string> = { "X-CSRFToken": csrfToken };
    if (Capacitor.isNativePlatform()) headers.Origin = window.location.origin;
    const respuesta = await fetch(base + "/api/solicitudes/", {
      ...opciones,
      method: "POST",
      body: formulario,
      headers,
    });
    if (respuesta.status === 400) {
      const { errors } = await respuesta.json();
      const campos = Object.values(errors) as { message: string }[][];
      throw new ErrorSolicitud(
        campos
          .flat()
          .map((error) => error.message)
          .join(" "),
        "Revisa la información",
      );
    }
    if (respuesta.status === 403)
      throw new ErrorSolicitud(
        "La sesión no es válida. Vuelve a enviar la solicitud.",
        "Sesión vencida",
      );
    if (!respuesta.ok)
      throw new ErrorSolicitud(
        "El servidor no pudo procesar la solicitud. Inténtalo más tarde.",
      );
    return await respuesta.json();
  } catch (error) {
    if (error instanceof ErrorSolicitud) throw error;
    if (control.signal.aborted)
      throw new ErrorSolicitud(
        "Pasó un minuto sin recibir el resultado. El servidor podría seguir procesando la imagen.",
        "Tiempo de espera agotado",
      );
    throw new ErrorSolicitud(
      "Revisa tu conexión a internet y vuelve a intentarlo.",
    );
  } finally {
    window.clearTimeout(limite);
  }
}

export async function consultar(id: string, signal: AbortSignal): Promise<Resultado> {
  if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) {
    throw new ErrorSolicitud("Revisa el enlace de la solicitud.", "Enlace incorrecto");
  }
  const respuesta = await fetch(servidor() + "/api/solicitudes/" + id + "/", {
    credentials: "include",
    signal: AbortSignal.any([signal, AbortSignal.timeout(60000)]),
  });
  if (!respuesta.ok) {
    throw new ErrorSolicitud(
      "Abre el enlace desde la sesión en la que enviaste la imagen.",
      "Resultado no disponible",
    );
  }
  return respuesta.json();
}
