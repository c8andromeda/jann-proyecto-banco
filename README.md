## Sesión del usuario (`js/session.js`)

La sesión se guarda en **sessionStorage** porque se borra automáticamente al cerrar la pestaña o el navegador. Para una aplicación bancaria es más seguro que la sesión no quede abierta en el computador.

La sesión **no guarda la contraseña**. Solo guarda: `id`, `name`, `document`, `birthDate`, `email`, `phone` y `role`.

| Función | Qué hace |
|---|---|
| `guardarSesion(usuario)` | Guarda los datos del usuario sin la contraseña |
| `obtenerSesion()` | Devuelve el usuario en sesión, o `null` si no hay sesión |
| `borrarSesion()` | Elimina la sesión (se usa al cerrar sesión) |
| `actualizarSesion(datos)` | Actualiza los datos de la sesión sin cerrarla |

Ejemplo de uso desde otro archivo de la carpeta `js`:

```javascript
import { obtenerSesion } from "./session.js";

const usuario = obtenerSesion();
```