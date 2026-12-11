import { generarNumeroCuenta } from "./utils.js";
import { obtenerCuentaPorNumero } from "./api.js";

async function generarNumeroUnico() {
    let numero;
    let cuentaExistente;

    do {
        numero = String(await generarNumeroCuenta());

        cuentaExistente = await obtenerCuentaPorNumero(numero);

    } while (cuentaExistente !== null);

    return numero;
}