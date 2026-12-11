import {
    actualizar,
    cuentaBloqueadaPorId,
    obtenerCuentaPorId,
    obtenerCuentasPorUsuario,
    registrarTransaccion
} from "./api.js";
import { mostrarError } from "./alertas.js";
import { mostrarComprobante as mostrarComprobanteFinal } from "./comprobante.js";
import { obtenerSesion } from "./session.js";
import { validarMonto } from "./utils.js";

const form = document.getElementById("retirarForm");
const cuentaSelect = document.getElementById("cuentaSelect");
const saldoActualInfo = document.getElementById("saldoActualInfo");
const cuentaFeedback = document.getElementById("cuentaFeedback");
const montoInput = document.getElementById("montoInput");
const montoFeedback = document.getElementById("montoFeedback");
const btnRetirar = document.getElementById("btnRetirar");
const alertaSesion = document.getElementById("alertaSesion");
const formatoMoneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
});

const TIPOS_CUENTA = {
    savings: "Cuenta de ahorros",
    checking: "Cuenta corriente"
};

let cuentasUsuario = [];
let sesionActual = null;

function formatearMoneda(valor) {
    return formatoMoneda.format(Number(valor));
}

function traducirTipoCuenta(tipo) {
    return TIPOS_CUENTA[tipo] || tipo;
}

