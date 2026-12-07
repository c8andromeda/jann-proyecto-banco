import {
    actualizar,
    obtenerCuentaPorId,
    obtenerCuentasPorUsuario,
    registrarTransaccion
} from "./api.js";
import { mostrarError, mostrarExito } from "./alertas.js";
import { obtenerSesion } from "./session.js";

const form = document.getElementById("depositoForm");
const cuentaSelect = document.getElementById("cuentaSelect");
const saldoActualInfo = document.getElementById("saldoActualInfo");
const montoInput = document.getElementById("montoInput");
const montoFeedback = document.getElementById("montoFeedback");
const btnDepositar = document.getElementById("btnDepositar");
const alertaSesion = document.getElementById("alertaSesion");

const comprobanteCard = document.getElementById("comprobanteCard");
const compId = document.getElementById("compId");
const compFecha = document.getElementById("compFecha");
const compCuenta = document.getElementById("compCuenta");
const compDescripcion = document.getElementById("compDescripcion");
const compMonto = document.getElementById("compMonto");
const compSaldoAnterior = document.getElementById("compSaldoAnterior");
const compSaldoNuevo = document.getElementById("compSaldoNuevo");
const btnNuevoDeposito = document.getElementById("btnNuevoDeposito");

const formatoMoneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
});

const formatoFecha = new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short"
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

// Mantiene el tipo numérico en IDs enteros para compatibilidad con filtros de json-server.
function normalizarIdReferencia(id) {
    const texto = String(id).trim();
    if (/^\d+$/.test(texto)) {
        return Number(texto);
    }
    return texto;
}

