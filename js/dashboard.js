import { obtener } from "./api.js";
import {
    formatearMoneda,
    formatearFecha,
    enmascararCuenta
} from "./utils.js";

const detalleCuentas = document.getElementById('detalle-cuentas');
const saludo = document.getElementById('saludo');
const resumen = document.getElementById('resumen');
const saldo = document.getElementById('saldo');
const userR = JSON.parse(sessionStorage.getItem('sesion'))

const accountsContainer = document.getElementById('accounts-container');
const transactionsContainer = document.getElementById('transactions-container');

async function cargarMovimientos() {
    try {
        // Obtenemos las cuentas y los movimientos
        const [cuentas, movimientos] = await Promise.all([
            obtener('accounts'),
            obtener('transactions')
        ]);

        // Filtramos las cuentas del usuario
        const cuentasUsuario = cuentas.filter(
            cuenta => cuenta.userId == userR.id
        );

        // Obtenemos los identificadores de sus cuentas
        const idsCuentas = cuentasUsuario.map(cuenta => String(cuenta.id));

        // Filtramos los movimientos asociados a esas cuentas
        const movimientosUsuario = movimientos.filter(
            movimiento => idsCuentas.includes(String(movimiento.accountId))
        );

        // Ordenamos los movimientos del más reciente al más antiguo
        movimientosUsuario.sort(
            (a, b) => new Date(b.date) - new Date(a.date)
        );

        // Seleccionamos únicamente los últimos 5 movimientos
        const ultimosMovimientos = movimientosUsuario.slice(0, 5);

        // Validamos si existen movimientos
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

        // Generamos las filas de la tabla
        transactionsContainer.innerHTML = ultimosMovimientos.map(movimiento => {

            const tiposMovimiento = {
                deposit: 'Depósito',
                withdrawal: 'Retiro',
                transfer: 'Transferencia'
            };

            const iconosMovimiento = {
                deposit: 'bi-arrow-down-left-circle',
                withdrawal: 'bi-arrow-up-right-circle',
                transfer: 'bi-arrow-left-right'
            };

            const cuenta = cuentasUsuario.find(
                item => item.id === String(movimiento.accountId)
            );

            const tipo = tiposMovimiento[movimiento.type] || 'Movimiento';
            const icono = iconosMovimiento[movimiento.type] || 'bi-cash';

            const esIngreso = movimiento.type === 'deposit';
            const signo = esIngreso ? '+' : '-';

            const cuentaEnmascarada = cuenta
                ? enmascararCuenta(cuenta.number)
                : 'Cuenta no disponible';

            const valor = formatearMoneda(movimiento.amount);
            const fecha = formatearFecha(movimiento.date);

            return `
                <tr>
                    <td class="ps-3">
                        <div class="d-flex align-items-center gap-2">
                            <i class="bi ${icono} fs-4 ${esIngreso ? 'text-success' : 'text-danger'
                }"></i>

                            <div>
                                <p class="fw-semibold mb-0">
                                    ${tipo}
                                </p>

                                <small class="text-secondary">
                                    ${movimiento.description}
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

                    <td class="text-end pe-3 fw-semibold ${esIngreso ? 'text-success' : 'text-danger'
                }">
                        ${signo}${valor}
                    </td>
                </tr>
            `;
        }).join('');

    } catch (error) {
        console.error('Error al cargar los movimientos:', error);

        transactionsContainer.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-danger py-4">
                    No fue posible cargar tus movimientos.
                </td>
            </tr>
        `;
    }
}

async function cargarCuentas() {
    try {
        const cuentas = await obtener('accounts');

        // Filtramos únicamente las cuentas del usuario
        const cuentasUsuario = cuentas.filter(
            cuenta => cuenta.userId == userR.id
        );

        // Si el usuario no tiene cuentas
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

        // Generamos las tarjetas de las cuentas
        accountsContainer.innerHTML = cuentasUsuario.map(cuenta => {

            const tipoCuenta = {
                savings: 'Cuenta de ahorros',
                checking: 'Cuenta corriente'
            };

            const estadoCuenta = {
                active: 'Activa',
                blocked: 'Bloqueada'
            };

            const bloqueada = cuenta.status === 'blocked';

            const tipo = tipoCuenta[cuenta.type] || 'Tipo desconocido';
            const estado = estadoCuenta[cuenta.status] || 'Estado desconocido';

            const numeroCuenta = enmascararCuenta(cuenta.number);
            const saldo = formatearMoneda(cuenta.balance);

            return `
            <div class="col">
            <div class="card account-card h-100">
            <div class="card-body">
            
            <div class="d-flex justify-content-between align-items-center mb-1">
            <h3 class="small fw-semibold mb-0">
            ${tipo}
            </h3>
            
            <span class="badge rounded-pill account-status ${cuenta.status === 'active'
                    ? 'status-active'
                    : bloqueada
                        ? 'status-blocked'
                        : 'bg-secondary'
                }">
            ${estado}
            </span>
            </div>
            
            <p class="account-number mb-3">
            ${numeroCuenta}
            </p>
            
            <div>
            <p class="text-secondary small mb-0">
            ${bloqueada ? 'Saldo retenido' : 'Saldo disponible'}
            </p>
            
            <p class="account-balance mb-3">
            ${saldo}
            </p>
            </div>
            
            <hr class="my-2">
            
            <div class="d-flex justify-content-end">
            ${bloqueada
                    ? `<a href="#" class="account-action">
                Desbloquear <i class="bi bi-lock"></i>
                </a>`
                    : `<a href="#" class="account-action">
                Ver detalle <i class="bi bi-arrow-right"></i>
                </a>`
                }
            </div>
            
            </div>
            </div>
            </div>
            `;
        }).join('');

    } catch (error) {
        console.error('Error al cargar las cuentas:', error);

        accountsContainer.innerHTML = `
        <div class="col-12">
        <p class="text-danger text-center py-4">
        No fue posible cargar tus cuentas bancarias.
        </p>
        </div>
        `;
    }
}

async function obtenerUsuario() {
    const data = await obtener('users');

    const user = data.find(element =>
        element.id == userR.id
    );

    return user;
}

async function obtenerCuentas() {
    const data = await obtener('accounts');
    const userId = Number(userR.id);

    return data.filter(account => account.userId === userId);
}

async function saldoConsolidado() {
    const accounts = await obtenerCuentas();
    const valConsolidado = accounts.reduce((accum, account) => {
        accum += account.balance;
        return accum;
    }, 0);

    console.log(accounts);

    const valor = formatearMoneda(valConsolidado);

    return valor;

}


function contarPorEstado(accounts) {
    const activas = accounts.filter(a => a.status === 'active').length;
    const bloqueadas = accounts.filter(a => a.status === 'blocked').length;
    return { activas, bloqueadas };
}

function calcularSaldo(accounts) {
    return accounts.reduce((total, account) => total + account.balance, 0);
}

async function inicializar() {

    // Verificamos si existe una sesión
    if (!userR) {
        alert("Inicia sesión para consultar tu información.");

        saludo.textContent = "Bienvenido";
        resumen.textContent = "";
        saldo.textContent = "$0 COP";

        accountsContainer.innerHTML = "";
        transactionsContainer.innerHTML = "";

        return;
    }

    try {

        // Obtenemos toda la información necesaria
        const [user, accounts, transactions] = await Promise.all([
            obtenerUsuario(),
            obtenerCuentas(),
            obtener('transactions')
        ]);

        // Filtramos los movimientos del usuario
        const idsCuentas = accounts.map(account => String(account.id));

        const movimientosUsuario = transactions.filter(
            transaction => idsCuentas.includes(String(transaction.accountId))
        );

        // Actualizamos el saludo
        saludo.textContent = `Hola, ${user.name}`;

        // Actualizamos la fecha del resumen
        const fechaActual = new Date();

        const fechaFormateada = fechaActual.toLocaleDateString('es-CO', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });

        resumen.textContent =
            `Resumen de tus productos financieros al ${fechaFormateada}.`;

        // Calculamos el saldo consolidado
        const saldoTotal = calcularSaldo(accounts);

        saldo.textContent =
            `${formatearMoneda(saldoTotal)} COP`;

        // Contamos las cuentas según su estado
        const { activas, bloqueadas } = contarPorEstado(accounts);

        detalleCuentas.textContent =
            `Incluye ${activas} ${activas === 1 ? 'cuenta activa' : 'cuentas activas'}` +
            ` y ${bloqueadas} ${bloqueadas === 1 ? 'cuenta bloqueada' : 'cuentas bloqueadas'} temporalmente.`;

        // Cargamos las cuentas y los movimientos
        await Promise.all([
            cargarCuentas(),
            cargarMovimientos()
        ]);

    } catch (error) {

        console.error("Error al inicializar el dashboard:", error);

        alert("No fue posible cargar la información del dashboard.");

    }
}

inicializar();