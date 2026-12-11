import { obtener } from "./api.js";
import { obtenerSesion } from "./session.js";
import { mostrarError } from "./alertas.js";

const nombre = document.getElementById("perfilNombre");
const documento = document.getElementById("perfilDocumento");
const correo = document.getElementById("perfilEmail");
const telefono = document.getElementById("perfilTelefono");
const fecha = document.getElementById("perfilFecha");