import {
    filtrarMovimientos,
    obtenerCuentasPorUsuario,
    obtenerMovimientosUsuario
} from "./api.js";
import { obtenerSesion } from "./session.js";

const cuentaFiltro = document.getElementById("cuentaFiltro");
const tipoFiltro = document.getElementById("tipoFiltro");
const fechaDesde = document.getElementById("fechaDesde");
const fechaHasta = document.getElementById("fechaHasta");
const formularioFiltros = document.getElementById("filtrosForm");
const botonLimpiar = document.getElementById("limpiarFiltros");
const avisoFechas = document.getElementById("avisoFechas");
const alerta = document.getElementById("alerta");
const listaMovimientos = document.getElementById("listaMovimientos");
const cantidadMovimientos = document.getElementById("cantidadMovimientos");
const botonAnterior = document.getElementById("paginaAnterior");
const botonSiguiente = document.getElementById("paginaSiguiente");
const indicadorPagina = document.getElementById("indicadorPagina");

const MOVIMIENTOS_POR_PAGINA = 10;
let paginaActual = 1;

const formatoFecha = new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short"
});
const formatoMoneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
});

let cuentasUsuario = [];
let movimientosUsuario = [];

function mostrarAlerta(mensaje) {
    alerta.textContent = mensaje;
    alerta.classList.remove("d-none");
}

function agregarCelda(fila, texto, clase = "") {
    const celda = document.createElement("td");
    celda.textContent = texto;
    if (clase) {
        celda.className = clase;
    }
    fila.appendChild(celda);
}

function esTransferencia(movimiento) {
    return movimiento.type === "transfer" || movimiento.type === "transferencia";
}

function esIngreso(movimiento, cuentaSeleccionada) {
    if (movimiento.type === "deposit" || movimiento.type === "deposito") {
        return true;
    }
    if (movimiento.type === "withdrawal" || movimiento.type === "retiro") {
        return false;
    }

    if (esTransferencia(movimiento) && cuentaSeleccionada) {
        const destino = movimiento.cuentaDestino ?? movimiento.targetAccount;
        return String(destino) === String(cuentaSeleccionada);
    }

    return movimiento.tipoMovimiento === "ingreso";
}

function obtenerNombreMovimiento(movimiento, ingreso) {
    if (movimiento.type === "deposit" || movimiento.type === "deposito") {
        return "Depósito";
    }
    if (movimiento.type === "withdrawal" || movimiento.type === "retiro") {
        return "Retiro";
    }
    if (esTransferencia(movimiento)) {
        return ingreso ? "Transferencia recibida" : "Transferencia enviada";
    }
    return movimiento.type || "Movimiento";
}

function obtenerDescripcion(movimiento) {
    return movimiento.description || movimiento.descripcion || "Sin descripción";
}

function obtenerCuentaMovimiento(movimiento, ingreso, cuentaSeleccionada) {
    let idCuenta = cuentaSeleccionada;
    if (!idCuenta) {
        if (movimiento.type === "deposit" || movimiento.type === "deposito"
            || movimiento.type === "withdrawal" || movimiento.type === "retiro") {
            idCuenta = movimiento.accountId;
        } else {
            idCuenta = ingreso
                ? (movimiento.targetAccount ?? movimiento.accountId)
                : movimiento.accountId;
        }
    }

    const cuenta = cuentasUsuario.find((item) => String(item.id) === String(idCuenta));
    return cuenta ? `Cuenta • ${cuenta.number}` : "Cuenta";
}

function paginar(lista, pagina, limite = MOVIMIENTOS_POR_PAGINA) {
    const totalPaginas = Math.max(1, Math.ceil(lista.length / limite));
    const paginaValida = Math.max(1, Math.min(pagina, totalPaginas));
    const inicio = (paginaValida - 1) * limite;

    return {
        elementos: lista.slice(inicio, inicio + limite),
        totalPaginas,
        pagina: paginaValida
    };
}

