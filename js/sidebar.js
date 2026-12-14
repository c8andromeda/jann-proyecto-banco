import { activarCerrarSesion } from "./cerrarSesion.js";

export function renderSidebar() {
    const sidebar = document.getElementById("sidebar");
    const rutaRetiros = window.location.pathname.includes("/pages/")
        ? "./retirar.html"
        : "./pages/retirar.html";
    const rutaTransferencias = window.location.pathname.includes("/pages/")
        ? "./transferir.html"
        : "./pages/transferir.html";
    const rutaCuentas = window.location.pathname.includes("/pages/")
        ? "./cuentas.html"
        : "./pages/cuentas.html";

    sidebar.innerHTML = `
                    <div class="d-flex align-items-center gap-2 p-4">
                    <img src="../img/logo.jpeg" alt="logo Banco Andrómeda" width="40px" height="40px" class="rounded">
                    <h2 class="fs-5 mb-0">Banco Andrómeda</h2>
                    <button type="button" class="btn-close btn-close-white d-lg-none ms-auto"
                    data-bs-dismiss="offcanvas" aria-label="Cerrar menú" data-bs-target="#sidebar">
                    </button>
                </div>

                <nav class="d-flex flex-column p-3">
                    <a href="#" class="nav-link"> <i class="bi bi-house-door"></i> Inicio </a>
                    <a href="${rutaCuentas}" class="nav-link"> <i class="bi bi-wallet2"></i> Mis cuentas </a>
                    <a href="${rutaTransferencias}" class="nav-link"> <i class="bi bi-arrow-left-right"></i> Transferencias </a>
                    <a href="#" class="nav-link"> <i class="bi bi-plus-circle"></i> Depósitos </a>
                    <a href="${rutaRetiros}" class="nav-link"> <i class="bi bi-dash-circle"></i> Retiros </a>
                    <a href="#" class="nav-link"> <i class="bi bi-clock-history"></i> Historial </a>
                    <a href="#" class="nav-link"> <i class="bi bi-person"></i> Mi perfil </a>

                </nav>

                <div class="mt-auto p-3">
                    <hr>
                    <a href="#" id="btnCerrarSesion" class="nav-link"> <i class="bi bi-box-arrow-right"></i> Cerrar sesión </a>
                </div>
    `;

    activarCerrarSesion(document.getElementById("btnCerrarSesion"));
}

renderSidebar();