import {
    actualizar,
    cuentaBloqueadaPorId,
    obtenerCuentaPorId,
    obtenerCuentaPorNumero,
    obtenerCuentasPorUsuario,
    obtenerUsuarioPorId,
    registrarTransaccion
} from "./api.js";
import { mostrarError } from "./alertas.js";
import { mostrarComprobante as mostrarComprobanteFinal } from "./comprobante.js";
import { obtenerSesion } from "./session.js";
import { validarMonto } from "./utils.js";

const form = document.getElementById("transferirForm");
const cuentaOrigenSelect = document.getElementById("cuentaOrigenSelect");
const cuentaDestinoSelect = document.getElementById("cuentaDestinoSelect");
const modoCuentasPropias = document.getElementById("modoCuentasPropias");
const modoCuentaTercero = document.getElementById("modoCuentaTercero");
const destinoPropioGroup = document.getElementById("destinoPropioGroup");
const destinoTerceroGroup = document.getElementById("destinoTerceroGroup");
const numeroTerceroInput = document.getElementById("numeroTerceroInput");
const buscarCuentaBtn = document.getElementById("buscarCuentaBtn");
const terceroFeedback = document.getElementById("terceroFeedback");
const terceroEncontrado = document.getElementById("terceroEncontrado");
const terceroTitular = document.getElementById("terceroTitular");
const terceroNumeroEnmascarado = document.getElementById("terceroNumeroEnmascarado");
const origenFeedback = document.getElementById("origenFeedback");
const destinoFeedback = document.getElementById("destinoFeedback");
const saldoOrigenInfo = document.getElementById("saldoOrigenInfo");
const saldoDestinoInfo = document.getElementById("saldoDestinoInfo");
const destinoPropioInfo = document.getElementById("destinoPropioInfo");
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
let modoDestino = "propias";
let cuentaTerceroEncontrada = null;
let titularCuentaTercero = "";
let busquedaEnCurso = false;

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
    const bloqueada = cuenta.status !== "active";
    opcion.disabled = bloqueada;
    opcion.textContent = `${traducirTipoCuenta(cuenta.type)} • ${cuenta.number} (${formatearMoneda(cuenta.balance)})${bloqueada ? " (bloqueada)" : ""}`;
    select.appendChild(opcion);
}

function actualizarCuentasDestino(valorAnterior = "") {
    const idOrigen = cuentaOrigenSelect.value;
    const cuentasDestino = cuentasUsuario.filter((cuenta) => String(cuenta.id) !== idOrigen);
    const tieneDestinoActivo = cuentasDestino.some((cuenta) => cuenta.status === "active");
    cuentaDestinoSelect.innerHTML = "";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    if (!idOrigen) {
        placeholder.textContent = "Selecciona primero la cuenta de origen...";
    } else if (!tieneDestinoActivo) {
        placeholder.textContent = "No tienes otra cuenta propia activa";
    } else {
        placeholder.textContent = "Selecciona una cuenta de destino...";
    }
    cuentaDestinoSelect.appendChild(placeholder);

    for (const cuenta of cuentasDestino) {
        agregarOpcionCuenta(cuentaDestinoSelect, cuenta);
    }

    if (cuentasDestino.some((cuenta) => String(cuenta.id) === valorAnterior && cuenta.status === "active")) {
        cuentaDestinoSelect.value = valorAnterior;
    }

    if (destinoPropioInfo) {
        const mostrarAviso = modoDestino === "propias" && Boolean(idOrigen) && !tieneDestinoActivo;
        destinoPropioInfo.textContent = mostrarAviso
            ? "No tienes otra cuenta propia activa para transferir. Usa 'A otra persona' para transferir a terceros."
            : "";
        destinoPropioInfo.classList.toggle("d-none", !mostrarAviso);
    }

    cuentaDestinoSelect.disabled = modoDestino !== "propias" || !idOrigen || !tieneDestinoActivo;
    actualizarSaldoInfo(cuentaDestinoSelect, saldoDestinoInfo);
    actualizarDisponibilidadTransferencia();
}

