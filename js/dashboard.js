import { obtener } from "./api.js";

sessionStorage.setItem('user', 1);

const saludo = document.getElementById('saludo');

async function saludar() {
    const data = await obtener('users');

    const user = data.find(element =>
        element.id == sessionStorage.getItem('user')
    );

    return user;
}

const user = await saludar();

saludo.textContent = `Hola, ${user.name}`