function actualizarPaginacion(totalPaginas) {
    indicadorPagina.textContent = `Página ${paginaActual} de ${totalPaginas}`;
    botonAnterior.disabled = paginaActual <= 1;
    botonSiguiente.disabled = paginaActual >= totalPaginas;
}

function mostrarMovimientos(movimientos) {
    listaMovimientos.replaceChildren();
    cantidadMovimientos.textContent = `${movimientos.length} movimiento${movimientos.length === 1 ? "" : "s"}`;

    const { elementos, totalPaginas, pagina } = paginar(movimientos, paginaActual);
    paginaActual = pagina;
    actualizarPaginacion(totalPaginas);

    if (movimientos.length === 0) {
        const fila = document.createElement("tr");
        agregarCelda(fila, "No hay movimientos", "text-center text-secondary py-4");
        fila.firstElementChild.colSpan = 5;
        listaMovimientos.appendChild(fila);
        return;
    }

    const cuentaSeleccionada = cuentaFiltro.value;

    for (const movimiento of elementos) {
        const fila = document.createElement("tr");
        const ingreso = esIngreso(movimiento, cuentaSeleccionada);
        const fecha = new Date(movimiento.date);
        const fechaTexto = Number.isNaN(fecha.getTime()) ? "Fecha no disponible" : formatoFecha.format(fecha);
        const monto = formatoMoneda.format(Number(movimiento.amount));

        agregarCelda(fila, fechaTexto);
        agregarCelda(fila, obtenerDescripcion(movimiento));
        agregarCelda(fila, obtenerCuentaMovimiento(movimiento, ingreso, cuentaSeleccionada));
        agregarCelda(fila, obtenerNombreMovimiento(movimiento, ingreso));
        agregarCelda(
            fila,
            `${ingreso ? "+" : "-"}${monto}`,
            `text-end fw-semibold ${ingreso ? "text-success" : "text-danger"}`
        );
        listaMovimientos.appendChild(fila);
    }
}

function aplicarFiltros() {
    if (fechaDesde.value && fechaHasta.value && fechaHasta.value < fechaDesde.value) {
        avisoFechas.classList.remove("d-none");
        mostrarMovimientos([]);
        return;
    }

    avisoFechas.classList.add("d-none");
    const movimientosFiltrados = filtrarMovimientos(movimientosUsuario, {
        cuentaId: cuentaFiltro.value,
        tipo: tipoFiltro.value,
        desde: fechaDesde.value,
        hasta: fechaHasta.value
    });
    mostrarMovimientos(movimientosFiltrados);
}

function cambiarPagina(desplazamiento) {
    paginaActual += desplazamiento;
    aplicarFiltros();
}

function cargarOpcionesCuentas() {
    for (const cuenta of cuentasUsuario) {
        const opcion = document.createElement("option");
        opcion.value = cuenta.id;
        opcion.textContent = `Cuenta • ${cuenta.number}`;
        cuentaFiltro.appendChild(opcion);
    }
}

formularioFiltros.addEventListener("change", () => {
    paginaActual = 1;
    aplicarFiltros();
});

botonLimpiar.addEventListener("click", () => {
    formularioFiltros.reset();
    paginaActual = 1;
    aplicarFiltros();
});

botonAnterior.addEventListener("click", () => cambiarPagina(-1));
botonSiguiente.addEventListener("click", () => cambiarPagina(1));

async function inicializar() {
    const sesion = obtenerSesion();
    if (!sesion) {
        mostrarAlerta("Inicia sesión para consultar tus movimientos.");
        formularioFiltros.querySelectorAll("select, input, button").forEach((control) => {
            control.disabled = true;
        });
        mostrarMovimientos([]);
        return;
    }

    try {
        [cuentasUsuario, movimientosUsuario] = await Promise.all([
            obtenerCuentasPorUsuario(sesion.id),
            obtenerMovimientosUsuario(sesion.id)
        ]);
        cargarOpcionesCuentas();
        aplicarFiltros();
    } catch (error) {
        mostrarAlerta(`No fue posible cargar tus movimientos: ${error.message}`);
        mostrarMovimientos([]);
    }
}

inicializar();