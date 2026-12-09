import { obtenerUsuarioPorCorreo } from "./api.js";
import { mostrarError, mostrarExito } from "./alertas.js";
import { guardarSesion } from "./session.js";

const formulario = document.getElementById("loginForm");
const correoElectronico = document.getElementById("loginEmail");
const contrasena = document.getElementById("loginContrasena");


formulario.addEventListener("submit", async function (event) {
    event.preventDefault();

    const correoUsuario = correoElectronico.value.trim();
    const contrasenaUsuario = contrasena.value;

    if (correoUsuario === "" || contrasenaUsuario === "") {
        mostrarError("Debes ingresar tu correo y tu contraseña.");
        return;
    }

    try {
        const usuario = await obtenerUsuarioPorCorreo(correoUsuario);

        if (!usuario || usuario.password !== contrasenaUsuario) {
            mostrarError("Correo o contraseña incorrectos.");
            return;
        }

        guardarSesion(usuario);
        mostrarExito(`Bienvenido(a), ${usuario.name}.`);
        formulario.reset();

    } catch {
        mostrarError("No fue posible iniciar sesión. Inténtalo nuevamente.");
    }
});