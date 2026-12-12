import { validarCuenta } from "./utils.js";
import { obtenerSesion } from "./session.js";
import { obtenerCuentasPorUsuario } from "./api.js";
import { crearTarjetaCuenta } from "./tarjetaCuenta.js";

const contenedorCuentas = document.getElementById("contenedorCuentas");
const usuario = obtenerSesion();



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
