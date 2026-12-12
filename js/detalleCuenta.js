import { obtenerCuentaPorId } from "./api.js";
import { obtenerSesion } from "./session.js";
import { formatearMoneda, validarCuenta } from "./utils.js";

const contenedorDetalle = document.getElementById("contenedorDetalle");
const tipoCuenta = document.getElementById("tipoCuenta");
const estadoCuenta = document.getElementById("estadoCuenta");
const numeroCuenta = document.getElementById("numeroCuenta");
const textoSaldo = document.getElementById("textoSaldo");
const saldoCuenta = document.getElementById("saldoCuenta");
const contenedorError = document.getElementById("contenedorError");
const mensajeError = document.getElementById("mensajeError");

const usuario = obtenerSesion();
const parametros = new URLSearchParams(window.location.search);
const idCuenta = parametros.get("id");

function mostrarErrorDetalle(mensaje) {
    mensajeError.textContent = mensaje;
    contenedorDetalle.classList.add("d-none");
    contenedorError.classList.remove("d-none");
}

function mostrarDetalleCuenta(cuenta) {
    if (cuenta.type === "savings") {
        tipoCuenta.textContent = "Cuenta de Ahorros";
    } else {
        tipoCuenta.textContent = "Cuenta Corriente";
    }

    numeroCuenta.textContent = cuenta.number;
    saldoCuenta.textContent = `${formatearMoneda(cuenta.balance)} COP`;

    if (cuenta.status === "active") {
        estadoCuenta.textContent = "Activa";
        estadoCuenta.className = "badge rounded-pill bg-success-subtle text-success";
        textoSaldo.textContent = "Saldo disponible";
    } else if (cuenta.status === "blocked") {
        estadoCuenta.textContent = "Bloqueada";
        estadoCuenta.className = "badge rounded-pill bg-danger-subtle text-danger";
        textoSaldo.textContent = "Saldo retenido";
    }

    contenedorDetalle.classList.remove("d-none");
}

async function cargarDetalleCuenta() {
    if (!usuario || usuario.id == null) {
        return;
    }

    if (!idCuenta) {
        mostrarErrorDetalle("Cuenta no encontrada");
        return;
    }

    try {
        const cuenta = await obtenerCuentaPorId(idCuenta);

        if (!validarCuenta(cuenta)) {
            mostrarErrorDetalle("La cuenta contiene datos inválidos.");
            return;
        }

        if (String(cuenta.userId) !== String(usuario.id)) {
            window.location.replace("./cuentas.html");
            return;
        }

        mostrarDetalleCuenta(cuenta);

    } catch (error) {
        console.error("Error al cargar la cuenta:", error);

        if (error.message.includes("Error HTTP: 404")) {
            mostrarErrorDetalle("Cuenta no encontrada");
        } else {
            mostrarErrorDetalle("No se pudo cargar la cuenta. Inténtalo nuevamente más tarde.");
        }
    }
}

cargarDetalleCuenta();