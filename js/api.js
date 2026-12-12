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

// Actualiza el estado de una cuenta y devuelve la cuenta actualizada.
export async function actualizarEstadoCuenta(id, estado) {
    if (estado !== "active" && estado !== "blocked") {
        throw new Error("Estado de cuenta inválido.");
    }

    return await actualizar("accounts", encodeURIComponent(id), {
        status: estado
    });
}


// Comprueba si una cuenta está bloqueada.
export function cuentaBloqueada(cuenta) {
    return cuenta.status === "blocked";
}

// Consulta la cuenta por su ID si no se proporciona una cuenta previamente leída.
export async function cuentaBloqueadaPorId(id, cuentaLeida = null) {
    const cuenta = cuentaLeida ?? await obtenerCuentaPorId(id);

    if (!cuenta || cuenta.status !== "active") {
        return true;
    }

    return false;
}


// Recibe el ID de una cuenta y devuelve un arreglo con sus transacciones.
export async function obtenerTransaccionesPorCuenta(cuentaId) {
    const transacciones = await obtener(`transactions?accountId=${encodeURIComponent(cuentaId)}`);

    return transacciones;
}

export async function obtenerMovimientosCuenta(cuentaId) {
    const movimientosOrigen = await obtenerTransaccionesPorCuenta(cuentaId);

    const movimientosDestino = await obtener(
        `transactions?targetAccount=${encodeURIComponent(cuentaId)}`
    );

    const movimientos = movimientosOrigen.concat(movimientosDestino);

    const idsVistos = [];
    const movimientosUnicos = [];

    for (const movimiento of movimientos) {
        const id = String(movimiento.id);

        if (!idsVistos.includes(id)) {
            const tipoMovimiento = clasificarMovimientoCuenta(movimiento, cuentaId);

            if (tipoMovimiento !== null) {
                movimiento.tipoMovimiento = tipoMovimiento;

                idsVistos.push(id);
                movimientosUnicos.push(movimiento);
            }
        }
    }

    movimientosUnicos.sort((a, b) => {
        const fechaA = new Date(a.date);
        const fechaB = new Date(b.date);

        return fechaB - fechaA;
    });

    return movimientosUnicos;
}

function clasificarMovimientoCuenta(movimiento, cuentaId) {
    if (movimiento.type === "deposit") {
        return "ingreso";
    }

    if (movimiento.type === "withdrawal" || movimiento.type === "retiro") {
        return "egreso";
    }

    if (movimiento.type === "transfer" || movimiento.type === "transferencia") {
        if (String(movimiento.accountId) === String(cuentaId)) {
            return "egreso";
        }

        if (String(movimiento.targetAccount) === String(cuentaId)) {
            return "ingreso";
        }
    }

    return null;
}

// Devuelve los movimientos de todas las cuentas del usuario, vistos desde su perspectiva.
// Devuelve los movimientos de todas las cuentas del usuario, vistos desde su perspectiva.
export async function obtenerMovimientosUsuario(userId) {
    const cuentas = await obtenerCuentasPorUsuario(userId);
    if (cuentas.length === 0) {
        return [];
    }

    const idsCuentas = cuentas.map((cuenta) => String(cuenta.id));
    const idsVistos = new Set();
    const movimientos = [];

    for (const cuenta of cuentas) {
        // Transacciones donde la cuenta es la dueña (accountId) o la receptora (targetAccount)
        const grupos = await Promise.all([
            obtenerTransaccionesPorCuenta(cuenta.id),
            obtener(`transactions?targetAccount=${encodeURIComponent(cuenta.id)}`)
        ]);

        for (const transaccion of grupos.flat()) {
            // Evita repetir una transacción que ya procesamos
            if (idsVistos.has(transaccion.id)) {
                continue;
            }
            idsVistos.add(transaccion.id);

            const tipoMovimiento = clasificarMovimiento(transaccion, idsCuentas);
            if (!tipoMovimiento) {
                continue;
            }

            const { description, ...movimiento } = transaccion;
            movimientos.push({ ...movimiento, tipoMovimiento });
        }
    }

    return movimientos.sort((a, b) => new Date(b.date) - new Date(a.date));
}

// Decide si una transacción es ingreso o egreso para el usuario. Devuelve null si no le pertenece.
function clasificarMovimiento(transaccion, idsCuentas) {
    if (transaccion.type === "deposit") {
        return "ingreso";
    }

    const origenEsDelUsuario = idsCuentas.includes(String(transaccion.accountId));
    const destinoEsDelUsuario = idsCuentas.includes(String(transaccion.targetAccount));

    if (transaccion.type === "withdrawal" || origenEsDelUsuario) {
        return "egreso";
    }
    if (destinoEsDelUsuario) {
        return "ingreso";
    }
    return null;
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