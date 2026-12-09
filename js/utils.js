export function validarMonto(valor, saldo) {
    const texto = String(valor ?? "").trim();

    if (texto === "") {
        return { valido: false, mensaje: "Debes ingresar un monto." };
    }

    const monto = Number(texto);

    if (!Number.isFinite(monto)) {
        return { valido: false, mensaje: "Ingresa un monto numérico válido." };
    }

    if (monto === 0) {
        return { valido: false, mensaje: "El monto debe ser mayor a $0." };
    }

    if (monto < 0) {
        return { valido: false, mensaje: "El monto no puede ser negativo." };
    }

    if (!/^\d+(\.\d{1,2})?$/.test(texto)) {
        return { valido: false, mensaje: "El monto debe tener máximo 2 decimales." };
    }

    if (monto > Number(saldo)) {
        return { valido: false, mensaje: "El monto no puede superar el saldo disponible." };
    }

    return { valido: true, mensaje: "" };
}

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