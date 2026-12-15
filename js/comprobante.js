const formatoMoneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
});

const formatoFecha = new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short"
});

function escaparHtml(valor) {
    return String(valor)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function enmascararCuenta(numero) {
    const texto = String(numero);
    return `•••• ${texto.slice(-4)}`;
}

export async function mostrarComprobante({
    movimiento,
    tipo,
    monto,
    cuentas,
    saldos,
    onNuevaOperacion
}) {
    const filasCuentas = cuentas.map(({ etiqueta, numero }) => `
        <div class="d-flex justify-content-between gap-3 py-2 border-bottom">
            <span class="text-secondary">${escaparHtml(etiqueta)}</span>
            <strong class="text-end">${enmascararCuenta(numero)}</strong>
        </div>
    `).join("");
    const filasSaldos = saldos.map(({ etiqueta, saldo }) => `
        <div class="d-flex justify-content-between gap-3 py-2 border-bottom">
            <span class="text-secondary">${escaparHtml(etiqueta)}</span>
            <strong class="text-end">${formatoMoneda.format(Number(saldo))}</strong>
        </div>
    `).join("");
    const signoMonto = tipo === "Depósito" ? "+" : tipo === "Retiro" ? "−" : "";

    const resultado = await Swal.fire({
        title: "Comprobante de operación",
        icon: "success",
        html: `
            <div class="text-start small">
                <div class="d-flex justify-content-between gap-3 py-2 border-bottom">
                    <span class="text-secondary">Referencia</span>
                    <strong class="text-end">${escaparHtml(movimiento.id)}</strong>
                </div>
                <div class="d-flex justify-content-between gap-3 py-2 border-bottom">
                    <span class="text-secondary">Fecha</span>
                    <strong class="text-end">${formatoFecha.format(new Date(movimiento.date))}</strong>
                </div>
                <div class="d-flex justify-content-between gap-3 py-2 border-bottom">
                    <span class="text-secondary">Tipo</span>
                    <strong class="text-end">${escaparHtml(tipo)}</strong>
                </div>
                <div class="d-flex justify-content-between gap-3 py-2 border-bottom">
                    <span class="text-secondary">Monto</span>
                    <strong class="text-end">${signoMonto}${formatoMoneda.format(Number(monto))}</strong>
                </div>
                ${filasCuentas}
                ${filasSaldos}
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: "Nueva operación",
        cancelButtonText: "Volver al inicio",
        confirmButtonColor: "#0057B8",
        cancelButtonColor: "#727784",
        allowOutsideClick: false,
        allowEscapeKey: false
    });

    if (resultado.isConfirmed) {
        await onNuevaOperacion();
    } else if (resultado.dismiss === Swal.DismissReason.cancel) {
        window.location.href = new URL("../pages/dashboard.html", import.meta.url).href;
    }
}