function escaparHtml(texto) {
    return String(texto)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function normalizarIdReferencia(id) {
    const texto = String(id).trim();
    return /^\d+$/.test(texto) ? Number(texto) : texto;
}

function actualizarInfoSaldoSeleccionado() {
    const cuenta = cuentasUsuario.find((item) => String(item.id) === cuentaSelect.value);

    if (!cuenta) {
        saldoActualInfo.textContent = "";
        saldoActualInfo.classList.add("d-none");
        return;
    }

    saldoActualInfo.textContent = `Saldo disponible: ${formatearMoneda(cuenta.balance)}`;
    saldoActualInfo.classList.remove("d-none");
}

function bloquearFormulario(mensaje) {
    alertaSesion.textContent = mensaje;
    alertaSesion.classList.remove("d-none");
    cuentaSelect.disabled = true;
    montoInput.disabled = true;
    btnRetirar.disabled = true;
}

async function cargarCuentas(cuentaSeleccionadaId = "") {
    if (!sesionActual) {
        return;
    }

    const cuentas = await obtenerCuentasPorUsuario(sesionActual.id);
    cuentasUsuario = cuentas;
    cuentaSelect.innerHTML = "";

    if (cuentasUsuario.length === 0) {
        const opcionVacia = document.createElement("option");
        opcionVacia.value = "";
        opcionVacia.textContent = "No tienes cuentas activas disponibles";
        cuentaSelect.appendChild(opcionVacia);
        cuentaSelect.disabled = true;
        montoInput.disabled = true;
        btnRetirar.disabled = true;
        actualizarInfoSaldoSeleccionado();
        return;
    }

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Selecciona una cuenta...";
    cuentaSelect.appendChild(placeholder);

    for (const cuenta of cuentasUsuario) {
        const opcion = document.createElement("option");
        opcion.value = String(cuenta.id);
        const bloqueada = cuenta.status !== "active";
        opcion.disabled = bloqueada;
        opcion.textContent = `${traducirTipoCuenta(cuenta.type)} • ${cuenta.number} (${formatearMoneda(cuenta.balance)})${bloqueada ? " (bloqueada)" : ""}`;
        cuentaSelect.appendChild(opcion);
    }

    if (cuentaSeleccionadaId) {
        cuentaSelect.value = String(cuentaSeleccionadaId);
    }

    cuentaSelect.disabled = false;
    actualizarDisponibilidadRetiro();
    actualizarInfoSaldoSeleccionado();
}

function actualizarDisponibilidadRetiro() {
    const cuenta = cuentasUsuario.find((item) => String(item.id) === cuentaSelect.value);
    const puedeOperar = Boolean(cuenta && cuenta.status === "active");

    montoInput.disabled = !puedeOperar;
    btnRetirar.disabled = !puedeOperar;
}

async function confirmarResumenRetiro(cuenta, monto, nuevoSaldo) {
    const tipo = escaparHtml(traducirTipoCuenta(cuenta.type));
    const numero = escaparHtml(cuenta.number);
    const saldoActual = escaparHtml(formatearMoneda(cuenta.balance));
    const montoFormateado = escaparHtml(formatearMoneda(monto));
    const saldoFinal = escaparHtml(formatearMoneda(nuevoSaldo));

    const resultado = await Swal.fire({
        title: "Resumen del retiro",
        icon: "question",
        html: `
            <div class="text-start small">
                <div class="d-flex justify-content-between py-2 border-bottom">
                    <span class="text-secondary">Cuenta de origen</span>
                    <strong>${tipo} • ${numero}</strong>
                </div>
                <div class="d-flex justify-content-between py-2 border-bottom">
                    <span class="text-secondary">Saldo actual</span>
                    <span>${saldoActual}</span>
                </div>
                <div class="d-flex justify-content-between py-2 border-bottom">
                    <span class="text-secondary">Monto a retirar</span>
                    <strong class="text-danger">-${montoFormateado}</strong>
                </div>
                <div class="d-flex justify-content-between pt-2">
                    <span class="text-secondary">Nuevo saldo</span>
                    <strong>${saldoFinal}</strong>
                </div>
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: "Confirmar retiro",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#0057B8",
        cancelButtonColor: "#727784"
    });

    return resultado.isConfirmed;
}

cuentaSelect.addEventListener("change", () => {
    cuentaSelect.classList.remove("is-invalid");
    actualizarDisponibilidadRetiro();
    actualizarInfoSaldoSeleccionado();
});

montoInput.addEventListener("input", () => {
    montoInput.classList.remove("is-invalid");
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!sesionActual) {
        mostrarError("No hay una sesión activa. Inicia sesión para continuar.");
        return;
    }

    const cuentaId = cuentaSelect.value.trim();
    if (!cuentaId) {
        cuentaFeedback.textContent = "Selecciona una cuenta de origen válida.";
        cuentaSelect.classList.add("is-invalid");
        return;
    }

    btnRetirar.disabled = true;

    try {
        const cuenta = await obtenerCuentaPorId(cuentaId);

        if (!cuenta || String(cuenta.userId) !== String(sesionActual.id)) {
            mostrarError("La cuenta seleccionada no pertenece a tu sesión.");
            return;
        }

        if (await cuentaBloqueadaPorId(cuenta.id, cuenta)) {
            await cargarCuentas(cuenta.id);
            mostrarError("La cuenta seleccionada está bloqueada y no puede operar.");
            return;
        }

        const validacion = validarMonto(montoInput.value, cuenta.balance);
        if (!validacion.valido) {
            montoFeedback.textContent = validacion.mensaje;
            montoInput.classList.add("is-invalid");
            return;
        }

        const monto = Number(montoInput.value.trim());
        const saldoAnterior = Number(cuenta.balance);
        const nuevoSaldo = Math.round((saldoAnterior - monto) * 100) / 100;

        if (!await confirmarResumenRetiro(cuenta, monto, nuevoSaldo)) {
            return;
        }

        const cuentaActualizada = await actualizar("accounts", cuenta.id, {
            balance: nuevoSaldo
        });

        const movimiento = await registrarTransaccion({
            cuentaOrigen: normalizarIdReferencia(cuenta.id),
            cuentaDestino: null,
            tipo: "retiro",
            monto,
            descripcion: "Retiro de cuenta propia",
            balanceAfter: cuentaActualizada.balance
        });

        await cargarCuentas(cuentaActualizada.id);
        montoInput.value = "";
        montoInput.classList.remove("is-invalid");
        cuentaSelect.classList.remove("is-invalid");
        await mostrarComprobanteFinal({
            movimiento,
            tipo: "Retiro",
            monto,
            cuentas: [{ etiqueta: "Cuenta origen", numero: cuentaActualizada.number }],
            saldos: [{ etiqueta: "Saldo resultante", saldo: movimiento.balanceAfter }],
            onNuevaOperacion: () => {
                form.reset();
                cuentaSelect.classList.remove("is-invalid");
                montoInput.classList.remove("is-invalid");
                actualizarDisponibilidadRetiro();
                actualizarInfoSaldoSeleccionado();
                cuentaSelect.focus();
            }
        });
    } catch (error) {
        mostrarError(`No fue posible completar el retiro: ${error.message}`);
    } finally {
        actualizarDisponibilidadRetiro();
    }
});

async function inicializar() {
    sesionActual = obtenerSesion();

    if (!sesionActual) {
        cuentaSelect.innerHTML = '<option value="">Inicia sesión para ver tus cuentas</option>';
        bloquearFormulario("No hay una sesión activa. Inicia sesión para realizar retiros.");
        mostrarError("Debes iniciar sesión para realizar un retiro.");
        return;
    }

    try {
        await cargarCuentas();
    } catch (error) {
        cuentaSelect.innerHTML = '<option value="">Error al cargar cuentas</option>';
        bloquearFormulario("No se pudieron cargar tus cuentas. Verifica la conexión con el servidor.");
        mostrarError(`No fue posible cargar tus cuentas: ${error.message}`);
    }
}

inicializar();