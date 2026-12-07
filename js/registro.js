import { obtener, obtenerUsuarioPorCorreo } from "./api.js";
import { mostrarError } from "./alertas.js";

const formulario = document.getElementById("registroForm");
const nombre = document.getElementById("exampleInputNombre");
const documento = document.getElementById("exampleInputDocumento");
const fechaNacimiento = document.getElementById("exampleInputFecha");
const correoElectronico = document.getElementById("exampleInputEmail");
const telefono = document.getElementById("exampleInputTelefono");
const contrasena = document.getElementById("exampleInputContrasena");


documento.addEventListener("input", function () {
    documento.value = documento.value.replace(/[^0-9]/g, "");
});

telefono.addEventListener("input", function () {
    telefono.value = telefono.value.replace(/[^0-9]/g, "");
});

formulario.addEventListener("submit", async function (event) {
    event.preventDefault();

    const nombreUsuario = nombre.value.trim();
    const documentoUsuario = documento.value.trim();
    const fechaUsuario = fechaNacimiento.value;
    const correoUsuario = correoElectronico.value.trim();
    const telefonoUsuario = telefono.value.trim();
    const contrasenaUsuario = contrasena.value;

    if (nombreUsuario === "") {
        mostrarError("Debes ingresar tu nombre.");
        return;
    }

    try {
        const usuarioExistente = await obtenerUsuarioPorCorreo(correoUsuario);

        if (usuarioExistente) {
            mostrarError("El correo electrónico ya está registrado.");
            return;
        }

        const documentosExistentes = await obtener(`users?document=${encodeURIComponent(documentoUsuario)}`);

        if (documentosExistentes.length > 0) {
            mostrarError("El documento de identidad ya está registrado.");
            return;
        }

        formulario.reset();

    } catch {
        mostrarError("No fue posible validar los datos. Inténtalo nuevamente.");
    }
});