import { obtenerSesion } from "./session.js";


// Si nadie ha iniciado sesión, envía a la persona al login.
if (!obtenerSesion()) {
    window.location.replace(new URL("../login.html", import.meta.url));
}