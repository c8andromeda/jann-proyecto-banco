export async function confirmar(titulo, texto) {

    const resultado = await Swal.fire({
        title: titulo,
        text: texto,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Confirmar",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#0057B8",
        cancelButtonColor: "#727784"
    });

    return resultado.isConfirmed;
}

export function mostrarError(mensaje) {

    return Swal.fire({
        title: "Error",
        text: mensaje,
        icon: "error",
        confirmButtonText: "Aceptar",
        confirmButtonColor: "#0057B8",
        allowOutsideClick: false,
        allowEscapeKey: false
    });

}

export function mostrarExito(mensaje) {

    return Swal.fire({
        title: "Operación exitosa",
        text: mensaje,
        icon: "success",
        confirmButtonText: "Aceptar",
        confirmButtonColor: "#0057B8",
        allowOutsideClick: false,
        allowEscapeKey: false
    });

}