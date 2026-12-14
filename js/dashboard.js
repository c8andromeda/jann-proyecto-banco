import {
    obtener,
    obtenerCuentasPorUsuario,
    obtenerMovimientosUsuario
} from "./api.js";
import { mostrarError } from "./alertas.js";
import { obtenerSesion } from "./session.js";
import {
    formatearMoneda,
    formatearFecha,
    enmascararCuenta
} from "./utils.js";

const detalleCuentas = document.getElementById("detalle-cuentas");
const saludo = document.getElementById("saludo");
const resumen = document.getElementById("resumen");
const saldo = document.getElementById("saldo");
const accountsContainer = document.getElementById("accounts-container");
const transactionsContainer = document.getElementById("transactions-container");

function escaparHtml(texto) {
    return String(texto ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function obtenerEtiquetaMovimiento(movimiento, esIngreso) {
    if (movimiento.type === "deposit" || movimiento.type === "deposito") {
        return "Depósito";
    }
    if (movimiento.type === "withdrawal" || movimiento.type === "retiro") {
        return "Retiro";
    }
    if (movimiento.type === "transfer" || movimiento.type === "transferencia") {
        return esIngreso ? "Transferencia recibida" : "Transferencia enviada";
    }
    return "Movimiento";
}

function obtenerIconoMovimiento(movimiento) {
    if (movimiento.type === "deposit" || movimiento.type === "deposito") {
        return "bi-arrow-down-left-circle";
    }
    if (movimiento.type === "withdrawal" || movimiento.type === "retiro") {
        return "bi-arrow-up-right-circle";
    }
    if (movimiento.type === "transfer" || movimiento.type === "transferencia") {
        return "bi-arrow-left-right";
    }
    return "bi-cash";
}

function renderizarMovimientos(cuentasUsuario, movimientosUsuario) {
    const ultimosMovimientos = movimientosUsuario.slice(0, 5);

    if (ultimosMovimientos.length === 0) {
        transactionsContainer.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-secondary py-4">
                    No tienes movimientos registrados.
                </td>
            </tr>
        `;
        return;
    }

    transactionsContainer.innerHTML = ultimosMovimientos.map((movimiento) => {
        const esIngreso = movimiento.tipoMovimiento === "ingreso";
        const tipo = obtenerEtiquetaMovimiento(movimiento, esIngreso);
        const icono = obtenerIconoMovimiento(movimiento);
        const signo = esIngreso ? "+" : "-";

        const idCuentaAsociada = esIngreso && (movimiento.type === "transfer" || movimiento.type === "transferencia")
            ? (movimiento.targetAccount ?? movimiento.accountId)
            : movimiento.accountId;

        const cuenta = cuentasUsuario.find(
            (item) => String(item.id) === String(idCuentaAsociada)
        );

        const cuentaEnmascarada = cuenta
            ? enmascararCuenta(cuenta.number)
            : "Cuenta no disponible";

        const valor = formatearMoneda(movimiento.amount);
        const fecha = formatearFecha(movimiento.date);
        const subtitulo = movimiento.description ? escaparHtml(movimiento.description) : tipo;

        return `
            <tr>
                <td class="ps-3">
                    <div class="d-flex align-items-center gap-2">
                        <i class="bi ${icono} fs-4 ${esIngreso ? "text-success" : "text-danger"}"></i>

                        <div>
                            <p class="fw-semibold mb-0">
                                ${tipo}
                            </p>

                            <small class="text-secondary">
                                ${subtitulo}
                            </small>
                        </div>
                    </div>
                </td>

                <td>
                    <small class="text-secondary">
                        ${cuentaEnmascarada}
                    </small>
                </td>

                <td>
                    <small class="text-secondary">
                        ${fecha}
                    </small>
                </td>

                <td class="text-end pe-3 fw-semibold ${esIngreso ? "text-success" : "text-danger"}">
                    ${signo}${valor}
                </td>
            </tr>
        `;
    }).join("");
}

function renderizarCuentas(cuentasUsuario) {
    if (cuentasUsuario.length === 0) {
        accountsContainer.innerHTML = `
            <div class="col-12">
                <p class="text-secondary text-center py-4">
                    No tienes cuentas bancarias registradas.
                </p>
            </div>
        `;
        return;
    }

    const tipoCuenta = {
        savings: "Cuenta de ahorros",
        checking: "Cuenta corriente"
    };

    const estadoCuenta = {
        active: "Activa",
        blocked: "Bloqueada"
    };

    accountsContainer.innerHTML = cuentasUsuario.map((cuenta) => {
        const bloqueada = cuenta.status === "blocked";
        const tipo = tipoCuenta[cuenta.type] || "Tipo desconocido";
        const estado = estadoCuenta[cuenta.status] || "Estado desconocido";
        const numeroCuenta = enmascararCuenta(cuenta.number);
        const saldoCuenta = formatearMoneda(cuenta.balance);
        const urlDetalle = `./detalleCuenta.html?id=${encodeURIComponent(cuenta.id)}`;

        return `
            <div class="col">
                <div class="card account-card h-100">
                    <div class="card-body">

                        <div class="d-flex justify-content-between align-items-center mb-1">
                            <h3 class="small fw-semibold mb-0">
                                ${tipo}
                            </h3>

                            <span class="badge rounded-pill account-status ${
                                cuenta.status === "active"
                                    ? "status-active"
                                    : bloqueada
                                        ? "status-blocked"
                                        : "bg-secondary"
                            }">
                                ${estado}
                            </span>
                        </div>

                        <p class="account-number mb-3">
                            ${numeroCuenta}
                        </p>

                        <div>
                            <p class="text-secondary small mb-0">
                                ${bloqueada ? "Saldo retenido" : "Saldo disponible"}
                            </p>

                            <p class="account-balance mb-3">
                                ${saldoCuenta}
                            </p>
                        </div>

                        <hr class="my-2">

                        <div class="d-flex justify-content-end">
                            <a href="${urlDetalle}" class="account-action text-primary">
                                ${bloqueada
                                    ? 'Desbloquear <i class="bi bi-lock"></i>'
                                    : 'Ver detalle <i class="bi bi-arrow-right"></i>'
                                }
                            </a>
                        </div>

                    </div>
                </div>
            </div>
        `;
    }).join("");
}

function contarPorEstado(accounts) {
    const activas = accounts.filter((a) => a.status === "active").length;
    const bloqueadas = accounts.filter((a) => a.status === "blocked").length;
    return { activas, bloqueadas };
}

function calcularSaldo(accounts) {
    return accounts.reduce((total, account) => total + Number(account.balance), 0);
}

async function inicializar() {
    const sesion = obtenerSesion();

    if (!sesion || sesion.id == null) {
        saludo.textContent = "Bienvenido";
        resumen.textContent = "";
        saldo.textContent = "$0 COP";
        accountsContainer.innerHTML = "";
        transactionsContainer.innerHTML = "";
        return;
    }

    try {
        const [user, accounts, movimientosUsuario] = await Promise.all([
            obtener(`users/${encodeURIComponent(sesion.id)}`),
            obtenerCuentasPorUsuario(sesion.id),
            obtenerMovimientosUsuario(sesion.id)
        ]);

        const nombreUsuario = user?.name || sesion.name || "Cliente";
        saludo.textContent = `Hola, ${nombreUsuario}`;

        const fechaFormateada = new Date().toLocaleDateString("es-CO", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });

        resumen.textContent = `Resumen de tus productos financieros al ${fechaFormateada}.`;

        const saldoTotal = calcularSaldo(accounts);
        saldo.textContent = `${formatearMoneda(saldoTotal)} COP`;

        const { activas, bloqueadas } = contarPorEstado(accounts);
        detalleCuentas.textContent =
            `Incluye ${activas} ${activas === 1 ? "cuenta activa" : "cuentas activas"}` +
            ` y ${bloqueadas} ${bloqueadas === 1 ? "cuenta bloqueada" : "cuentas bloqueadas"} temporalmente.`;

        renderizarCuentas(accounts);
        renderizarMovimientos(accounts, movimientosUsuario);
    } catch (error) {
        console.error("Error al inicializar el dashboard:", error);
        mostrarError("No fue posible cargar la información del dashboard.");
    }
}

inicializar();
