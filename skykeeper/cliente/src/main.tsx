import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  IonApp,
  IonPage,
  IonContent,
  IonSpinner,
  IonButton,
  IonIcon,
  setupIonicReact,
} from "@ionic/react";
import { planetOutline, alertCircleOutline } from "ionicons/icons";
import "@ionic/react/css/core.css";
import "@ionic/react/css/structure.css";
import "./estilos.css";
import { consultar, clasificar, ErrorSolicitud, type Resultado } from "./api";
import { Inicio, Carga, Revision, Consulta, Guia } from "./Pantallas";

setupIonicReact({ mode: "ios" });

type Paso = "inicio" | "carga" | "revision" | "espera" | "resultado" | "error";
const inicial = {
  fecha: "",
  instrumento: "",
  procedencia: "",
  conservar: false,
};

const solicitud = new URLSearchParams(window.location.search).get("resultado");

function SkyKeeper() {
  const [paso, ir] = useState<Paso>(solicitud ? "espera" : "inicio");
  const [guia, mostrarGuia] = useState(false);
  const [imagen, seleccionar] = useState<File | null>(null);
  const [datos, actualizar] = useState(inicial);
  const [resultado, guardar] = useState<Resultado | null>(null);
  const [error, informar] = useState<ErrorSolicitud | null>(null);
  const contenido = useRef<HTMLIonContentElement>(null);
  const enviando = useRef(false);

  useEffect(() => {
    void contenido.current?.scrollToTop(0);
    document.querySelector("h1")?.setAttribute("tabindex", "-1");
    document.querySelector("h1")?.focus({ preventScroll: true });
  }, [paso, guia]);

  function presentar(respuesta: Resultado) {
    if (respuesta.status !== "completed" || !respuesta.predicted_class) {
      const noDisponible =
        respuesta.status === "unavailable" ||
        respuesta.error_code === "model_load_failed";
      throw new ErrorSolicitud(
        respuesta.message || "No recibimos una clasificación completa.",
        noDisponible
          ? "Modelo no disponible"
          : "No se pudo clasificar la imagen",
      );
    }
    guardar(respuesta);
    seleccionar(null);
    actualizar(inicial);
    ir("resultado");
  }

  useEffect(() => {
    if (!solicitud) return;
    const control = new AbortController();
    consultar(solicitud, control.signal)
      .then(presentar)
      .catch((fallo) => {
        if (control.signal.aborted) return;
        informar(fallo instanceof ErrorSolicitud ? fallo : new ErrorSolicitud("Revisa tu conexión."));
        ir("error");
      });
    window.history.replaceState(null, "", window.location.pathname);
    return () => control.abort();
  }, []);

  function reiniciar(destino: "inicio" | "carga") {
    seleccionar(null);
    actualizar(inicial);
    guardar(null);
    informar(null);
    ir(destino);
  }

  function volver() {
    if (guia) mostrarGuia(false);
    else if (paso === "revision" || paso === "error") ir("carga");
    else reiniciar("inicio");
  }

  // Evita envíos duplicados y muestra el resultado solo si el modelo terminó de clasificar.
  async function enviar() {
    if (!imagen || enviando.current) return;
    enviando.current = true;
    ir("espera");
    try {
      const respuesta = await clasificar(imagen, datos);
      presentar(respuesta);
    } catch (fallo) {
      informar(
        fallo instanceof ErrorSolicitud
          ? fallo
          : new ErrorSolicitud("Inténtalo nuevamente."),
      );
      ir("error");
    } finally {
      enviando.current = false;
    }
  }

  return (
    <IonApp>
      <IonPage>
        <IonContent ref={contenido}>
          <main className={guia ? "ayuda" : paso}>
            <header>
              <div className="marca">
                <IonIcon icon={planetOutline} />
                SkyKeeper
              </div>
              {paso !== "espera" && (guia || paso !== "inicio") && (
                <button onClick={volver}>
                  {guia || paso === "revision" || paso === "error"
                    ? "Volver"
                    : "Inicio"}
                </button>
              )}
            </header>
            {guia ? (
              <Guia />
            ) : (
              <>
                {paso === "inicio" && <Inicio comenzar={() => ir("carga")} />}
                {paso === "carga" && (
                  <Carga
                    {...{ imagen, datos, seleccionar, actualizar }}
                    continuar={() => ir("revision")}
                  />
                )}
                {paso === "revision" && (
                  <Revision {...{ imagen, datos, enviar }} />
                )}
                {paso === "espera" && (
                  <section className="estado" role="status">
                    <IonSpinner name="crescent" />
                    <h1>Consultando el modelo</h1>
                    <p>
                      Estamos consultando el modelo. La espera puede durar hasta
                      un minuto.
                    </p>
                  </section>
                )}
                {paso === "resultado" && resultado && (
                  <Consulta
                    resultado={resultado}
                    nueva={() => reiniciar("carga")}
                  />
                )}
                {paso === "error" && error && (
                  <section className="estado" role="alert">
                    <IonIcon icon={alertCircleOutline} />
                    <h1>{error.titulo}</h1>
                    <p>{error.message}</p>
                    <IonButton expand="block" onClick={volver}>
                      Volver a la carga
                    </IonButton>
                  </section>
                )}
                {(paso === "inicio" || paso === "resultado") && (
                  <button className="guia" onClick={() => mostrarGuia(true)}>
                    Conocer las clases del modelo
                  </button>
                )}
              </>
            )}
          </main>
        </IonContent>
      </IonPage>
    </IonApp>
  );
}

createRoot(document.getElementById("root")!).render(<SkyKeeper />);
