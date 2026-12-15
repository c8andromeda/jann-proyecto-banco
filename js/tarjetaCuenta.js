import { formatearMoneda, enmascararCuenta } from "./utils.js";

export function crearTarjetaCuenta(cuenta) {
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
            : '<a href="./transferir.html" class="text-dark">Transferir</a>'
        }

                        <a href="./detalleCuenta.html?id=${encodeURIComponent(cuenta.id)}" class="text-primary">
    ${estaBloqueada ? "Gestionar" : "Ver detalle"}
    <i class="bi bi-arrow-right"></i>
</a>
                    </div>

                </div>
            </div>
        </div>
    `;
}