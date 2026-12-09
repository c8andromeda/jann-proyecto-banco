import { confirmar } from "./alertas.js";
import { borrarSesion } from "./session.js";


// Pide confirmación y si la persona acepta, cierra la sesión y la envía al login.
export function activarCerrarSesion(boton) {
    boton.addEventListener("click", async function (event) {
        event.preventDefault();

        const quiereSalir = await confirmar("¿Seguro que quieres salir?", "Tendrás que iniciar sesión de nuevo para entrar.");

        if (quiereSalir) {
            borrarSesion();
            window.location.replace(new URL("../login.html", import.meta.url));
        }
    });
}