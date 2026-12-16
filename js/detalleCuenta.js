import { obtenerCuentaPorId, obtenerMovimientosCuenta, actualizarEstadoCuenta } from "./api.js";
import { obtenerSesion } from "./session.js";
import { formatearMoneda, validarCuenta, formatearFecha } from "./utils.js";
import { confirmar, mostrarError, mostrarExito } from "./alertas.js";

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
const btnTransferir = document.getElementById("btnTransferir");
const btnBloquearCuenta = document.getElementById("btnBloquearCuenta");
const iconoBloqueo = document.getElementById("iconoBloqueo");
const textoBloqueo = document.getElementById("textoBloqueo");
const avisoCuentaBloqueada = document.getElementById("avisoCuentaBloqueada");

const usuario = obtenerSesion();
const parametros = new URLSearchParams(window.location.search);
const idCuenta = parametros.get("id");
let cuentaActual = null;

function mostrarErrorDetalle(mensaje) {
    mensajeError.textContent = mensaje;
    contenedorDetalle.classList.add("d-none");
    contenedorError.classList.remove("d-none");
}

function mostrarEstadoBloqueo(cuenta) {
    if (cuenta.status === "active") {
        btnTransferir.disabled = false;
        btnBloquearCuenta.className = "btn btn-danger";
        iconoBloqueo.className = "bi bi-lock";
        textoBloqueo.textContent = "Bloquear cuenta";

        avisoCuentaBloqueada.classList.add("d-none");

    } else if (cuenta.status === "blocked") {
        btnTransferir.disabled = true;
        btnBloquearCuenta.className = "btn btn-success";
        iconoBloqueo.className = "bi bi-unlock";
        textoBloqueo.textContent = "Desbloquear cuenta";

        avisoCuentaBloqueada.classList.remove("d-none");
    }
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

    mostrarEstadoBloqueo(cuenta);

    contenedorDetalle.classList.remove("d-none");
}

function obtenerNombreMovimiento(movimiento) {
    if (movimiento.type === "deposit" || movimiento.type === "deposito") {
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

async function cambiarEstadoCuenta() {
    if (cuentaActual === null) {
        return;
    }

    btnBloquearCuenta.disabled = true;

    try {
        let nuevoEstado;
        let titulo;
        let mensaje;

        if (cuentaActual.status === "active") {
            nuevoEstado = "blocked";
            titulo = "¿Bloquear cuenta?";
            mensaje = "Una cuenta bloqueada no puede realizar operaciones.";
        } else {
            nuevoEstado = "active";
            titulo = "¿Desbloquear cuenta?";
            mensaje = "La cuenta volverá a estar disponible para realizar operaciones.";
        }

        const confirmado = await confirmar(titulo, mensaje);

        if (!confirmado) {
            return;
        }

        cuentaActual = await actualizarEstadoCuenta(
            cuentaActual.id,
            nuevoEstado
        );

        mostrarDetalleCuenta(cuentaActual);

        if (nuevoEstado === "blocked") {
            await mostrarExito("La cuenta se bloqueó correctamente.");
        } else {
            await mostrarExito("La cuenta se desbloqueó correctamente.");
        }

    } catch (error) {
        console.error("Error al cambiar el estado:", error);
        await mostrarError("No se pudo cambiar el estado de la cuenta.");

    } finally {
        btnBloquearCuenta.disabled = false;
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

        cuentaActual = cuenta;
        mostrarDetalleCuenta(cuentaActual);
        btnBloquearCuenta.disabled = false;
        await cargarMovimientos(cuentaActual.id);

    } catch (error) {
        console.error("Error al cargar la cuenta:", error);

        if (error.message.includes("Error HTTP: 404")) {
            mostrarErrorDetalle("Cuenta no encontrada");
        } else {
            mostrarErrorDetalle("No se pudo cargar la cuenta. Inténtalo nuevamente más tarde.");
        }
    }
}

btnTransferir.addEventListener("click", () => {
    window.location.href = "./transferir.html";
});

btnBloquearCuenta.addEventListener("click", cambiarEstadoCuenta);

cargarDetalleCuenta();