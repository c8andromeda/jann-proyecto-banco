import { obtenerCuentaPorId, obtenerMovimientosCuenta } from "./api.js";
import { obtenerSesion } from "./session.js";
import { formatearMoneda, validarCuenta, formatearFecha } from "./utils.js";

const contenedorDetalle = document.getElementById("contenedorDetalle");
const tipoCuenta = document.getElementById("tipoCuenta");
const estadoCuenta = document.getElementById("estadoCuenta");
const numeroCuenta = document.getElementById("numeroCuenta");
const textoSaldo = document.getElementById("textoSaldo");
const saldoCuenta = document.getElementById("saldoCuenta");
const contenedorError = document.getElementById("contenedorError");
const mensajeError = document.getElementById("mensajeError");
const contenedorMovimientos = document.getElementById("contenedorMovimientos");
const tablaMovimientos = document.getElementById("tablaMovimientos");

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

function obtenerNombreMovimiento(movimiento) {
    if (movimiento.type === "deposit") {
        return "Depósito";
    }

    if (movimiento.type === "withdrawal" || movimiento.type === "retiro") {
        return "Retiro";
    }

    if (movimiento.type === "transfer" || movimiento.type === "transferencia") {
        if (movimiento.tipoMovimiento === "ingreso") {
            return "Transferencia recibida";
        } else {
            return "Transferencia enviada";
        }
    }

    return "Desconocido";
}

function mostrarMovimientos(movimientos) {
    tablaMovimientos.innerHTML = "";

    if (movimientos.length === 0) {
        tablaMovimientos.innerHTML = `
        <tr>
            <td colspan="4" class="text-center text-danger py-4">
                Sin movimientos
            </td>
        </tr>
    `;

        contenedorMovimientos.classList.remove("d-none");
        return;
    }

    for (const movimiento of movimientos) {
        const fila = document.createElement("tr");

        fila.innerHTML = `
            <td></td>
            <td></td>
            <td></td>
            <td class="text-end"></td>
        `;

        fila.cells[0].textContent = formatearFecha(movimiento.date);
        fila.cells[1].textContent = obtenerNombreMovimiento(movimiento);
        fila.cells[2].textContent = movimiento.description;
        const monto = formatearMoneda(movimiento.amount);

        if (movimiento.tipoMovimiento === "ingreso") {
            fila.cells[3].textContent = `+${monto}`;
            fila.cells[3].classList.add("text-success");
        } else {
            fila.cells[3].textContent = `-${monto}`;
            fila.cells[3].classList.add("text-danger");
        }

        tablaMovimientos.appendChild(fila);
    }

    contenedorMovimientos.classList.remove("d-none");
}

async function cargarMovimientos(cuentaId) {

    try {
        const movimientos = await obtenerMovimientosCuenta(cuentaId);

        mostrarMovimientos(movimientos);

    } catch (error) {
        console.error("Error al cargar los movimientos:", error);

        tablaMovimientos.innerHTML = `
        <tr>
            <td colspan="4" class="text-center text-danger py-4">
                No se pudieron cargar los movimientos.
            </td>
        </tr>
    `;

        contenedorMovimientos.classList.remove("d-none");
    }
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
        await cargarMovimientos(cuenta.id);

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