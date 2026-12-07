// Nombre con el que se guarda la sesión en el navegador.
const CLAVE_SESION = "sesion";


// Recibe el usuario y guarda en sessionStorage solo los datos necesarios (sin la contraseña).
export function guardarSesion(usuario) {
    const datosSesion = {
        id: usuario.id,
        name: usuario.name,
        document: usuario.document,
        birthDate: usuario.birthDate,
        email: usuario.email,
        phone: usuario.phone,
        role: usuario.role
    };

    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(datosSesion));
}


// Devuelve el usuario que inició sesión, o null si no hay sesión.
export function obtenerSesion() {
    const datos = sessionStorage.getItem(CLAVE_SESION);

    if (!datos) {
        return null;
    }

    try {
        return JSON.parse(datos);
    } catch (error) {
        sessionStorage.removeItem(CLAVE_SESION);
        return null;
    }
}

// Elimina la sesión guardada (se usa al cerrar sesión).
export function borrarSesion() {
    sessionStorage.removeItem(CLAVE_SESION);
}


// Recibe los datos nuevos, los agrega a la sesión actual y la vuelve a guardar.
export function actualizarSesion(datos) {
    const sesion = obtenerSesion();

    if (!sesion) {
        return null;
    }

    Object.assign(sesion, datos);

    guardarSesion(sesion);

    return obtenerSesion();
}