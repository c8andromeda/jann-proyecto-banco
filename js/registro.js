import { crear, obtenerUsuarioPorCorreo, obtenerUsuarioPorDocumento } from "./api.js";
import { calcularEdad } from "./utils.js";
import { mostrarError, mostrarExito } from "./alertas.js";

const formulario = document.getElementById("registroForm");
const nombre = document.getElementById("exampleInputNombre");
const documento = document.getElementById("exampleInputDocumento");
const fechaNacimiento = document.getElementById("exampleInputFecha");
const correoElectronico = document.getElementById("exampleInputEmail");
const telefono = document.getElementById("exampleInputTelefono");
const contrasena = document.getElementById("exampleInputContrasena");
const btnRegistrar = formulario.querySelector('button[type="submit"]');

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
  const edadUsuario = calcularEdad(fechaUsuario);

  if (nombreUsuario === "") {
    mostrarError("Debes ingresar tu nombre.");
    return;
  }

  if (edadUsuario < 0 || isNaN(edadUsuario)) {
    mostrarError("Debes ingresar una fecha de nacimiento válida.");
    return;
  }

  if (edadUsuario < 18) {
    mostrarError(
      "Debes ser mayor de edad para registrarte. Por favor, acércate a la oficina más cercana para recibir asesoría.",
    );
    return;
  }

  btnRegistrar.disabled = true;

  try {
    const usuarioExistente = await obtenerUsuarioPorCorreo(correoUsuario);

    if (usuarioExistente) {
      mostrarError("El correo electrónico ya está registrado.");
      return;
    }

    const usuarioPorDocumento = await obtenerUsuarioPorDocumento(documentoUsuario);

    if (usuarioPorDocumento) {
      mostrarError("El documento de identidad ya está registrado.");
      return;
    }

    // Creamos un objeto con los datos del nuevo usuario.
    const nuevoUsuario = {
      name: nombreUsuario,
      document: documentoUsuario,
      birthDate: fechaUsuario,
      email: correoUsuario,
      phone: telefonoUsuario,
      password: contrasenaUsuario,
      role: "client",
      createdAt: new Date().toISOString(),
    };

    await crear("users", nuevoUsuario);
    await mostrarExito(
      "Tu registro se realizó correctamente. Al pulsar Aceptar, serás redirigido a la página de inicio de sesión.",
    );
    formulario.reset();
    window.location.href = "../login.html";
  } catch (error) {
    console.error(error);
    mostrarError("No fue posible completar el registro. Inténtalo nuevamente.");
  } finally {
    btnRegistrar.disabled = false;
  }
});
