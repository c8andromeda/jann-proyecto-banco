import { obtenerSesion } from "./session.js";

const formatoMoneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
});

const montoMensualInput = document.getElementById("simuladorMonto");
const mesesSelect = document.getElementById("simuladorPlazo");
const metaPresetBtns = document.querySelectorAll("[data-meta-monto]");
const valorMensualLabel = document.getElementById("simuladorMontoLabel");
const valorTotalLabel = document.getElementById("simuladorTotal");
const valorDetalleLabel = document.getElementById("simuladorDetalle");

const menuToggleBtn = document.getElementById("menuToggleBtn");
const mobileMenu = document.getElementById("mobileMenu");

function actualizarSimulador() {
    if (!montoMensualInput || !mesesSelect) {
        return;
    }

    const aporteMensual = Number(montoMensualInput.value);
    const meses = Number(mesesSelect.value);
    const totalAhorrado = aporteMensual * meses;

    valorMensualLabel.textContent = formatoMoneda.format(aporteMensual);
    valorTotalLabel.textContent = `${formatoMoneda.format(totalAhorrado)} COP`;
    valorDetalleLabel.textContent = `Ahorrando ${formatoMoneda.format(aporteMensual)} cada mes durante ${meses} meses sin cuota de manejo.`;
}

function actualizarBotonesSesion() {
    const sesion = obtenerSesion();
    if (!sesion) {
        return;
    }

    const botonesBanca = document.querySelectorAll("[data-banca-cta]");
    botonesBanca.forEach((boton) => {
        boton.href = "./pages/dashboard.html";
        boton.innerHTML = '<i class="bi bi-speedometer2 mr-1.5"></i> Ir a mi cuenta';
    });
}

if (menuToggleBtn && mobileMenu) {
    menuToggleBtn.addEventListener("click", () => {
        const estaOculto = mobileMenu.classList.toggle("hidden");
        menuToggleBtn.setAttribute("aria-expanded", String(!estaOculto));
    });

    mobileMenu.querySelectorAll("a").forEach((enlace) => {
        enlace.addEventListener("click", () => {
            mobileMenu.classList.add("hidden");
            menuToggleBtn.setAttribute("aria-expanded", "false");
        });
    });
}

if (montoMensualInput && mesesSelect) {
    montoMensualInput.addEventListener("input", actualizarSimulador);
    mesesSelect.addEventListener("change", actualizarSimulador);

    metaPresetBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            montoMensualInput.value = btn.dataset.metaMonto;
            if (btn.dataset.metaPlazo) {
                mesesSelect.value = btn.dataset.metaPlazo;
            }
            actualizarSimulador();
        });
    });

    actualizarSimulador();
}

actualizarBotonesSesion();
