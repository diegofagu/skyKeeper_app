import { IonButton, IonIcon } from "@ionic/react";
import {
  arrowForwardOutline,
  cloudUploadOutline,
  checkmarkCircle,
  informationCircleOutline,
} from "ionicons/icons";
import { useEffect, useRef, useState } from "react";
import ejemplo from "../../ejemplos/ZTF19abkexhe.png";
import { clases, type Observacion, type Resultado } from "./api";

export function Inicio({ comenzar }: { comenzar: () => void }) {
  return (
    <>
      <section className="hero">
        <div className="orbit" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <small>Observaciones ZTF</small>
        <h1>Clasifica tus imágenes astronómicas</h1>
        <p>Analiza una observación y consulta qué clase le asigna el modelo.</p>
        <IonButton onClick={comenzar}>
          Clasificar una imagen{" "}
          <IonIcon icon={arrowForwardOutline} slot="end" />
        </IonButton>
      </section>
      <div className="pasos">
        <h2>Así funciona</h2>
        <ol>
          {[
            [
              "Selecciona la imagen",
              "Usa un montaje ZTF o prueba con nuestro ejemplo.",
            ],
            [
              "Revisa los datos",
              "Comprueba la imagen y los datos que quieras incluir.",
            ],
            [
              "Consulta el resultado",
              "Compara las puntuaciones de las cinco clases.",
            ],
          ].map(([titulo, texto]) => (
            <li key={titulo}>
              <div>
                <strong>{titulo}</strong>
                <p>{texto}</p>
              </div>
            </li>
          ))}
        </ol>
        <Aviso />
      </div>
    </>
  );
}

function Aviso() {
  return (
    <aside>
      <IonIcon icon={informationCircleOutline} />
      <span>
        La clasificación es preliminar. Una puntuación alta no reemplaza la
        revisión científica.
      </span>
    </aside>
  );
}

export function Guia() {
  return (
    <>
      <small>Guía de clasificación</small>
      <h1>Clases y limitaciones</h1>
      <p>
        El modelo compara los tres paneles de una observación y asigna una
        puntuación a cada clase.
      </p>
      <section>
        {Object.entries(clases).map(([sigla, nombre]) => (
          <div className="fila" key={sigla}>
            <b>{sigla}</b>
            <span>{nombre}</span>
          </div>
        ))}
      </section>
      <div className="explicacion">
        <h2>¿Cómo interpreto el resultado?</h2>
        <p>
          La clase con mayor puntuación es la que propone el modelo. Si dos
          valores son similares, conviene revisar con especial atención las
          imágenes originales.
        </p>
        <p>
          Un resultado Bogus puede corresponder a un defecto de la imagen que se
          parece a un objeto astronómico.
        </p>
        <Aviso />
      </div>
    </>
  );
}

function VistaPrevia({ imagen }: { imagen: File }) {
  const [url, mostrar] = useState("");
  useEffect(() => {
    const direccion = URL.createObjectURL(imagen);
    mostrar(direccion);
    return () => URL.revokeObjectURL(direccion);
  }, [imagen]);
  return (
    <figure>
      {url && <img src={url} alt="Vista previa del montaje seleccionado" />}
      <figcaption>
        {imagen.name} · {Math.ceil(imagen.size / 1024)} KiB
      </figcaption>
    </figure>
  );
}

interface Datos {
  imagen: File | null;
  datos: Observacion;
}

interface Formulario extends Datos {
  seleccionar: (archivo: File | null) => void;
  actualizar: (datos: Observacion) => void;
  continuar: () => void;
}

