# Pruebas de casos límite

Fecha: 2026-12-09
Rama: `main` (`93a40b3`)
Resultado: 13/13 casos aprobados.

| Caso | Esperado | Real | Resultado |
|---|---|---|---|
| Monto `0` | Rechazo con mensaje claro | Rechazado: “El monto debe ser mayor a $0.” | Aprobado |
| Monto `-5` | Rechazo con mensaje claro | Rechazado: “El monto no puede ser negativo.” | Aprobado |
| Monto `abc` | Rechazo con mensaje claro | Rechazado: “Ingresa un monto numérico válido.” | Aprobado |
| Monto vacío | Rechazo con mensaje claro | Rechazado: “Debes ingresar un monto.” | Aprobado |
| Saldo insuficiente (`101` con saldo `100`) | Rechazo | Rechazado: el monto no puede superar el saldo disponible | Aprobado |
| Retiro del saldo exacto (`100` de `100`) | Saldo final `0` y un movimiento | Saldo final `0`; se registró un movimiento | Aprobado |
| Cuenta destino inexistente (`9999`) | “Cuenta no encontrada”; no continuar | Mensaje mostrado; monto y botón permanecen deshabilitados | Aprobado |
| Misma cuenta en origen y destino | Rechazo sin actualizar saldos | Rechazada antes de cualquier PATCH | Aprobado |
| Depósito con cuenta bloqueada | Rechazo; opción deshabilitada | Opción marcada “(bloqueada)”; error claro; sin PATCH | Aprobado |
| Retiro con cuenta bloqueada | Rechazo; opción deshabilitada | Opción marcada “(bloqueada)”; error claro; sin PATCH | Aprobado |
| Transferencia con origen bloqueado | Rechazo sin actualizar saldos | Error claro; sin PATCH | Aprobado |
| Transferencia con destino bloqueado | Rechazo sin actualizar saldos | Error claro; sin PATCH | Aprobado |
| Servidor apagado | Error controlado; sin cambios de saldo | GET local respondió HTTP `000`; el cliente propagó error controlado | Aprobado |

## Integridad de datos

Las operaciones que modifican saldos se ejecutaron contra almacenamiento simulado en memoria. `db.json` no se escribió durante las pruebas: su SHA-256 antes y después fue `776764cbf31d278163bac911f155dd5994fb4b7a49d0ae3e239982c64bef723b`.

No fue posible verificar persistencia contra un backend real porque `localhost:3000` no estaba activo. La ruta de error por servidor apagado sí se probó.