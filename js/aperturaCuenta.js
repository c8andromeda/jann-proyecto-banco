import { generarNumeroCuenta } from "./utils.js";
import { obtenerSesion } from "./session.js";
import { obtenerCuentaPorNumero, crear } from "./api.js";
import { mostrarExito, mostrarError } from "./alertas.js";

const nombreTitular = document.getElementById("nombreTitular");
const documentoTitular = document.getElementById("documentoTitular");
const formulario = document.getElementById("formAperturaCuenta");
const ahorros = document.getElementById("ahorros");
const corriente = document.getElementById("corriente");
const btnAbrirCuenta = document.getElementById("btnAbrirCuenta");

const usuario = obtenerSesion();

export async function generarNumeroUnico() {
  let numero;
  let cuentaExistente;

  do {
    numero = await generarNumeroCuenta();
    cuentaExistente = await obtenerCuentaPorNumero(numero);
  } while (cuentaExistente !== null);

  return numero;
}

function mostrarTitular() {
  if (!usuario) {
    return;
  }

  nombreTitular.textContent = usuario.name;
  documentoTitular.textContent = `C.C. ${usuario.document}`;
}

async function abrirCuenta(evento) {
  evento.preventDefault();

  if (!usuario || usuario.id == null) {
    return;
  }

  let tipo;

  if (ahorros.checked) {
    tipo = ahorros.value;
  } else if (corriente.checked) {
    tipo = corriente.value;
  } else {
    await mostrarError("Selecciona un tipo de cuenta.");
    return;
  }

  if (tipo !== "savings" && tipo !== "checking") {
    await mostrarError("Tipo de cuenta inválido.");
    return;
  }

  btnAbrirCuenta.disabled = true;
  try {
    const numero = await generarNumeroUnico();

    const nuevaCuenta = {
      userId: usuario.id,
      type: tipo,
      number: numero,
      balance: 0,
      status: "active",
      createdAt: new Date().toISOString(),
    };

    const cuentaCreada = await crear("accounts", nuevaCuenta);

    await mostrarExito(
      `Cuenta creada correctamente. Tu número de cuenta es ${cuentaCreada.number}`,
    );
    window.location.href = "./cuentas.html";
  } catch (error) {
    console.error("Error al crear la cuenta:", error);
    await mostrarError("No se pudo crear la cuenta.");
  } finally {
    btnAbrirCuenta.disabled = false;
  }
}

mostrarTitular();

formulario.addEventListener("submit", abrirCuenta);
