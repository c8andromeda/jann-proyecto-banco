export function renderSidebar() {
    const sidebar = document.getElementById("sidebar");
    const estaEnPages = window.location.pathname.includes("/pages/");
    const rutaImagen = estaEnPages ? "../img/logo.jpeg" : "./img/logo.jpeg";
    const rutaMovimientos = estaEnPages ? "./movimientos.html" : "./pages/movimientos.html";

    sidebar.innerHTML = `
                    <div class="d-flex align-items-center gap-2 p-4">
                    <img src="${rutaImagen}" alt="logo Banco Andrómeda" width="40px" height="40px" class="rounded">
                    <h2 class="fs-5 mb-0">Banco Andrómeda</h2>
                    <button type="button" class="btn-close btn-close-white d-lg-none ms-auto"
                    data-bs-dismiss="offcanvas" aria-label="Cerrar menú" data-bs-target="#sidebar">
                    </button>
                </div>

                <nav class="d-flex flex-column alig p-3">
                    <a href="#" class="nav-link"> <i class="bi bi-house-door"></i> Inicio </a>
                    <a href="#" class="nav-link"> <i class="bi bi-wallet2"></i> Mis cuentas </a>
                    <a href="#" class="nav-link"> <i class="bi bi-arrow-left-right"></i> Transferencias </a>
                    <a href="#" class="nav-link"> <i class="bi bi-plus-circle"></i> Depósitos </a>
                    <a href="#" class="nav-link"> <i class="bi bi-dash-circle"></i> Retiros </a>
                    <a href="${rutaMovimientos}" class="nav-link"> <i class="bi bi-clock-history"></i> Historial </a>
                    <a href="#" class="nav-link"> <i class="bi bi-person"></i> Mi perfil </a>

                </nav>

                <div class="mt-auto p-3">
                    <hr>
                    <a href="#" class="nav-link"> <i class="bi bi-box-arrow-right"></i> Cerrar sesión </a>
                </div>
    `;
}

renderSidebar();