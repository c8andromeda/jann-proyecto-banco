import { obtenerUsuarioPorCorreo } from "./api.js";
import { mostrarError, mostrarExito } from "./alertas.js";
import { guardarSesion, obtenerSesion } from "./session.js";

const formulario = document.getElementById("loginForm");
const correoElectronico = document.getElementById("loginEmail");
const contrasena = document.getElementById("loginContrasena");
const btnIngresar = formulario.querySelector('button[type="submit"]');
const RUTA_DASHBOARD = "pages/dashboard.html";


// Si ya hay una sesión activa, no tiene sentido mostrar el login.
if (obtenerSesion()) {
    window.location.replace(RUTA_DASHBOARD);
}


formulario.addEventListener("submit", async function (event) {
    event.preventDefault();

    const correoUsuario = correoElectronico.value.trim();
    const contrasenaUsuario = contrasena.value;

    if (correoUsuario === "" || contrasenaUsuario === "") {
        mostrarError("Debes ingresar tu correo y tu contraseña.");
        return;
    }

    btnIngresar.disabled = true;

    try {
        const usuario = await obtenerUsuarioPorCorreo(correoUsuario);

        if (!usuario || usuario.password !== contrasenaUsuario) {
            mostrarError("Correo o contraseña incorrectos.");
            return;
        }

        guardarSesion(usuario);
        await mostrarExito(`Bienvenido(a), ${usuario.name}.`);
        window.location.replace(RUTA_DASHBOARD);

    } catch {
        mostrarError("No fue posible iniciar sesión. Inténtalo nuevamente.");
    } finally {
        btnIngresar.disabled = false;
    }
});