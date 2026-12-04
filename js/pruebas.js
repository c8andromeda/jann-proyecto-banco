import { confirmar, mostrarError, mostrarExito } from "./alertas.js";

const btnConfirmar = document.getElementById("btnConfirmar");
const btnError = document.getElementById("btnError");
const btnExito = document.getElementById("btnExito");


btnConfirmar.addEventListener("click", async () => {

    const respuesta = await confirmar(
        "¿Confirmar transferencia?",
        "¿Estás seguro de realizar esta operación?"
    );

    if (respuesta) {
        mostrarExito("Transferencia realizada correctamente");
    }

});

btnError.addEventListener("click", () => {
    mostrarError("Saldo insuficiente");
});

btnExito.addEventListener("click", () => {
    mostrarExito("Depósito realizado correctamente");
});