function actualizarDisponibilidadTransferencia() {
    const idOrigen = cuentaOrigenSelect.value;
    const cuentaOrigen = cuentasUsuario.find((cuenta) => String(cuenta.id) === idOrigen);
    const tieneCuentaActivaUsuario = cuentasUsuario.some((cuenta) => cuenta.status === "active");
    const tieneOrigen = Boolean(cuentaOrigen && cuentaOrigen.status === "active");
    const tieneDestinoPropioActivo = cuentasUsuario.some(
        (cuenta) => String(cuenta.id) !== idOrigen && cuenta.status === "active"
    );
    const cuentaDestinoPropia = cuentasUsuario.find((cuenta) => String(cuenta.id) === cuentaDestinoSelect.value);
    const tieneDestinoPropio = modoDestino === "propias"
        && Boolean(cuentaDestinoPropia && cuentaDestinoPropia.status === "active")
        && cuentaDestinoSelect.value !== idOrigen;
    const tieneDestinoTercero = modoDestino === "tercero"
        && Boolean(cuentaTerceroEncontrada && cuentaTerceroEncontrada.status === "active")
        && String(cuentaTerceroEncontrada.userId) !== String(sesionActual?.id);
    const tieneDestino = tieneDestinoPropio || tieneDestinoTercero;

    cuentaDestinoSelect.disabled = modoDestino !== "propias" || !tieneOrigen || !tieneDestinoPropioActivo;
    numeroTerceroInput.disabled = modoDestino !== "tercero" || !tieneCuentaActivaUsuario;
    buscarCuentaBtn.disabled = modoDestino !== "tercero" || !tieneCuentaActivaUsuario || busquedaEnCurso;
    montoInput.disabled = !tieneOrigen || !tieneDestino;
    btnTransferir.disabled = !tieneOrigen || !tieneDestino;
}

function actualizarModoDestino() {
    modoDestino = modoCuentaTercero.checked ? "tercero" : "propias";
    destinoPropioGroup.classList.toggle("d-none", modoDestino !== "propias");
    destinoTerceroGroup.classList.toggle("d-none", modoDestino !== "tercero");
    montoInput.value = "";
    montoInput.classList.remove("is-invalid");
    cuentaDestinoSelect.classList.remove("is-invalid");
    numeroTerceroInput.value = "";
    terceroFeedback.textContent = "Cuenta no encontrada.";
    terceroFeedback.classList.remove("d-block");
    numeroTerceroInput.classList.remove("is-invalid");
    limpiarCuentaTercero();
    actualizarCuentasDestino(cuentaDestinoSelect.value);
    actualizarDisponibilidadTransferencia();
}

function limpiarCuentaTercero() {
    cuentaTerceroEncontrada = null;
    titularCuentaTercero = "";
    terceroEncontrado.classList.add("d-none");
    terceroNumeroEnmascarado.textContent = "";
    terceroTitular.textContent = "";
    montoInput.classList.remove("is-invalid");
    actualizarDisponibilidadTransferencia();
}

