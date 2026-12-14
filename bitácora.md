# BANK-7 | Guía rápida de implementación

### 1. Estructura de las páginas

Utilicen el archivo `plantilla.html` como plantilla para desarrollar sus respectivos módulos.

Conserven las importaciones de Bootstrap, Bootstrap Icons, `styles.css` y `sidebar.js`, así como la estructura del sidebar y el botón hamburguesa.

El contenido de cada módulo debe desarrollarse dentro del contenedor principal `col-12 col-lg-10`.

El sidebar se genera automáticamente y ya cuenta con diseño responsive.

### 2. Botones

Utilicen las siguientes clases de Bootstrap. Los estilos se aplicarán automáticamente.

| Clase | Uso |
|---|---|
| `btn btn-primary` | Acción principal |
| `btn btn-secondary` | Acción secundaria |
| `btn btn-outline-secondary` | Botón sin fondo |
| `btn btn-success` | Acción exitosa |
| `btn btn-danger` | Acción de peligro |

Para deshabilitar un botón, agreguen el atributo `disabled`.

### 3. Formularios

| Clase | Uso |
|---|---|
| `form-label` | Etiquetas |
| `form-control` | Campos de entrada |
| `form-select` | Listas desplegables |
| `is-valid` | Campo válido |
| `is-invalid` | Campo incorrecto |
| `valid-feedback` | Mensaje de éxito |
| `invalid-feedback` | Mensaje de error |

La lógica de validación será responsabilidad de cada módulo.

### 4. Tarjetas

| Clase | Uso |
|---|---|
| `card` | Tarjeta estándar |
| `card-body` | Contenido de la tarjeta |
| `card-title` | Título |
| `card-text` | Texto descriptivo |
| `card bg-primary` | Tarjeta azul institucional |

Pueden modificar el tamaño, distribución y espaciado utilizando las clases de Bootstrap, como `w-50`, `p-3`, `col-md-6`, entre otras.

### 5. Tablas

| Clase | Uso |
|---|---|
| `table` | Tabla estándar |
| `table-hover` | Resaltar filas al pasar el cursor |
| `table-responsive` | Contenedor responsive |
| `text-end` | Alinear valores a la derecha |

### 6. Ingresos y egresos

- `text-success`: valores positivos o ingresos.
- `text-danger`: valores negativos o egresos.

### 7. Estilos personalizados

Si necesitan estilos específicos para sus módulos, pueden crear su propio archivo CSS e importarlo después de `styles.css`.

Eviten modificar directamente los estilos globales, ya que estos afectan a todos los módulos.

Utilicen las variables de colores, tipografía y espaciados disponibles en `:root` dentro de `styles.css`.


### 8. Alertas (SweetAlert2)

Conserven el siguiente script en sus archivos HTML, antes de los módulos JavaScript:

**Script para utilizar las alertas:** `<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>`


Importen las funciones necesarias desde el archivo JavaScript de su módulo:

`import { confirmar, mostrarError, mostrarExito } from "./alertas.js";`


| Función | Uso |
|---|---|
| `confirmar(titulo, texto)` | Confirmar una operación|
| `mostrarError(mensaje)` | Mostrar un error |
| `mostrarExito(mensaje)` | Mostrar una operación exitosa |



**Ejemplo de confirmación:**

const respuesta = await confirmar(
    "¿Confirmar transferencia?",
    "¿Estás seguro de realizar esta operación?"
);

if (respuesta) {
    // Ejecutar la operación
}

La función devuelve `true` si el usuario confirma y `false` si cancela. Si se utiliza dentro de otra función, esta debe ser async.



**Ejemplo de error:**

mostrarError("Saldo insuficiente");



**Ejemplo de éxito:**

mostrarExito("Transferencia realizada correctamente");

No es necesario configurar nuevamente los colores, iconos o botones de las alertas.

Verifiquen que las rutas de importación sean correctas y que sus archivos JavaScript se importen en el HTML con type="module".

**El archivo pruebas.js es exclusivamente para la página de demostración y no debe importarse en los demás módulos.**

Ejecutar servidor: npx json-server@0.17.4 --watch db.json --port 3000