function validarMonto(valorTexto) {
    const limpio = valorTexto.trim();

    if (limpio === "") {
        return { valido: false, mensaje: "Debes ingresar un monto a depositar." };
    }

    const monto = Number(limpio);

    if (!Number.isFinite(monto)) {
        return { valido: false, mensaje: "Ingresa un monto numérico válido." };
    }

    if (monto <= 0) {
        return { valido: false, mensaje: "El monto debe ser mayor a $0." };
    }

    if (!/^\d+(\.\d{1,2})?$/.test(limpio)) {
        return { valido: false, mensaje: "El monto debe ser positivo y tener máximo 2 decimales." };
    }

    return { valido: true, monto };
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

function bloquearFormulario(mensajeAlerta) {
    alertaSesion.textContent = mensajeAlerta;
    alertaSesion.classList.remove("d-none");
    cuentaSelect.disabled = true;
    montoInput.disabled = true;
    btnDepositar.disabled = true;
}

async function cargarCuentas(cuentaSeleccionadaId = "") {
    if (!sesionActual) {
        return;
    }

    const cuentas = await obtenerCuentasPorUsuario(sesionActual.id);
    cuentasUsuario = cuentas.filter((cuenta) => cuenta.status === "active");

    cuentaSelect.innerHTML = "";

    if (cuentasUsuario.length === 0) {
        const opcionVacia = document.createElement("option");
        opcionVacia.value = "";
        opcionVacia.textContent = "No tienes cuentas activas disponibles";
        cuentaSelect.appendChild(opcionVacia);
        cuentaSelect.disabled = true;
        montoInput.disabled = true;
        btnDepositar.disabled = true;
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
        opcion.textContent = `${traducirTipoCuenta(cuenta.type)} • ${cuenta.number} (${formatearMoneda(cuenta.balance)})`;
        cuentaSelect.appendChild(opcion);
    }

    if (cuentaSeleccionadaId) {
        cuentaSelect.value = String(cuentaSeleccionadaId);
    }

    cuentaSelect.disabled = false;
    montoInput.disabled = false;
    btnDepositar.disabled = false;
    actualizarInfoSaldoSeleccionado();
}

async function confirmarResumenDeposito(cuenta, monto, nuevoSaldo) {
    const tipo = escaparHtml(traducirTipoCuenta(cuenta.type));
    const numero = escaparHtml(cuenta.number);
    const saldoActual = escaparHtml(formatearMoneda(cuenta.balance));
    const montoFormateado = escaparHtml(formatearMoneda(monto));
    const saldoFinal = escaparHtml(formatearMoneda(nuevoSaldo));

    const resultado = await Swal.fire({
        title: "Resumen del depósito",
        icon: "question",
        html: `
            <div class="text-start small">
                <div class="d-flex justify-content-between py-2 border-bottom">
                    <span class="text-secondary">Cuenta destino</span>
                    <strong>${tipo} • ${numero}</strong>
                </div>
                <div class="d-flex justify-content-between py-2 border-bottom">
                    <span class="text-secondary">Saldo actual</span>
                    <span>${saldoActual}</span>
                </div>
                <div class="d-flex justify-content-between py-2 border-bottom">
                    <span class="text-secondary">Monto a depositar</span>
                    <strong class="text-success">+${montoFormateado}</strong>
                </div>
                <div class="d-flex justify-content-between pt-2">
                    <span class="text-secondary">Nuevo saldo</span>
                    <strong>${saldoFinal}</strong>
                </div>
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: "Confirmar",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#0057B8",
        cancelButtonColor: "#727784"
    });

    return resultado.isConfirmed;
}

function mostrarComprobante(cuenta, movimiento, saldoAnterior) {
    compId.textContent = movimiento.id;
    compFecha.textContent = formatoFecha.format(new Date(movimiento.date));
    compCuenta.textContent = `${traducirTipoCuenta(cuenta.type)} • ${cuenta.number}`;
    compDescripcion.textContent = movimiento.description;
    compMonto.textContent = `+${formatearMoneda(movimiento.amount)}`;
    compSaldoAnterior.textContent = formatearMoneda(saldoAnterior);
    compSaldoNuevo.textContent = formatearMoneda(movimiento.balanceAfter);

    comprobanteCard.classList.remove("d-none");
    comprobanteCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

cuentaSelect.addEventListener("change", () => {
    cuentaSelect.classList.remove("is-invalid");
    actualizarInfoSaldoSeleccionado();
});

montoInput.addEventListener("input", () => {
    montoInput.classList.remove("is-invalid");
});

btnNuevoDeposito.addEventListener("click", () => {
    comprobanteCard.classList.add("d-none");
    form.reset();
    cuentaSelect.classList.remove("is-invalid");
    montoInput.classList.remove("is-invalid");
    actualizarInfoSaldoSeleccionado();
    cuentaSelect.focus();
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!sesionActual) {
        mostrarError("No hay una sesión activa. Inicia sesión para continuar.");
        return;
    }

    const cuentaId = cuentaSelect.value.trim();
    if (!cuentaId) {
        cuentaSelect.classList.add("is-invalid");
        mostrarError("Debes seleccionar una cuenta de destino.");
        return;
    }

    const validacion = validarMonto(montoInput.value);
    if (!validacion.valido) {
        montoFeedback.textContent = validacion.mensaje;
        montoInput.classList.add("is-invalid");
        mostrarError(validacion.mensaje);
        return;
    }

    const monto = validacion.monto;
    btnDepositar.disabled = true;

    try {
        const cuenta = await obtenerCuentaPorId(cuentaId);

        if (!cuenta || String(cuenta.userId) !== String(sesionActual.id)) {
            mostrarError("La cuenta seleccionada no pertenece a tu sesión.");
            return;
        }

        if (cuenta.status !== "active") {
            mostrarError("La cuenta seleccionada no se encuentra activa.");
            return;
        }

        const saldoAnterior = Number(cuenta.balance);
        const nuevoSaldo = Math.round((saldoAnterior + monto) * 100) / 100;

        const confirmado = await confirmarResumenDeposito(cuenta, monto, nuevoSaldo);
        if (!confirmado) {
            return;
        }

        const cuentaActualizada = await actualizar("accounts", cuenta.id, {
            balance: nuevoSaldo
        });

        const movimiento = await registrarTransaccion({
            accountId: normalizarIdReferencia(cuenta.id),
            type: "deposit",
            amount: monto,
            description: "Depósito en cuenta propia",
            targetAccount: null,
            balanceAfter: cuentaActualizada.balance
        });

        await cargarCuentas(cuentaActualizada.id);
        montoInput.value = "";
        montoInput.classList.remove("is-invalid");
        cuentaSelect.classList.remove("is-invalid");

        mostrarComprobante(cuentaActualizada, movimiento, saldoAnterior);
        mostrarExito("Depósito realizado correctamente.");
    } catch (error) {
        mostrarError(`No fue posible completar el depósito: ${error.message}`);
    } finally {
        if (cuentasUsuario.length > 0) {
            btnDepositar.disabled = false;
        }
    }
});

async function inicializar() {
    sesionActual = obtenerSesion();

    if (!sesionActual) {
        cuentaSelect.innerHTML = '<option value="">Inicia sesión para ver tus cuentas</option>';
        bloquearFormulario("No hay una sesión activa. Inicia sesión para realizar depósitos.");
        mostrarError("Debes iniciar sesión para realizar un depósito.");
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
