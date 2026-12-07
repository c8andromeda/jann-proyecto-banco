import { obtener } from "./api.js";

// Calcula la edad actual según la fecha de nacimiento
export function calcularEdad(fechaNacimiento) {
    const hoy = new Date();
    const nacimiento = new Date(fechaNacimiento + "T00:00:00");

    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const diferenciaMes = hoy.getMonth() - nacimiento.getMonth();

    if (diferenciaMes < 0 || (diferenciaMes === 0 && hoy.getDate() < nacimiento.getDate())) {
        edad--;
    }

    return edad;
}

// Convierte un número a formato de pesos colombianos sin decimales
export function formatearMoneda(valor) {
    const formated = Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(valor)

    return formated;
}

// Oculta la cuenta y deja visibles solo los últimos 4 dígitos
export function enmascararCuenta(numero) {
    const cuenta = String(numero).replace(/̣\D/g, '')
    if (cuenta.length < 10) {
        return 'Número de cuenta no válido';
    }

    return `**** **** ${cuenta.slice(-4)}`
}

// Formatea una fecha ISO al formato de Colombia
export function formatearFecha(fechaISO) {
    const date = new Date(fechaISO);
    const dateFormated = new Intl.DateTimeFormat('es-CO', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    }).format(date);

    return dateFormated;
}

// Crea un número de cuenta de 12 dígitos que no esté repetido
export async function generarNumeroCuenta() {
    const data = await obtener('accounts');

    let number;
    let existe;

    do {
        number = Math.floor(100000000000 + Math.random() * 900000000000);

        existe = data.some(item => item.number === number);

    } while (existe);

    return number;
}