async function buscarCuentaTercero() {
    limpiarCuentaTercero();
    terceroFeedback.textContent = "";
    numeroTerceroInput.classList.remove("is-invalid");

    const numero = numeroTerceroInput.value.replace(/[\s-]/g, "").trim();
    if (!numero || !/^\d+$/.test(numero)) {
        terceroFeedback.textContent = "Ingresa un número de cuenta válido.";
        terceroFeedback.classList.add("d-block");
        numeroTerceroInput.classList.add("is-invalid");
        return;
    }

    busquedaEnCurso = true;
    actualizarDisponibilidadTransferencia();

    try {
        const cuenta = await obtenerCuentaPorNumero(numero);
        if (!cuenta) {
            terceroFeedback.textContent = "Cuenta no encontrada.";
            terceroFeedback.classList.add("d-block");
            numeroTerceroInput.classList.add("is-invalid");
            return;
        }

        if (String(cuenta.userId) === String(sesionActual.id)
            || cuentasUsuario.some((cuentaPropia) => String(cuentaPropia.id) === String(cuenta.id))) {
            terceroFeedback.textContent = "No puedes transferir a una cuenta propia por esta vía.";
            terceroFeedback.classList.add("d-block");
            numeroTerceroInput.classList.add("is-invalid");
            return;
        }

        if (await cuentaBloqueadaPorId(cuenta.id, cuenta)) {
            terceroFeedback.textContent = "La cuenta está bloqueada y no puede recibir transferencias.";
            terceroFeedback.classList.add("d-block");
            numeroTerceroInput.classList.add("is-invalid");
            return;
        }

        const titular = await obtenerUsuarioPorId(cuenta.userId);
        if (!titular?.name) {
            terceroFeedback.textContent = "No se pudo consultar el titular de la cuenta.";
            terceroFeedback.classList.add("d-block");
            numeroTerceroInput.classList.add("is-invalid");
            return;
        }

        cuentaTerceroEncontrada = cuenta;
        titularCuentaTercero = titular.name;
        terceroTitular.textContent = titular.name;
        terceroNumeroEnmascarado.textContent = `••••${String(cuenta.number).slice(-4)}`;
        terceroEncontrado.classList.remove("d-none");
        terceroFeedback.classList.remove("d-block");
        numeroTerceroInput.classList.remove("is-invalid");
    } catch (error) {
        terceroFeedback.textContent = `No fue posible buscar la cuenta: ${error.message}`;
        terceroFeedback.classList.add("d-block");
        numeroTerceroInput.classList.add("is-invalid");
    } finally {
        busquedaEnCurso = false;
        actualizarDisponibilidadTransferencia();
    }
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
    cuentasUsuario = cuentas;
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
    limpiarCuentaTercero();
    actualizarCuentasDestino();
    actualizarSaldoInfo(cuentaOrigenSelect, saldoOrigenInfo);
}

async function confirmarResumenTransferencia(origen, destino, monto, saldoOrigenNuevo, saldoDestinoNuevo, nombreTitular = "") {
    const tipoOrigen = escaparHtml(traducirTipoCuenta(origen.type));
    const numeroOrigen = escaparHtml(origen.number);
    const tipoDestino = escaparHtml(traducirTipoCuenta(destino.type));
    const numeroDestino = escaparHtml(destino.number);
    const montoFormateado = escaparHtml(formatearMoneda(monto));
    const saldoOrigen = escaparHtml(formatearMoneda(origen.balance));
    const saldoDestino = escaparHtml(formatearMoneda(destino.balance));
    const nuevoSaldoOrigen = escaparHtml(formatearMoneda(saldoOrigenNuevo));
    const nuevoSaldoDestino = escaparHtml(formatearMoneda(saldoDestinoNuevo));
    const titularHtml = nombreTitular
        ? `<div class="d-flex justify-content-between py-2 border-bottom"><span class="text-secondary">Titular</span><strong>${escaparHtml(nombreTitular)}</strong></div>`
        : "";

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
                ${titularHtml}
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

modoCuentasPropias.addEventListener("change", actualizarModoDestino);
modoCuentaTercero.addEventListener("change", actualizarModoDestino);

numeroTerceroInput.addEventListener("input", () => {
    limpiarCuentaTercero();
    terceroFeedback.textContent = "Cuenta no encontrada.";
    terceroFeedback.classList.remove("d-block");
    numeroTerceroInput.classList.remove("is-invalid");
});

numeroTerceroInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && modoDestino === "tercero" && !buscarCuentaBtn.disabled) {
        event.preventDefault();
        buscarCuentaTercero();
    }
});

