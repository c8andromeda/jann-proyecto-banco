import { obtenerUsuarioPorCorreo } from "./api.js";
import { mostrarError, mostrarExito } from "./alertas.js";
import { guardarSesion } from "./session.js";

const formulario = document.getElementById("loginForm");
const correoElectronico = document.getElementById("loginEmail");
const contrasena = document.getElementById("loginContrasena");
