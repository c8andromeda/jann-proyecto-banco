import { obtener, actualizar, obtenerUsuarioPorCorreo } from "./api.js";
import { obtenerSesion, actualizarSesion } from "./session.js";
import { mostrarError, mostrarExito } from "./alertas.js";
import { calcularEdad } from "./utils.js";


const nombre = document.getElementById("perfilNombre");
const documento = document.getElementById("perfilDocumento");
const correo = document.getElementById("perfilEmail");
const telefono = document.getElementById("perfilTelefono");
const fecha = document.getElementById("perfilFecha");
const formulario = document.getElementById("perfilForm");
const btnCancelar = document.getElementById("btnCancelar");
const btnGuardar = document.getElementById("btnGuardar");
const camposEditables = [nombre, correo, telefono, fecha];
const contrasenaActual = document.getElementById("contrasenaActual");
const contrasenaNueva = document.getElementById("contrasenaNueva");
const contrasenaConfirmar = document.getElementById("contrasenaConfirmar");
const verActual = document.getElementById("verActual");
const verNueva = document.getElementById("verNueva");
const verConfirmar = document.getElementById("verConfirmar");
const formularioContrasena = document.getElementById("contrasenaForm");
const btnActualizarContrasena = document.getElementById("btnActualizarContrasena");
const camposContrasena = [contrasenaActual, contrasenaNueva, contrasenaConfirmar];

// Marca un campo en rojo y muestra el mensaje de error debajo de él.
function mostrarErrorCampo(campo, mensaje) {
    campo.classList.add("is-invalid");
    campo.parentElement.querySelector(".invalid-feedback").textContent = mensaje;
}

// Quita los errores de los campos que recibe.
function limpiarErrores(campos) {
    campos.forEach(function (campo) {
        campo.classList.remove("is-invalid");
        campo.parentElement.querySelector(".invalid-feedback").textContent = "";
    });
}

// Muestra u oculta la contraseña de un campo y cambia el ícono del botón.
function alternarVisibilidad(campo, boton) {
    if (campo.type === "password") {
        campo.type = "text";
        boton.innerHTML = '<i class="bi bi-eye-slash"></i>';
    } else {
        campo.type = "password";
        boton.innerHTML = '<i class="bi bi-eye"></i>';
    }
}

// Pide a JSON Server los datos del usuario que inició sesión y los muestra en el formulario.
async function cargarPerfil() {
    const sesion = obtenerSesion();

    if (!sesion) {
        return;
    }

    try {
        const usuario = await obtener(`users/${encodeURIComponent(sesion.id)}`);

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

// Guarda los cambios del perfil. El documento no se envía, así no se puede modificar.
formulario.addEventListener("submit", async function (event) {
    event.preventDefault();

    const sesion = obtenerSesion();
    if (!sesion) {
        return;
    }

    const datosNuevos = {
        name: nombre.value.trim(),
        email: correo.value.trim(),
        phone: telefono.value.trim(),
        birthDate: fecha.value
    };
    limpiarErrores(camposEditables);

    let hayErrores = false;

    if (datosNuevos.name.length < 3) {
        mostrarErrorCampo(nombre, "Escribe tu nombre completo.");
        hayErrores = true;
    }

    if (datosNuevos.email === "") {
        mostrarErrorCampo(correo, "El correo es obligatorio.");
        hayErrores = true;
    } else if (!datosNuevos.email.includes("@") || !datosNuevos.email.includes(".")) {
        mostrarErrorCampo(correo, "Escribe un correo electrónico válido.");
        hayErrores = true;
    }

    if (!/^3\d{9}$/.test(datosNuevos.phone)) {
        mostrarErrorCampo(telefono, "El teléfono debe tener 10 números y empezar por 3.");
        hayErrores = true;
    }

    const edad = calcularEdad(datosNuevos.birthDate);

    if (isNaN(edad) || edad < 0) {
        mostrarErrorCampo(fecha, "Ingresa una fecha de nacimiento válida.");
        hayErrores = true;
    } else if (edad < 18) {
        mostrarErrorCampo(fecha, "Debes ser mayor de 18 años.");
        hayErrores = true;
    }

    if (hayErrores) {
        return;
    }

    btnGuardar.disabled = true;

    try {
        const usuarioConEseCorreo = await obtenerUsuarioPorCorreo(datosNuevos.email);

        if (usuarioConEseCorreo && String(usuarioConEseCorreo.id) !== String(sesion.id)) {
            mostrarErrorCampo(correo, "Este correo ya lo tiene otro usuario.");
            return;
        }

        await actualizar("users", encodeURIComponent(sesion.id), datosNuevos);
        actualizarSesion(datosNuevos);
        mostrarExito("Tus datos se actualizaron correctamente.");

    } catch {
        mostrarError("No fue posible guardar tus cambios. Inténtalo nuevamente.");
    } finally {
        btnGuardar.disabled = false;
    }
});

// Descarta los cambios y vuelve a mostrar los datos guardados.
btnCancelar.addEventListener("click", function () {
    limpiarErrores(camposEditables);
    cargarPerfil();
});

// Botones para mostrar u ocultar cada contraseña.
verActual.addEventListener("click", function () {
    alternarVisibilidad(contrasenaActual, verActual);
});

verNueva.addEventListener("click", function () {
    alternarVisibilidad(contrasenaNueva, verNueva);
});

verConfirmar.addEventListener("click", function () {
    alternarVisibilidad(contrasenaConfirmar, verConfirmar);
});

// Cambia la contraseña: valida la actual, que la nueva coincida y que sea distinta.
formularioContrasena.addEventListener("submit", async function (event) {
    event.preventDefault();

    const sesion = obtenerSesion();
    if (!sesion) {
        return;
    }
    const actual = contrasenaActual.value;
    const nueva = contrasenaNueva.value;
    const confirmar = contrasenaConfirmar.value;

    limpiarErrores(camposContrasena);

    let hayErrores = false;

    if (actual === "") {
        mostrarErrorCampo(contrasenaActual, "Escribe tu contraseña actual.");
        hayErrores = true;
    }

    if (nueva.length < 8) {
        mostrarErrorCampo(contrasenaNueva, "La nueva contraseña debe tener mínimo 8 caracteres.");
        hayErrores = true;
    } else if (nueva === actual) {
        mostrarErrorCampo(contrasenaNueva, "La nueva contraseña debe ser distinta de la actual.");
        hayErrores = true;
    }

    if (confirmar !== nueva) {
        mostrarErrorCampo(contrasenaConfirmar, "Las contraseñas no coinciden.");
        hayErrores = true;
    }

     if (hayErrores) {
        return;
    }

    btnActualizarContrasena.disabled = true;

    try {
        const usuario = await obtener(`users/${encodeURIComponent(sesion.id)}`);

        if (usuario.password !== actual) {
            mostrarErrorCampo(contrasenaActual, "La contraseña actual no es correcta.");
            return;
        }

        await actualizar("users", encodeURIComponent(sesion.id), { password: nueva });
        formularioContrasena.reset();
        mostrarExito("Tu contraseña se actualizó correctamente.");

    } catch {
        mostrarError("No fue posible cambiar tu contraseña. Inténtalo nuevamente.");
    } finally {
        btnActualizarContrasena.disabled = false;
    }
});