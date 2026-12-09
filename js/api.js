const BASE_URL = "http://localhost:3000";

// Recibe el recurso(colección) que se quiere consultar y devuelve sus datos.
export async function obtener(recurso) {
    try {
        const res = await fetch(`${BASE_URL}/${recurso}`);

        if (!res.ok) {
            throw new Error(`Error HTTP: ${res.status}`);
        }

        const data = await res.json();

        return data;

    } catch (error) {
        throw new Error(`No se pudo obtener ${recurso}: ${error.message}`);
    }
}


// Recibe el recurso(colección) y los datos que se van a guardar. Devuelve el registro creado.
export async function crear(recurso, datos) {
    try {
        const res = await fetch(`${BASE_URL}/${recurso}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(datos)
        });

        if (!res.ok) {
            throw new Error(`Error HTTP: ${res.status}`);
        }

        const data = await res.json();

        return data;

    } catch (error) {
        throw new Error(`No se pudo crear en ${recurso}: ${error.message}`);
    }
}


// Recibe el recurso(colección), el ID y los datos a modificar. Devuelve el registro actualizado.
export async function actualizar(recurso, id, datos) {
    try {
        const res = await fetch(`${BASE_URL}/${recurso}/${id}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(datos)
        });

        if (!res.ok) {
            throw new Error(`Error HTTP: ${res.status}`);
        }

        const data = await res.json();

        return data;

    } catch (error) {
        throw new Error(`No se pudo actualizar ${recurso}: ${error.message}`);
    }
}


// Recibe el recurso(colección) y el ID del registro. Devuelve true si se elimina correctamente.
export async function eliminar(recurso, id) {
    try {
        const res = await fetch(`${BASE_URL}/${recurso}/${id}`, {
            method: "DELETE"
        });

        if (!res.ok) {
            throw new Error(`Error HTTP: ${res.status}`);
        }

        return true;

    } catch (error) {
        throw new Error(`No se pudo eliminar ${recurso}: ${error.message}`);
    }
}


// Busca un usuario por su correo y devuelve sus datos o null si no existe.
export async function obtenerUsuarioPorCorreo(correo) {
    const usuarios = await obtener(`users?email=${encodeURIComponent(correo)}`);

    if (usuarios.length > 0) {
        return usuarios[0];
    } else {
        return null;
    }
}


// Recibe el ID del usuario y devuelve un arreglo con sus cuentas.
export async function obtenerCuentasPorUsuario(userId) {
    const cuentas = await obtener(`accounts?userId=${encodeURIComponent(userId)}`);

    return cuentas;
}


// Busca una cuenta por su número y devuelve sus datos o null si no existe.
export async function obtenerCuentaPorNumero(numero) {
    const cuentas = await obtener(`accounts?number=${encodeURIComponent(numero)}`);

    if (cuentas.length > 0) {
        return cuentas[0];
    } else {
        return null;
    }
}


// Recibe el ID de una cuenta y devuelve sus datos.
export async function obtenerCuentaPorId(id) {
    return await obtener(`accounts/${encodeURIComponent(id)}`);
}


// Comprueba si una cuenta no está activa; puede reutilizar una cuenta recién leída.
export async function cuentaBloqueadaPorId(id, cuentaLeida = null) {
    const cuenta = cuentaLeida ?? await obtenerCuentaPorId(id);

    return !cuenta || cuenta.status !== "active";
}


// Recibe el ID de una cuenta y devuelve un arreglo con sus transacciones.
export async function obtenerTransaccionesPorCuenta(cuentaId) {
    const transacciones = await obtener(`transactions?accountId=${encodeURIComponent(cuentaId)}`);

    return transacciones;
}


// Registra una transacción y devuelve el movimiento creado por el servidor.
export async function registrarTransaccion({
    cuentaOrigen,
    cuentaDestino,
    tipo,
    monto,
    descripcion,
    ...datos
} = {}) {
    const tipoTransaccion = tipo ?? datos.type;
    const cuentaAsociada = datos.accountId ?? cuentaOrigen ?? cuentaDestino ?? null;
    const transaccion = {
        ...datos,
        accountId: cuentaAsociada,
        targetAccount: tipoTransaccion === "deposit"
            ? datos.targetAccount ?? null
            : cuentaDestino ?? datos.targetAccount ?? null,
        type: tipoTransaccion,
        amount: monto ?? datos.amount,
        description: descripcion ?? datos.description,
        date: datos.date || new Date().toISOString()
    };

    return await crear("transactions", transaccion);
}