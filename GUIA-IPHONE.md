# Instalar Casa en Orden en un iPhone gratis (con SideStore)

Apple solo deja instalar apps fuera de la App Store para "desarrollo". Con un Apple ID normal y gratuito se puede, pero:

- **La app caduca a los 7 días** si no se renueva. SideStore la renueva desde el propio iPhone.
- **Máximo 3 apps instaladas así por iPhone**, y SideStore cuenta como una. Para vosotros basta.
- **Es un método no oficial.** Una actualización de iOS puede romperlo temporalmente hasta que SideStore saque arreglo. Vuestros datos no se pierden nunca, porque están en Firebase.

Guía oficial de SideStore, por si algo ha cambiado: https://docs.sidestore.io

---

## Lo que necesitas

- El iPhone, con iOS 15 o superior y con código de desbloqueo puesto.
- Un ordenador (Windows, Mac o Linux) y su cable, **solo para la primera vez**.
- Un Apple ID. Puede ser el de esa persona o uno creado para esto.
- Wi-Fi; con datos móviles no funciona.
- El archivo **CasaEnOrden.ipa**, que sale de GitHub (README, paso 5).

## Parte 1: instalar SideStore (una vez por iPhone, unos 20–30 minutos)

**En el iPhone:**
1. Instala **LocalDevVPN** desde la App Store.
2. Ábrela, toca **Connect** y acepta (pide tu código). Esta VPN solo funciona dentro del propio móvil: sirve para que SideStore pueda instalar y renovar apps.

**En el ordenador:**
3. Descarga e instala **iloader** desde https://iloader.app
   - En Windows, instala antes **iTunes** (desde Microsoft Store).
4. Conecta el iPhone con el cable. En el iPhone, toca **Confiar** y pon tu código.
5. Abre iloader, entra con tu Apple ID (cuidado con mayúsculas y minúsculas), elige tu iPhone y pulsa **Install SideStore (Stable)**.

**Otra vez en el iPhone:**
6. **Ajustes › General › VPN y gestión de dispositivos**: toca tu Apple ID, luego **Confiar** y **Permitir y reiniciar**.
7. **Ajustes › Privacidad y seguridad**: baja del todo, activa **Modo de desarrollador** y deja que se reinicie.
8. Abre **LocalDevVPN** y toca **Connect**.
9. Abre **SideStore** y entra con el mismo Apple ID.
10. En **My Apps**, toca el contador **7 DAYS** que hay junto a SideStore para renovarlo. Si pregunta por el certificado, di **Sí / Refresh Now**.

A partir de aquí ya no hace falta el ordenador.

## Parte 2: instalar Casa en Orden

1. Pasa **CasaEnOrden.ipa** al iPhone: por AirDrop, guardándolo desde el correo o WhatsApp, o desde iCloud Drive. Guárdalo en la app **Archivos**.
2. Activa **LocalDevVPN** (Connect).
3. Abre **SideStore › My Apps** y toca el botón **+** de arriba.
4. Elige **CasaEnOrden.ipa** en Archivos y espera a que termine.
5. Abre Casa en Orden. La primera vez pide permiso para las notificaciones: di **Permitir**, porque son las alarmas.

## Parte 3: que no caduque

Cada pocos días, por ejemplo los domingos:
1. Activa **LocalDevVPN**.
2. Abre **SideStore › My Apps** y toca **Refresh All**.

SideStore intenta renovar solo en segundo plano, pero conviene comprobarlo cada semana. Para no olvidarlo, poned un recordatorio semanal en el iPhone, o una alarma personal en la propia app.

**Si un día la app no abre** ("ya no está disponible"): no la borres, que perderías los ajustes del móvil. Activa la VPN, abre SideStore y dale a renovar. Vuelve a funcionar con todo igual.

## Actualizar la app cuando cambie algo

1. Compila de nuevo en GitHub y baja el `.ipa` nuevo.
2. En SideStore, instálalo igual que la primera vez (**+** y el archivo). Se actualiza encima, sin perder nada.

## Problemas típicos

- **"Maximum number of apps"**: hay 3 apps instaladas así. Desactiva o borra alguna en SideStore.
- **Errores de "pairing file"**: a veces caduca al actualizar iOS. Sigue la guía de "pairing file" de https://docs.sidestore.io; hace falta el ordenador y el cable.
- **La IA dice "saturada"**: es el límite del plan gratuito de Gemini. Espera un rato.
