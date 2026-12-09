import { obtener } from "./api.js";

sessionStorage.setItem('user', 1);

const saludo = document.getElementById('saludo');
const resumen = document.getElementById('resumen');

async function obtenerUsuario() {
    const data = await obtener('users');

    const user = data.find(element =>
        element.id == sessionStorage.getItem('user')
    );

    return user;
}

const user = await obtenerUsuario();

saludo.textContent = `Hola, ${user.name}`

const fechaActual = new Date();

const fechaFormateada = fechaActual.toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
});

resumen.textContent = `Resumen de tus productos financieros al ${fechaFormateada}.`