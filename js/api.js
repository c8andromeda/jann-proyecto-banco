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


// Recibe el ID de una cuenta y devuelve un arreglo con sus transacciones.
export async function obtenerTransaccionesPorCuenta(cuentaId) {
    const transacciones = await obtener(`transactions?accountId=${encodeURIComponent(cuentaId)}`);

    return transacciones;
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

function obtenerTipoFiltro(movimiento, cuentaId) {
    if (movimiento.type === "deposit") {
        return "deposito";
    }
    if (movimiento.type === "withdrawal") {
        return "retiro";
    }
    if (movimiento.type === "transfer" || movimiento.type === "transferencia") {
        if (cuentaId) {
            return String(movimiento.accountId) === String(cuentaId)
                ? "transferencia enviada"
                : "transferencia recibida";
        }
        return movimiento.tipoMovimiento === "egreso"
            ? "transferencia enviada"
            : "transferencia recibida";
    }
    return "";
}

// Filtra los movimientos que ya están cargados en la página.
export function filtrarMovimientos(lista, filtros = {}) {
    const { cuentaId = "", tipo = "", desde = "", hasta = "" } = filtros;
    if (desde && hasta && hasta < desde) {
        return [];
    }

    return lista.filter((movimiento) => {
        const cuentaCoincide = !cuentaId
            || String(movimiento.accountId) === String(cuentaId)
            || String(movimiento.targetAccount) === String(cuentaId);
        if (!cuentaCoincide) {
            return false;
        }

        if (tipo && obtenerTipoFiltro(movimiento, cuentaId) !== tipo) {
            return false;
        }

        if (desde || hasta) {
            const fecha = new Date(movimiento.date);
            if (Number.isNaN(fecha.getTime())) {
                return false;
            }

            const diaMovimiento = fecha.toISOString().slice(0, 10);
            if ((desde && diaMovimiento < desde) || (hasta && diaMovimiento > hasta)) {
                return false;
            }
        }

        return true;
    });
}

// Registra una nueva transacción en el historial y devuelve el movimiento creado.
export async function registrarTransaccion(datos) {
    const transaccion = {
        ...datos,
        targetAccount: datos.targetAccount ?? null,
        date: datos.date || new Date().toISOString()
    };

    return await crear("transactions", transaccion);
}