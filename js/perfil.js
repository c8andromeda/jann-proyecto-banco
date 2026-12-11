import { obtener } from "./api.js";
import { obtenerSesion } from "./session.js";
import { mostrarError } from "./alertas.js";

const nombre = document.getElementById("perfilNombre");
const documento = document.getElementById("perfilDocumento");
const correo = document.getElementById("perfilEmail");
const telefono = document.getElementById("perfilTelefono");
const fecha = document.getElementById("perfilFecha");

// Pide a JSON Server los datos del usuario que inició sesión y los muestra en el formulario.
async function cargarPerfil() {
    const sesion = obtenerSesion();

    if (!sesion) {
        return;
    }

    try {
        const usuario = await obtener(`users/${sesion.id}`);

        nombre.value = usuario.name;
        documento.value = usuario.document;
        correo.value = usuario.email;
        telefono.value = usuario.phone;
        fecha.value = usuario.birthDate;

    } catch {
        mostrarError("No fue posible cargar tus datos. Inténtalo nuevamente.");
    }
}

cargarPerfil();