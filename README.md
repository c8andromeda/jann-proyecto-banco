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
## Proteger páginas privadas (`js/guard.js`)

`guard.js` revisa si hay una sesión activa con `obtenerSesion()`. Si no hay sesión, envía a la persona a `login.html`.

### Cómo agregarlo a una página nueva
Agrega esta línea dentro del `<head>` de la página privada:

- Si la página está en la raíz del proyecto (como `plantilla.html`):

```html
<script type="module" src="./js/guard.js"></script>
```

- Si la página está dentro de `pages/` (por ejemplo `pages/dashboard.html`):

```html
<script type="module" src="../js/guard.js"></script>
```

`plantilla.html` ya lo incluye. Si creas una página copiando la plantilla dentro de `pages/`, recuerda cambiar `./` por `../` en las rutas.

No se agrega en las páginas públicas: `login.html` y `pages/registro.html`.