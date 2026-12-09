import {
    actualizar,
    obtenerCuentaPorId,
    obtenerCuentasPorUsuario,
    registrarTransaccion
} from "./api.js";
import { mostrarError, mostrarExito } from "./alertas.js";
import { obtenerSesion } from "./session.js";
import { validarMonto } from "./utils.js";

const form = document.getElementById("transferirForm");
const cuentaOrigenSelect = document.getElementById("cuentaOrigenSelect");
const cuentaDestinoSelect = document.getElementById("cuentaDestinoSelect");
const origenFeedback = document.getElementById("origenFeedback");
const destinoFeedback = document.getElementById("destinoFeedback");
const saldoOrigenInfo = document.getElementById("saldoOrigenInfo");
const saldoDestinoInfo = document.getElementById("saldoDestinoInfo");
const montoInput = document.getElementById("montoInput");
const montoFeedback = document.getElementById("montoFeedback");
const btnTransferir = document.getElementById("btnTransferir");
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

function actualizarSaldoInfo(select, info) {
    const cuenta = cuentasUsuario.find((item) => String(item.id) === select.value);

    if (!cuenta) {
        info.textContent = "";
        info.classList.add("d-none");
        return;
    }

    info.textContent = `Saldo disponible: ${formatearMoneda(cuenta.balance)}`;
    info.classList.remove("d-none");
}

function agregarOpcionCuenta(select, cuenta) {
    const opcion = document.createElement("option");
    opcion.value = String(cuenta.id);
    opcion.textContent = `${traducirTipoCuenta(cuenta.type)} • ${cuenta.number} (${formatearMoneda(cuenta.balance)})`;
    select.appendChild(opcion);
}

function actualizarCuentasDestino(valorAnterior = "") {
    const idOrigen = cuentaOrigenSelect.value;
    const cuentasDestino = cuentasUsuario.filter((cuenta) => String(cuenta.id) !== idOrigen);
    cuentaDestinoSelect.innerHTML = "";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = idOrigen ? "Selecciona una cuenta de destino..." : "Selecciona primero la cuenta de origen...";
    cuentaDestinoSelect.appendChild(placeholder);

    for (const cuenta of cuentasDestino) {
        agregarOpcionCuenta(cuentaDestinoSelect, cuenta);
    }

    if (cuentasDestino.some((cuenta) => String(cuenta.id) === valorAnterior)) {
        cuentaDestinoSelect.value = valorAnterior;
    }

    cuentaDestinoSelect.disabled = !idOrigen || cuentasDestino.length === 0;
    actualizarSaldoInfo(cuentaDestinoSelect, saldoDestinoInfo);
}

function bloquearFormulario(mensaje) {
    alertaSesion.textContent = mensaje;
    alertaSesion.classList.remove("d-none");
    cuentaOrigenSelect.disabled = true;
    cuentaDestinoSelect.disabled = true;
    montoInput.disabled = true;
    btnTransferir.disabled = true;
}

async function cargarCuentas() {
    if (!sesionActual) {
        return;
    }

    const cuentas = await obtenerCuentasPorUsuario(sesionActual.id);
    cuentasUsuario = cuentas.filter((cuenta) => cuenta.status === "active");
    cuentaOrigenSelect.innerHTML = "";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = cuentasUsuario.length > 0
        ? "Selecciona una cuenta de origen..."
        : "No tienes cuentas activas disponibles";
    cuentaOrigenSelect.appendChild(placeholder);

    for (const cuenta of cuentasUsuario) {
        agregarOpcionCuenta(cuentaOrigenSelect, cuenta);
    }

    cuentaOrigenSelect.disabled = cuentasUsuario.length === 0;
    montoInput.disabled = cuentasUsuario.length < 2;
    btnTransferir.disabled = cuentasUsuario.length < 2;
    actualizarCuentasDestino();
    actualizarSaldoInfo(cuentaOrigenSelect, saldoOrigenInfo);

    if (cuentasUsuario.length < 2) {
        cuentaDestinoSelect.disabled = true;
        destinoFeedback.textContent = "Necesitas al menos dos cuentas activas para transferir.";
    }
}

