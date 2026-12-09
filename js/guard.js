import { obtenerSesion } from "./session.js";


// Envía a la persona al login si nadie ha iniciado sesión.
function revisarSesion() {
    if (!obtenerSesion()) {
        window.location.replace(new URL("../login.html", import.meta.url));
    }
}

revisarSesion();

// Si la página se muestra desde la memoria del navegador (botón "atrás"), se revisa otra vez.
window.addEventListener("pageshow", function (event) {
    if (event.persisted) {
        revisarSesion();
    }
});