export function Carga({
  imagen,
  datos,
  seleccionar,
  actualizar,
  continuar,
}: Formulario) {
  const entrada = useRef<HTMLInputElement>(null);
  const [error, avisar] = useState("");
  const [ocupado, esperar] = useState(false);
  const hoy = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Santiago",
  }).format(new Date());

  async function validar(archivo: File) {
    seleccionar(null);
    avisar("");
    if (!/\.png$/i.test(archivo.name))
      return avisar("Selecciona un montaje ZTF en formato PNG.");
    if (archivo.size > 5 * 1024 * 1024)
      return avisar("La imagen no debe superar 5 MiB.");
    esperar(true);
    try {
      const cabecera = new Uint8Array(await archivo.slice(0, 8).arrayBuffer());
      if (cabecera.join(",") !== "137,80,78,71,13,10,26,10") throw Error();
      const imagen = await createImageBitmap(archivo);
      const { width, height } = imagen;
      imagen.close();
      if (
        width < 165 ||
        width > 225 ||
        (width - 36) % 3 !== 0 ||
        height < 96 ||
        height > 111
      ) {
        return avisar(
          "El tamaño no corresponde a un montaje ZTF de tres paneles. Revisa el ejemplo.",
        );
      }
      seleccionar(archivo);
    } catch {
      avisar("No pudimos leer el PNG. Selecciona otro archivo.");
    } finally {
      esperar(false);
    }
  }

  async function cargarEjemplo() {
    esperar(true);
    try {
      const respuesta = await fetch(ejemplo);
      if (!respuesta.ok) throw Error();
      await validar(
        new File([await respuesta.blob()], "ZTF19abkexhe.png", {
          type: "image/png",
        }),
      );
    } catch {
      avisar(
        "No se pudo abrir el ejemplo. Puedes seleccionar un archivo de tu equipo.",
      );
    } finally {
      esperar(false);
    }
  }

  return (
    <>
      <small>Paso 1 de 3 · Selección</small>
      <h1>Cargar una imagen</h1>
      <section>
        <strong>Montaje astronómico ZTF</strong>
        <p>
          Selecciona un PNG de hasta 5 MiB con las vistas Science, Reference y
          Difference en escala de grises.
        </p>
        {imagen && <VistaPrevia imagen={imagen} />}
        <input
          hidden
          ref={entrada}
          type="file"
          accept=".png,image/png"
          onChange={(e) => {
            const archivo = e.target.files?.[0];
            e.target.value = "";
            if (archivo) void validar(archivo);
          }}
        />
        <IonButton
          expand="block"
          disabled={ocupado}
          fill="outline"
          onClick={() => entrada.current?.click()}
        >
          <IonIcon slot="start" icon={cloudUploadOutline} />
          {imagen ? "Cambiar imagen" : "Seleccionar archivo"}
        </IonButton>
        <button className="ejemplo" disabled={ocupado} onClick={cargarEjemplo}>
          Usar imagen de ejemplo
        </button>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </section>
      <div className="datos">
        <h2>Datos opcionales</h2>
        <label>
          Fecha de observación
          <input
            type="date"
            max={hoy}
            value={datos.fecha}
            onChange={(e) => actualizar({ ...datos, fecha: e.target.value })}
          />
        </label>
        {datos.fecha > hoy && (
          <p className="error" role="alert">
            La fecha de observación no puede estar en el futuro.
          </p>
        )}
        <label>
          Instrumento
          <input
            placeholder="Ej. Cámara ZTF"
            maxLength={150}
            value={datos.instrumento}
            onChange={(e) =>
              actualizar({ ...datos, instrumento: e.target.value })
            }
          />
        </label>
        <label>
          Procedencia
          <input
            placeholder="Ej. Archivo ZTF"
            maxLength={150}
            value={datos.procedencia}
            onChange={(e) =>
              actualizar({ ...datos, procedencia: e.target.value })
            }
          />
        </label>
        <label className="permiso">
          <input
            type="checkbox"
            checked={datos.conservar}
            onChange={(e) =>
              actualizar({ ...datos, conservar: e.target.checked })
            }
          />
          Autorizo conservar la imagen y los datos junto con el resultado.
        </label>
        <IonButton
          expand="block"
          disabled={!imagen || ocupado || datos.fecha > hoy}
          onClick={continuar}
        >
          Revisar información
        </IonButton>
      </div>
    </>
  );
}

export function Revision({
  imagen,
  datos,
  enviar,
}: Datos & { enviar: () => void }) {
  return (
    <>
      <small>Paso 2 de 3 · Revisión</small>
      <h1>Revisar la información</h1>
      <p>Comprueba los datos antes de enviarlos al servidor.</p>
      <section>
        {imagen && <VistaPrevia imagen={imagen} />}
        <dl>
          <dt>Fecha de observación</dt>
          <dd>
            {datos.fecha
              ? datos.fecha.split("-").reverse().join("/")
              : "No indicada"}
          </dd>
          <dt>Instrumento</dt>
          <dd>{datos.instrumento.trim() || "No indicado"}</dd>
          <dt>Procedencia</dt>
          <dd>{datos.procedencia.trim() || "No indicada"}</dd>
        </dl>
      </section>
      <div className="confirmacion">
        <aside>
          {datos.conservar
            ? "Se guardarán la imagen, los datos y el resultado."
            : "Solo se guardará el resultado de la solicitud. La imagen y los datos opcionales no se conservarán."}
        </aside>
        <IonButton expand="block" onClick={enviar}>
          Enviar a clasificar
        </IonButton>
      </div>
    </>
  );
}

function porcentaje(valor: number) {
  if (valor > 0 && valor < 0.0001) return "< 0,01 %";
  return valor.toLocaleString("es-CL", {
    style: "percent",
    maximumFractionDigits: 2,
  });
}

export function Consulta({
  resultado,
  nueva,
}: {
  resultado: Resultado;
  nueva: () => void;
}) {
  const clase = resultado.predicted_class;
  if (!clase) return null;
  return (
    <>
      <small>Paso 3 de 3 · Consulta</small>
      <h1>Resultado</h1>
      <div className="resumen">
        <section className="prediccion">
          <small>
            <IonIcon icon={checkmarkCircle} /> Clase estimada
          </small>
          <h2>
            {clase} <span>{porcentaje(resultado.scores[clase])}</span>
          </h2>
          <p>{clases[clase]}</p>
        </section>
      </div>
      <section>
        <h2>Puntuaciones por clase</h2>
        {Object.entries(resultado.scores).map(([nombre, valor]) => (
          <div
            className={nombre === clase ? "mayor barra" : "barra"}
            key={nombre}
          >
            <strong>
              {nombre}
              <span>{porcentaje(valor)}</span>
            </strong>
            <progress max={1} value={valor} aria-label={nombre} />
          </div>
        ))}
      </section>
      <Aviso />
      <details>
        <summary>Datos de la solicitud</summary>
        <dl>
          <dt>Identificador</dt>
          <dd>{resultado.request_id}</dd>
          <dt>Modelo</dt>
          <dd>{resultado.model_version}</dd>
          <dt>Tiempo de procesamiento</dt>
          <dd>{resultado.elapsed_ms} ms</dd>
        </dl>
      </details>
      <IonButton expand="block" onClick={nueva}>
        Clasificar otra imagen
      </IonButton>
    </>
  );
}
