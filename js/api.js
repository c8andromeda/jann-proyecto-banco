const BASE_URL = "https://bd-banco-andromeda-production-ce6e4f46.up.railway.app";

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
    const correoNormalizado = String(correo ?? "").trim().toLowerCase();
    const usuarios = await obtener("users");

    return usuarios.find(
        (usuario) => String(usuario.email ?? "").trim().toLowerCase() === correoNormalizado
    ) ?? null;
}


// Busca un usuario por su documento y devuelve sus datos o null si no existe.
export async function obtenerUsuarioPorDocumento(documento) {
    const docNormalizado = String(documento ?? "").trim();
    const usuarios = await obtener("users");

    return usuarios.find(
        (usuario) => String(usuario.document ?? "").trim() === docNormalizado
    ) ?? null;
}


// Busca un usuario por su ID y devuelve sus datos o null si no existe.
export async function obtenerUsuarioPorId(id) {
    try {
        const usuario = await obtener(`users/${encodeURIComponent(id)}`);
        if (usuario && usuario.id != null) {
            return usuario;
        }
    } catch {
        // Si falla la consulta directa, se busca en la colección completa.
    }

    const usuarios = await obtener("users");
    return usuarios.find((usuario) => String(usuario.id) === String(id)) ?? null;
}


// Recibe el ID del usuario y devuelve un arreglo con sus cuentas.
export async function obtenerCuentasPorUsuario(userId) {
    const cuentas = await obtener("accounts");

    return cuentas.filter((cuenta) => String(cuenta.userId) === String(userId));
}


// Busca una cuenta por su número y devuelve sus datos o null si no existe.
export async function obtenerCuentaPorNumero(numero) {
    const numeroNormalizado = String(numero ?? "").replace(/[\s-]/g, "").trim();
    if (!numeroNormalizado) {
        return null;
    }

    const cuentas = await obtener("accounts");

    return cuentas.find(
        (cuenta) => String(cuenta.number ?? "").replace(/[\s-]/g, "").trim() === numeroNormalizado
    ) ?? null;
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
    const transacciones = await obtener("transactions");

    return transacciones.filter((t) => String(t.accountId) === String(cuentaId));
}

export async function obtenerMovimientosCuenta(cuentaId) {
    const transacciones = await obtener("transactions");
    const movimientos = transacciones.filter(
        (t) => String(t.accountId) === String(cuentaId) || String(t.targetAccount) === String(cuentaId)
    );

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
    if (movimiento.type === "deposit" || movimiento.type === "deposito") {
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
    const todasLasTransacciones = await obtener("transactions");
    const idsVistos = new Set();
    const movimientos = [];

    for (const transaccion of todasLasTransacciones) {
        const esDelUsuario = idsCuentas.includes(String(transaccion.accountId))
            || idsCuentas.includes(String(transaccion.targetAccount));
        if (!esDelUsuario) {
            continue;
        }

        // Evita repetir una transacción que ya procesamos
        if (idsVistos.has(String(transaccion.id))) {
            continue;
        }
        idsVistos.add(String(transaccion.id));

        const tipoMovimiento = clasificarMovimiento(transaccion, idsCuentas);
        if (!tipoMovimiento) {
            continue;
        }

        const { description, ...movimiento } = transaccion;
        movimientos.push({ ...movimiento, tipoMovimiento });
    }

    return movimientos.sort((a, b) => new Date(b.date) - new Date(a.date));
}

// Decide si una transacción es ingreso o egreso para el usuario. Devuelve null si no le pertenece.
function clasificarMovimiento(transaccion, idsCuentas) {
    if (transaccion.type === "deposit" || transaccion.type === "deposito") {
        return "ingreso";
    }

    const origenEsDelUsuario = idsCuentas.includes(String(transaccion.accountId));
    const destinoEsDelUsuario = idsCuentas.includes(String(transaccion.targetAccount));

    if (transaccion.type === "withdrawal" || transaccion.type === "retiro" || origenEsDelUsuario) {
        return "egreso";
    }
    if (destinoEsDelUsuario) {
        return "ingreso";
    }
    return null;
}

// Filtra una lista de movimientos por cuenta, tipo y rango de fechas.
export function filtrarMovimientos(movimientos, { cuentaId = "", tipo = "", desde = "", hasta = "" } = {}) {
    const fechaInicio = desde ? new Date(`${desde}T00:00:00`) : null;
    const fechaFin = hasta ? new Date(`${hasta}T23:59:59.999`) : null;

    return movimientos.filter((movimiento) => {
        if (cuentaId) {
            const coincideOrigen = String(movimiento.accountId) === String(cuentaId);
            const coincideDestino = String(movimiento.targetAccount) === String(cuentaId);
            if (!coincideOrigen && !coincideDestino) {
                return false;
            }
        }

        if (tipo) {
            const esTransf = movimiento.type === "transfer" || movimiento.type === "transferencia";
            if (tipo === "deposito" && movimiento.type !== "deposit" && movimiento.type !== "deposito") {
                return false;
            }
            if (tipo === "retiro" && movimiento.type !== "withdrawal" && movimiento.type !== "retiro") {
                return false;
            }
            if (tipo === "transferencia enviada") {
                if (!esTransf) {
                    return false;
                }
                const enviada = cuentaId
                    ? String(movimiento.accountId) === String(cuentaId)
                    : movimiento.tipoMovimiento === "egreso";
                if (!enviada) {
                    return false;
                }
            }
            if (tipo === "transferencia recibida") {
                if (!esTransf) {
                    return false;
                }
                const recibida = cuentaId
                    ? String(movimiento.targetAccount) === String(cuentaId)
                    : movimiento.tipoMovimiento === "ingreso";
                if (!recibida) {
                    return false;
                }
            }
        }

        if (fechaInicio || fechaFin) {
            const fechaMovimiento = new Date(movimiento.date);
            if (Number.isNaN(fechaMovimiento.getTime())) {
                return false;
            }
            if (fechaInicio && fechaMovimiento < fechaInicio) {
                return false;
            }
            if (fechaFin && fechaMovimiento > fechaFin) {
                return false;
            }
        }

        return true;
    });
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