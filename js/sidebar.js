import { activarCerrarSesion } from "./cerrarSesion.js";

function resolverRuta(rutaDesdeRaiz) {
    return new URL(`../${rutaDesdeRaiz}`, import.meta.url).href;
}

function esRutaActiva(rutasCoincidentes) {
    const rutaActual = window.location.pathname;
    return rutasCoincidentes.some((ruta) => rutaActual.endsWith(ruta));
}

export function renderSidebar() {
    const sidebar = document.getElementById("sidebar");
    if (!sidebar) {
        return;
    }

    const logoSrc = resolverRuta("img/logo.jpeg");
    const rutaInicio = resolverRuta("pages/dashboard.html");
    const rutaCuentas = resolverRuta("pages/cuentas.html");
    const rutaTransferencias = resolverRuta("pages/transferir.html");
    const rutaDepositos = resolverRuta("pages/depositar.html");
    const rutaRetiros = resolverRuta("pages/retirar.html");
    const rutaHistorial = resolverRuta("pages/movimientos.html");
    const rutaPerfil = resolverRuta("pages/perfil.html");

    const activaInicio = esRutaActiva(["/pages/dashboard.html"]) ? "active" : "";
    const activaCuentas = esRutaActiva(["/pages/cuentas.html", "/pages/aperturaCuenta.html", "/pages/detalleCuenta.html"]) ? "active" : "";
    const activaTransferencias = esRutaActiva(["/pages/transferir.html"]) ? "active" : "";
    const activaDepositos = esRutaActiva(["/pages/depositar.html"]) ? "active" : "";
    const activaRetiros = esRutaActiva(["/pages/retirar.html"]) ? "active" : "";
    const activaHistorial = esRutaActiva(["/pages/movimientos.html"]) ? "active" : "";
    const activaPerfil = esRutaActiva(["/pages/perfil.html"]) ? "active" : "";

    sidebar.innerHTML = `
        <div class="d-flex align-items-center gap-2 p-4">
            <img src="${logoSrc}" alt="logo Banco Andrómeda" width="40" height="40" class="rounded">
            <h2 class="fs-5 mb-0">Banco Andrómeda</h2>
            <button type="button" class="btn-close btn-close-white d-lg-none ms-auto"
                data-bs-dismiss="offcanvas" aria-label="Cerrar menú" data-bs-target="#sidebar">
            </button>
        </div>

        <nav class="d-flex flex-column gap-1 p-3">
            <a href="${rutaInicio}" class="nav-link ${activaInicio}"> <i class="bi bi-house-door"></i> Inicio </a>
            <a href="${rutaCuentas}" class="nav-link ${activaCuentas}"> <i class="bi bi-wallet2"></i> Mis cuentas </a>
            <a href="${rutaTransferencias}" class="nav-link ${activaTransferencias}"> <i class="bi bi-arrow-left-right"></i> Transferencias </a>
            <a href="${rutaDepositos}" class="nav-link ${activaDepositos}"> <i class="bi bi-plus-circle"></i> Depósitos </a>
            <a href="${rutaRetiros}" class="nav-link ${activaRetiros}"> <i class="bi bi-dash-circle"></i> Retiros </a>
            <a href="${rutaHistorial}" class="nav-link ${activaHistorial}"> <i class="bi bi-clock-history"></i> Historial </a>
            <a href="${rutaPerfil}" class="nav-link ${activaPerfil}"> <i class="bi bi-person"></i> Mi perfil </a>
        </nav>

        <div class="mt-auto p-3">
            <hr>
            <a href="#" id="btnCerrarSesion" class="nav-link"> <i class="bi bi-box-arrow-right"></i> Cerrar sesión </a>
        </div>
    `;

    activarCerrarSesion(document.getElementById("btnCerrarSesion"));
}

renderSidebar();