async function confirmarResumenTransferencia(origen, destino, monto, saldoOrigenNuevo, saldoDestinoNuevo) {
    const tipoOrigen = escaparHtml(traducirTipoCuenta(origen.type));
    const numeroOrigen = escaparHtml(origen.number);
    const tipoDestino = escaparHtml(traducirTipoCuenta(destino.type));
    const numeroDestino = escaparHtml(destino.number);
    const montoFormateado = escaparHtml(formatearMoneda(monto));
    const saldoOrigen = escaparHtml(formatearMoneda(origen.balance));
    const saldoDestino = escaparHtml(formatearMoneda(destino.balance));
    const nuevoSaldoOrigen = escaparHtml(formatearMoneda(saldoOrigenNuevo));
    const nuevoSaldoDestino = escaparHtml(formatearMoneda(saldoDestinoNuevo));

    const resultado = await Swal.fire({
        title: "Resumen de la transferencia",
        icon: "question",
        html: `
            <div class="text-start small">
                <div class="d-flex justify-content-between py-2 border-bottom">
                    <span class="text-secondary">Desde</span>
                    <strong>${tipoOrigen} • ${numeroOrigen}</strong>
                </div>
                <div class="d-flex justify-content-between py-2 border-bottom">
                    <span class="text-secondary">Saldo actual</span>
                    <span>${saldoOrigen}</span>
                </div>
                <div class="d-flex justify-content-between py-2 border-bottom">
                    <span class="text-secondary">Hacia</span>
                    <strong>${tipoDestino} • ${numeroDestino}</strong>
                </div>
                <div class="d-flex justify-content-between py-2 border-bottom">
                    <span class="text-secondary">Saldo actual</span>
                    <span>${saldoDestino}</span>
                </div>
                <div class="d-flex justify-content-between py-2 border-bottom">
                    <span class="text-secondary">Monto a transferir</span>
                    <strong>${montoFormateado}</strong>
                </div>
                <div class="d-flex justify-content-between py-2 border-bottom">
                    <span class="text-secondary">Nuevo saldo de origen</span>
                    <strong>${nuevoSaldoOrigen}</strong>
                </div>
                <div class="d-flex justify-content-between pt-2">
                    <span class="text-secondary">Nuevo saldo de destino</span>
                    <strong>${nuevoSaldoDestino}</strong>
                </div>
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: "Confirmar transferencia",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#0057B8",
        cancelButtonColor: "#727784"
    });

    return resultado.isConfirmed;
}

async function restaurarSaldoOrigen(origen, saldoOriginal) {
    try {
        await actualizar("accounts", origen.id, { balance: saldoOriginal });
    } catch (error) {
        throw new Error(`Falló el segundo paso y no se pudo restaurar el saldo de origen: ${error.message}`);
    }
}

cuentaOrigenSelect.addEventListener("change", () => {
    cuentaOrigenSelect.classList.remove("is-invalid");
    const destinoAnterior = cuentaDestinoSelect.value;
    actualizarCuentasDestino(destinoAnterior);
    actualizarSaldoInfo(cuentaOrigenSelect, saldoOrigenInfo);
});

cuentaDestinoSelect.addEventListener("change", () => {
    cuentaDestinoSelect.classList.remove("is-invalid");
    actualizarSaldoInfo(cuentaDestinoSelect, saldoDestinoInfo);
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

    const idOrigen = cuentaOrigenSelect.value.trim();
    const idDestino = cuentaDestinoSelect.value.trim();

    if (!idOrigen) {
        origenFeedback.textContent = "Selecciona una cuenta de origen.";
        cuentaOrigenSelect.classList.add("is-invalid");
        return;
    }

    if (!idDestino || idOrigen === idDestino) {
        destinoFeedback.textContent = idOrigen === idDestino && idDestino
            ? "La cuenta de destino debe ser diferente a la de origen."
            : "Selecciona una cuenta de destino.";
        cuentaDestinoSelect.classList.add("is-invalid");
        return;
    }

    btnTransferir.disabled = true;

    try {
        const [origen, destino] = await Promise.all([
            obtenerCuentaPorId(idOrigen),
            obtenerCuentaPorId(idDestino)
        ]);

        for (const cuenta of [origen, destino]) {
            if (!cuenta || String(cuenta.userId) !== String(sesionActual.id)) {
                throw new Error("Las cuentas seleccionadas deben pertenecer a tu sesión.");
            }
            if (cuenta.status !== "active") {
                throw new Error("Las cuentas seleccionadas deben estar activas.");
            }
        }

        const validacion = validarMonto(montoInput.value, origen.balance);
        if (!validacion.valido) {
            montoFeedback.textContent = validacion.mensaje;
            montoInput.classList.add("is-invalid");
            return;
        }

        const monto = Number(montoInput.value.trim());
        const saldoOrigenOriginal = Number(origen.balance);
        const saldoDestinoOriginal = Number(destino.balance);
        const saldoOrigenNuevo = Math.round((saldoOrigenOriginal - monto) * 100) / 100;
        const saldoDestinoNuevo = Math.round((saldoDestinoOriginal + monto) * 100) / 100;

        if (!await confirmarResumenTransferencia(origen, destino, monto, saldoOrigenNuevo, saldoDestinoNuevo)) {
            return;
        }

        await actualizar("accounts", origen.id, { balance: saldoOrigenNuevo });

        try {
            await actualizar("accounts", destino.id, { balance: saldoDestinoNuevo });
        } catch (error) {
            await restaurarSaldoOrigen(origen, saldoOrigenOriginal);
            throw new Error(`No se pudo actualizar la cuenta de destino; el saldo de origen fue restaurado. ${error.message}`);
        }

        let movimiento;
        try {
            movimiento = await registrarTransaccion({
                cuentaOrigen: normalizarIdReferencia(origen.id),
                cuentaDestino: normalizarIdReferencia(destino.id),
                tipo: "transferencia",
                monto,
                descripcion: `Transferencia a cuenta ${destino.number}`,
                balanceAfter: saldoOrigenNuevo
            });
        } catch (error) {
            const erroresRestauracion = [];
            try {
                await actualizar("accounts", destino.id, { balance: saldoDestinoOriginal });
            } catch (errorRestauracion) {
                erroresRestauracion.push(errorRestauracion.message);
            }
            try {
                await actualizar("accounts", origen.id, { balance: saldoOrigenOriginal });
            } catch (errorRestauracion) {
                erroresRestauracion.push(errorRestauracion.message);
            }
            if (erroresRestauracion.length > 0) {
                throw new Error(`No se pudo registrar el movimiento y falló la reversión de saldos: ${erroresRestauracion.join("; ")}`);
            }
            throw new Error(`No se pudo registrar el movimiento; ambos saldos fueron restaurados. ${error.message}`);
        }

        await cargarCuentas();
        montoInput.value = "";
        montoInput.classList.remove("is-invalid");
        cuentaOrigenSelect.classList.remove("is-invalid");
        cuentaDestinoSelect.classList.remove("is-invalid");
        mostrarExito(`Transferencia realizada correctamente. Referencia: ${movimiento.id}`);
    } catch (error) {
        mostrarError(`No fue posible completar la transferencia: ${error.message}`);
    } finally {
        if (cuentasUsuario.length >= 2) {
            btnTransferir.disabled = false;
        }
    }
});

async function inicializar() {
    sesionActual = obtenerSesion();

    if (!sesionActual) {
        cuentaOrigenSelect.innerHTML = '<option value="">Inicia sesión para ver tus cuentas</option>';
        bloquearFormulario("No hay una sesión activa. Inicia sesión para transferir entre tus cuentas.");
        mostrarError("Debes iniciar sesión para realizar una transferencia.");
        return;
    }

    try {
        await cargarCuentas();
    } catch (error) {
        cuentaOrigenSelect.innerHTML = '<option value="">Error al cargar cuentas</option>';
        bloquearFormulario("No se pudieron cargar tus cuentas. Verifica la conexión con el servidor.");
        mostrarError(`No fue posible cargar tus cuentas: ${error.message}`);
    }
}

inicializar();