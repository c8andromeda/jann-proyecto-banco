import { formatearMoneda, enmascararCuenta } from "./utils.js";
import { obtenerSesion } from "./session.js";
import { obtenerCuentasPorUsuario } from "./api.js";

const contenedorCuentas = document.getElementById("contenedorCuentas");
const usuario = obtenerSesion();

function validarCuenta(cuenta) {
    return (
        cuenta != null &&
        cuenta.id != null &&
        cuenta.userId != null &&
        /^\d{10,}$/.test(String(cuenta.number)) &&
        ["savings", "checking"].includes(cuenta.type) &&
        typeof cuenta.balance === "number" &&
        Number.isFinite(cuenta.balance) &&
        ["active", "blocked"].includes(cuenta.status)
    );
}

function crearTarjetaCuenta(cuenta) {
    const esAhorros = cuenta.type === "savings";
    const estaBloqueada = cuenta.status === "blocked";

    const tipoCuenta = esAhorros
        ? "Cuenta de Ahorros"
        : "Cuenta Corriente";

    const estado = estaBloqueada
        ? "Bloqueada"
        : "Activa";

    const icono = estaBloqueada
        ? "bi-lock"
        : esAhorros ? "bi-piggy-bank" : "bi-bank";

    const colorIcono = estaBloqueada
        ? "bg-danger-subtle text-danger"
        : "bg-primary-subtle text-primary";

    const colorEstado = estaBloqueada
        ? "bg-danger-subtle text-danger"
        : "bg-success-subtle text-success";

    const textoSaldo = estaBloqueada
        ? "Saldo retenido"
        : "Saldo disponible";

    const colorSaldo = estaBloqueada
        ? "text-secondary"
        : "text-primary";

    return `
        <div class="col-md-4">
            <div class="card h-100">
                <div class="card-body">

                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <i class="bi ${icono} ${colorIcono} p-2 rounded"></i>

                        <span class="badge rounded-pill ${colorEstado}">
                            ${estado}
                        </span>
                    </div>

                    <h3 class="card-title mb-1">${tipoCuenta}</h3>
                    <p class="card-text">No. ${enmascararCuenta(cuenta.number)}</p>

                    <small>${textoSaldo}</small>
                    <h2 class="${colorSaldo}">${formatearMoneda(cuenta.balance)} COP</h2>

                    <hr>

                    <div class="d-flex justify-content-between">
                        ${estaBloqueada
                            ? '<span class="text-danger">Operaciones restringidas</span>'
                            : '<a href="#" class="text-dark">Transferir</a>'
                        }

                        <a href="#" class="text-primary">
                            ${estaBloqueada ? "Gestionar" : "Ver detalle"}
                            <i class="bi bi-arrow-right"></i>
                        </a>
                    </div>

                </div>
            </div>
        </div>
    `;
}

function mostrarCuentas(cuentas) {
    if (cuentas.length === 0) {
        contenedorCuentas.innerHTML = `
            <div class="col-12">
                <div class="card text-center">
                    <div class="card-body">
                        <i class="bi bi-wallet2 fs-1 text-primary"></i>

                        <h3 class="mt-3">Aún no tienes cuentas</h3>

                        <p class="card-text">
                            Abre tu primera cuenta bancaria para comenzar.
                        </p>
                    </div>
                </div>
            </div>
        `;

        return;
    }

    const tarjetas = cuentas.map(cuenta => crearTarjetaCuenta(cuenta));
    const html = tarjetas.join("");

    contenedorCuentas.innerHTML = html;
}

async function cargarCuentas() {
    if (!usuario || usuario.id == null) {
        return;
    }

    try {
        const cuentas = await obtenerCuentasPorUsuario(usuario.id);

        if (!Array.isArray(cuentas)) {
            throw new Error("La respuesta de la API no es un arreglo.");
        }

        const cuentasValidas = cuentas.every(cuenta =>
            validarCuenta(cuenta) &&
            String(cuenta.userId) === String(usuario.id)
        );

        if (!cuentasValidas) {
            throw new Error("Se encontraron cuentas con datos inválidos.");
        }

        mostrarCuentas(cuentas);

    } catch (error) {
        console.error("Error al cargar las cuentas:", error);

        contenedorCuentas.innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger" role="alert">
                    <i class="bi bi-exclamation-triangle me-2"></i>
                    No se pudieron cargar tus cuentas.
                    Inténtalo nuevamente más tarde.
                </div>
            </div>
        `;
    }
}

cargarCuentas();
