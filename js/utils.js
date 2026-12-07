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

export function formatearMoneda(valor) {
    const formated = Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(valor)

    return formated;
}

export function enmascararCuenta(numero) {
    const cuenta = String(numero).replace(/̣\D/g, '')
    if (cuenta.length < 10) {
        return 'Número de cuenta no válido';
    }

    return `**** **** ${cuenta.slice(-4)}`
}

export function formatearFecha(fechaISO) {
    const date = new Date(fechaISO)
    const dateFormated = new Intl.DateTimeFormat('es-CO').format(date);

    return dateFormated;
}