buscarCuentaBtn.addEventListener("click", buscarCuentaTercero);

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
    let idDestino = "";

    if (!idOrigen) {
        origenFeedback.textContent = "Selecciona una cuenta de origen.";
        cuentaOrigenSelect.classList.add("is-invalid");
        return;
    }

    if (modoDestino === "propias") {
        idDestino = cuentaDestinoSelect.value.trim();
        if (!idDestino || idOrigen === idDestino) {
            destinoFeedback.textContent = idOrigen === idDestino && idDestino
                ? "La cuenta de destino debe ser diferente a la de origen."
                : "Selecciona una cuenta de destino.";
            cuentaDestinoSelect.classList.add("is-invalid");
            return;
        }
    } else {
        if (!cuentaTerceroEncontrada) {
            terceroFeedback.textContent = "Busca y confirma primero la cuenta de destino.";
            terceroFeedback.classList.add("d-block");
            numeroTerceroInput.classList.add("is-invalid");
            return;
        }
        idDestino = String(cuentaTerceroEncontrada.id);
    }

    btnTransferir.disabled = true;

    try {
        const [origen, destino] = await Promise.all([
            obtenerCuentaPorId(idOrigen),
            obtenerCuentaPorId(idDestino)
        ]);

        if (!origen) {
            throw new Error("La cuenta de origen no existe.");
        }
        if (!destino) {
            throw new Error("La cuenta de destino no existe.");
        }

        const [origenBloqueada, destinoBloqueada] = await Promise.all([
            cuentaBloqueadaPorId(origen.id, origen),
            cuentaBloqueadaPorId(destino.id, destino)
        ]);
        if (origenBloqueada) {
            await cargarCuentas();
            throw new Error("La cuenta de origen está bloqueada y no puede operar.");
        }
        if (destinoBloqueada) {
            await cargarCuentas();
            throw new Error("La cuenta de destino está bloqueada y no puede recibir transferencias.");
        }

        if (String(origen.userId) !== String(sesionActual.id)) {
            throw new Error("La cuenta de origen debe pertenecer a tu sesión.");
        }
        if (modoDestino === "propias" && String(destino.userId) !== String(sesionActual.id)) {
            throw new Error("La cuenta de destino debe pertenecer a tu sesión.");
        }
        if (modoDestino === "tercero" && String(destino.userId) === String(sesionActual.id)) {
            throw new Error("No puedes transferir a una cuenta propia por esta vía.");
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

        const nombreTitular = modoDestino === "tercero" ? titularCuentaTercero : "";
        if (!await confirmarResumenTransferencia(origen, destino, monto, saldoOrigenNuevo, saldoDestinoNuevo, nombreTitular)) {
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
        await mostrarComprobanteFinal({
            movimiento,
            tipo: "Transferencia",
            monto,
            cuentas: [
                { etiqueta: "Cuenta origen", numero: origen.number },
                { etiqueta: "Cuenta destino", numero: destino.number }
            ],
            saldos: [
                { etiqueta: "Saldo resultante de origen", saldo: saldoOrigenNuevo },
                { etiqueta: "Saldo resultante de destino", saldo: saldoDestinoNuevo }
            ],
            onNuevaOperacion: async () => {
                form.reset();
                modoCuentasPropias.checked = true;
                modoCuentaTercero.checked = false;
                actualizarModoDestino();
                await cargarCuentas();
                cuentaOrigenSelect.focus();
            }
        });
    } catch (error) {
        mostrarError(`No fue posible completar la transferencia: ${error.message}`);
    } finally {
        actualizarDisponibilidadTransferencia();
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
        actualizarModoDestino();
    } catch (error) {
        cuentaOrigenSelect.innerHTML = '<option value="">Error al cargar cuentas</option>';
        bloquearFormulario("No se pudieron cargar tus cuentas. Verifica la conexión con el servidor.");
        mostrarError(`No fue posible cargar tus cuentas: ${error.message}`);
    }
}

inicializar();