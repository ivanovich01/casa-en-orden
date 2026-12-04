# Casa en Orden

App para Android e iPhone para organizar las tareas, las comidas y la compra de la familia.
Está hecha con **Expo (React Native)**, que usa un solo código para los dos móviles, y **Firebase** para que todos veáis los cambios al momento.

**Funciona 100 % gratis**: Firebase en su plan gratuito (Spark), sin servidor propio, con la IA de menús en el nivel gratuito de Gemini y compilación gratuita en GitHub. No hace falta poner ninguna tarjeta.

## Qué hace

- **Cuentas y familias**: cada persona tiene su cuenta (correo y contraseña). Una persona crea la familia y añade a todos; los demás entran con un **código de 6 letras** y eligen quién son o crean su perfil.
- **Hoy**: tus tareas del día para marcarlas como hechas, qué se come y un resumen de la familia.
- **Tablón de tareas**: vista de semana y de mes, filtro por persona y tareas semanales, mensuales o de un solo día. Todos pueden crearlas y cambiarlas.
- **Comidas**: menú de comida y cena por semana, y las recetas de la familia.
- **Ideas con IA**: propone platos con lo que está marcado como comprado.
- **Compra**: listas "Falta" y "Comprado", compartidas en tiempo real.
- **Yo**: alarmas de tareas y alarmas personales, letra grande, leer en voz alta y modo sencillo.
- **Mi familia**: invitar por WhatsApp, añadir personas sin móvil, cambiar nombres y colores, salir de la familia y borrar la cuenta.

---

## Paso 1. Firebase (gratis, sin tarjeta)

1. Entra en https://console.firebase.google.com y crea un proyecto (por ejemplo, "casa-en-orden"). Google Analytics no hace falta.
2. **Authentication › Comenzar › Correo electrónico/contraseña**: actívalo.
3. **Firestore Database › Crear base de datos**: elige el modo producción y la región `eur3 (europe-west)`.
4. **Firestore › Reglas**: borra lo que haya, pega el contenido de `firestore.rules` y pulsa **Publicar**.
5. En **Configuración del proyecto (rueda) › Tus apps**, añade una app **Web** (icono `</>`) y copia los valores de `firebaseConfig`.

El plan gratuito permite unas 50.000 lecturas y 20.000 escrituras al día, de sobra para una familia. Si algún día se llegara al límite, la app deja de sincronizar hasta el día siguiente, pero nunca cobra nada.

## Paso 2. IA de menús (gratis, sin tarjeta)

1. Entra en https://aistudio.google.com con tu cuenta de Google.
2. Pulsa **Get API key › Create API key** y copia la clave.
3. **No actives la facturación** en ese proyecto. Así usas el nivel gratuito y nunca te pueden cobrar.

Nota: en el nivel gratuito, Google puede usar las peticiones para mejorar sus productos. La app solo envía la lista de ingredientes y las preferencias, nunca nombres ni correos.

## Paso 3. Configura la app

Copia `.env.example` como `.env` y rellénalo con los datos de Firebase y la clave de Gemini.

## Paso 4. Pruébala en tu ordenador (opcional)

1. Instala Node.js 22 (https://nodejs.org).
2. En una terminal, dentro de esta carpeta:
   ```bash
   npm install
   npx expo install --fix
   npx expo start
   ```
3. Instala **Expo Go** en el móvil y escanea el código QR. Sirve para probar mientras tu ordenador está encendido.

## Paso 5. Instalarla en los móviles de la familia

Las apps se compilan gratis en GitHub:

1. Crea una cuenta en https://github.com y un repositorio **privado** (por ejemplo `casa-en-orden`). Sube esta carpeta, pero **no subas el archivo `.env`**; el `.gitignore` ya lo excluye.
2. En el repositorio, ve a **Settings › Secrets and variables › Actions › New repository secret** y crea un secreto por cada línea del `.env`, con el mismo nombre y el mismo valor.
3. Ve a **Actions › Compilar apps › Run workflow**. Tarda unos 20–30 minutos.
4. Al terminar, abre esa ejecución y baja abajo, a **Artifacts**:
   - `CasaEnOrden-Android`: contiene el `.apk`. Mándalo por WhatsApp; al abrirlo, el móvil pide permitir "instalar apps desconocidas".
   - `CasaEnOrden-iPhone`: contiene el `.ipa`. Se instala con SideStore; sigue **GUIA-IPHONE.md**.

Las cuentas gratuitas de GitHub tienen un número limitado de minutos de compilación al mes en repositorios privados, y los de Mac cuentan más. Llega para varias compilaciones al mes. Compila solo cuando cambies algo.

---

## Cómo funciona por dentro

**Datos (Firestore)**
- `users/{uid}`: a qué familia y perfil pertenece cada cuenta. Dentro, `alarms/` son las alarmas personales.
- `families/{id}`: nombre, código y `memberUids` (quién tiene acceso).
  - `members/`: personas de la familia (con o sin móvil).
  - `tasks/`, `completions/`, `meals/`, `recipes/` y `shopping/`: todo compartido.
- `invites/{código}`: para encontrar la familia con el código; no se puede listar.

**Seguridad sin servidor**: todo se comprueba en `firestore.rules`.
- Para entrar en una familia hay que escribir su código.
- Cada uno solo puede añadirse o quitarse a sí mismo.
- Solo se puede elegir un perfil libre.
- Nadie de fuera ve nada.

**Unirse en dos pasos**: con el código entras en la familia y después eliges quién eres. Si se cierra la app a medias, al abrirla vuelve a "¿Quién eres?".

**Alarmas**: son notificaciones locales del móvil, gratuitas y sin servidor. Cada móvil programa las de sus tareas, que suenan 10 minutos antes, y sus alarmas personales. Se actualizan al abrir la app cuando alguien cambia una tarea.

**IA**: la app llama directamente a Gemini con la clave del `.env`. Cada móvil puede pedir hasta 20 ideas al día; se cambia en `src/lib/ai.ts`.

## Si algún día queréis publicarla

Para publicarla en App Store y Google Play hacen falta las cuentas de desarrollador (99 $/año Apple, 25 $ una vez Google) y conviene volver a poner un pequeño servidor (Cloud Functions). Firebase lo cobra por uso y, con poco uso, normalmente sale a 0 €.
