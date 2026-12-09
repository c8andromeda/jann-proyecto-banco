import { obtener } from "./api.js";
import { formatearMoneda } from "./utils.js";

sessionStorage.setItem('user', 1);

const saludo = document.getElementById('saludo');
const resumen = document.getElementById('resumen');
const saldo = document.getElementById('saldo');

async function obtenerUsuario() {
    const data = await obtener('users');

    const user = data.find(element =>
        element.id == sessionStorage.getItem('user')
    );

    return user;
}

async function obtenerCuentas() {
    const data = await obtener('accounts');
    const userId = Number(sessionStorage.getItem('user'));

    return data.filter(account => account.userId === userId);
}

const user = await obtenerUsuario();

saludo.textContent = `Hola, ${user.name}`

const fechaActual = new Date();

const fechaFormateada = fechaActual.toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
});

resumen.textContent = `Resumen de tus productos financieros al ${fechaFormateada}.`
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

const saldoConso = await saldoConsolidado();
saldo.textContent = `${saldoConso} COP`

const detalleCuentas = document.getElementById('detalle-cuentas');

function contarPorEstado(accounts) {
    const activas = accounts.filter(a => a.status === 'active').length;
    const bloqueadas = accounts.filter(a => a.status === 'blocked').length;
    return { activas, bloqueadas };
}

function calcularSaldo(accounts) {
    return accounts.reduce((total, account) => total + account.balance, 0);
}

const accounts = await obtenerCuentas();

saldo.textContent = `${formatearMoneda(calcularSaldo(accounts))} COP`;

const { activas, bloqueadas } = contarPorEstado(accounts);

detalleCuentas.textContent =
    `Incluye ${activas} ${activas === 1 ? 'cuenta activa' : 'cuentas activas'}` +
    ` y ${bloqueadas} ${bloqueadas === 1 ? 'cuenta bloqueada' : 'cuentas bloqueadas'} temporalmente.`;