# SillitasApp — Aplicación Móvil

Aplicación móvil multiplataforma (**iOS** y **Android**) construida con **React Native + Expo Router** para la operación interna de negocios de renta de mobiliario para eventos (sillas, mesas, mantelería, vajilla, toldos y carpas).

> **Estado actual:** Base limpia de React Native + Expo (`src/app/_layout.tsx` y `src/app/index.tsx`), lista para instalar dependencias y comenzar el desarrollo de los módulos móviles.

---

## Instalación y arranque rápido

### 1. Prerrequisitos

Antes de instalar el proyecto, verifica que tienes instalado:

- **Node.js** (v20 LTS o superior) y **npm** (`node -v && npm -v`)
- **Git** (`git --version`)
- **Watchman** *(solo macOS, recomendado)*: `brew install watchman`
- **Para correr en simulador/emulador:**
  - **iOS (solo macOS):** Xcode + iOS Simulator
  - **Android:** Android Studio + Android SDK + un emulador (AVD)
  - **Dispositivo físico:** App **Expo Go** (pruebas iniciales) o **Development Build** (para módulos nativos como cámara avanzada, MMKV y notificaciones push)

### 2. Clonar el repositorio

```bash
git clone https://github.com/DaniDuran09/MesasApp.git
cd MesasApp
```

### 3. Instalar dependencias *(paso obligatorio)*

```bash
npm install
```

> Este paso descarga `node_modules/` con Expo SDK 57, React Native, Expo Router y TypeScript. Sin ejecutar `npm install`, el proyecto no puede iniciar ni resolver tipos en el editor.

### 4. Ejecutar la aplicación

```bash
# Iniciar el servidor de desarrollo (Metro Bundler)
npm start
```

También puedes abrir una plataforma directamente:

```bash
npm run ios       # Simulador iOS (solo macOS)
npm run android   # Emulador Android o dispositivo por USB
npm run web       # Navegador web
```

### 5. Verificar que el proyecto está sano

```bash
# Comprobar tipos de TypeScript (debe terminar sin errores)
npx tsc --noEmit

# Ejecutar linter de Expo
npm run lint
```

---

## Configuración adicional

### Variables de entorno (al conectar la API)

Crea un archivo `.env.local` en la raíz del proyecto (ignorado por Git). Todas las variables visibles en el cliente móvil deben llevar el prefijo `EXPO_PUBLIC_`:

```env
# URL base de la API REST (local o staging)
EXPO_PUBLIC_API_URL=https://api-staging.tudominio.com

# Entorno actual (development | staging | production)
EXPO_PUBLIC_APP_ENV=development

# DSN público de Sentry para reporte de crashes en móvil (opcional)
EXPO_PUBLIC_SENTRY_DSN=
```

> **Seguridad:** Nunca guardes llaves privadas, tokens maestros ni credenciales de servidor en el código móvil ni en archivos versionados en Git.

### Solución de problemas frecuentes

- **El editor marca errores de JSX o módulos faltantes después de `npm install`:**
  1. Presiona `Cmd + Shift + P` (macOS) o `Ctrl + Shift + P` (Windows/Linux).
  2. Ejecuta **`TypeScript: Restart TS Server`**.
  3. Verifica en **`TypeScript: Select TypeScript Version...`** que esté seleccionada **`Use Workspace Version`**.
- **Metro Bundler tiene caché vieja o comportamiento extraño:**
  ```bash
  npx expo start -c
  ```

---

## Stack base ya incluido

| Tecnología | Versión en `package.json` | Uso |
| :--- | :--- | :--- |
| **Expo SDK** | `~57.0.13` | Framework móvil y tooling |
| **React Native** | `0.86.2` | Runtime nativo iOS / Android |
| **React** | `19.2.3` | UI declarativa (con `reactCompiler` activo) |
| **Expo Router** | `~57.0.13` | Navegación basada en archivos (`src/app/`) con `typedRoutes` |
| **TypeScript** | `~6.0.3` | Tipado estricto (`tsconfig.json`) |
| **Reanimated / Gesture Handler** | `4.5.1` / `~2.32.0` | Animaciones y gestos nativos |

> **Nota:** Antes de escribir código nuevo, consulta la documentación versionada de Expo para este SDK (`https://docs.expo.dev/versions/v57.0.0/`, referenciada en `AGENTS.md`).

---

## Documentación técnica (Solo Móvil)

Toda la especificación funcional y técnica para construir la app móvil se encuentra en [`docs/`](./docs):

| Documento | Contenido |
| :--- | :--- |
| [Arquitectura Móvil y Módulos](./docs/ARQUITECTURA_MOVIL.md) | Roles (`admin` y `employee`), navegación condicional, pantallas por módulo, máquina de estados de pedidos y lineamientos UX en campo. |
| [Operación Offline, Evidencias y Push](./docs/OFFLINE_Y_EVIDENCIAS.md) | Diseño del *Outbox Pattern* para choferes, idempotencia (`client_mutation_id`), cámara + *Presigned URLs* y eventos de notificaciones push (FCM/APNs). |
| [Plan de Desarrollo, Cuentas y Pruebas Móviles](./docs/PLAN_Y_PRUEBAS_MOVIL.md) | Hoja de ruta móvil (Fases 3 a 6), cuentas requeridas, casos de prueba críticos y mitigación de riesgos en campo. |

---

## Alcance de este repositorio (MVP Móvil)

### Incluido
- **App única con navegación condicional por rol** (`admin` vs. `employee`).
- **Módulo Administrador (`admin`):** Tablero de pedidos, confirmación/rechazo de pre-reservas, comparativo de solicitudes de modificación, inventario (total, dañado y faltante), precios, zonas de flete, flotilla, asignación de rutas a repartidores **o auto-asignación del propio administrador**, ejecución directa de entregas/recolecciones en modo campo sin requerir empleados y cierre de pedidos.
- **Módulo Empleado (`employee`):** Hoja de ruta diaria, checklists de carga/entrega/recolección, firma, captura de fotos y reporte de daños/faltantes con interfaz de alto contraste y botones grandes.
- **Outbox offline del chofer:** Cola local en SQLite/MMKV con sincronización secuencial idempotente al recuperar señal.
- **Evidencias vía Presigned URLs** y **notificaciones push (FCM / APNs)**.

### Fuera de alcance en este repositorio
- Backend, base de datos, cola de trabajos y lógica de servidor.
- Integración con WhatsApp Cloud API y asistente de IA.
- App pública para clientes finales o panel web administrativo.
- Pasarelas de pago dentro de la app (cobros fuera de plataforma en MVP).
- Rol intermedio **"Encargado"** (postergado a post-MVP).
- Publicación pública en tiendas durante el piloto (se usará **TestFlight** y **Google Play Internal Testing**).

---

## Dependencias por instalar al desarrollar los módulos (Fase 3)

Cuando comiences a implementar los módulos descritos en `docs/`, instala los paquetes faltantes usando siempre `npx expo install` para mantener compatibilidad con Expo SDK 57:

```bash
# Sesión segura (JWT)
npx expo install expo-secure-store

# Cola offline (Outbox del chofer)
npx expo install expo-sqlite
# Alternativa clave-valor cifrado: react-native-mmkv (requiere Development Build)

# Detección de conectividad de red
npx expo install @react-native-community/netinfo

# Cámara nativa y compresión de evidencias fotográficas
npx expo install expo-camera expo-image-manipulator expo-file-system

# Notificaciones push (FCM / APNs) — expo-device ya está instalado
npx expo install expo-notifications

# UUID v4 para idempotencia offline (client_mutation_id)
npx expo install expo-crypto
```

---

## Estructura del proyecto

### Estructura actual

```text
MesasApp/
├── app.json                  # Configuración de Expo
├── package.json              # Dependencias base y scripts npm
├── tsconfig.json             # Configuración TypeScript (alias @/* -> ./src/*)
├── assets/                   # Íconos y splash screen base
├── docs/                     # Especificación técnica móvil
└── src/
    └── app/
        ├── _layout.tsx       # Layout raíz de Expo Router
        └── index.tsx         # Pantalla inicial en blanco
```

### Estructura objetivo recomendada para `src/`

```text
src/
├── app/                      # Rutas de Expo Router (solo pantallas y layouts)
│   ├── _layout.tsx           # Verificación de sesión JWT y redirección por rol
│   ├── (auth)/               # Inicio de sesión
│   │   └── login.tsx
│   ├── (admin)/              # Módulo Administrador (Dueño)
│   │   ├── _layout.tsx
│   │   ├── index.tsx         # Tablero de pedidos y alertas prioritarias
│   │   ├── orders/           # Detalle, aprobación de pre-reservas y modificaciones
│   │   ├── inventory/        # Catálogo, stock (total/dañado/faltante) y precios
│   │   └── logistics/        # Flotilla, choferes, zonas de flete y asignaciones
│   └── (employee)/           # Módulo Empleado / Repartidor
│       ├── _layout.tsx
│       ├── index.tsx         # Hoja de ruta diaria
│       └── routes/           # Checklists (carga, entrega, recolección), cámara y daños
├── components/               # Componentes UI reutilizables
├── features/                 # Lógica por dominio (auth, orders, inventory, routes, outbox)
├── services/                 # Cliente HTTP REST, Presigned URLs y registro Push
├── storage/                  # SQLite/MMKV del Outbox y manejo de SecureStore
├── types/                    # Tipos TypeScript (roles, estados de pedido, entidades)
└── constants/                # Tema, colores de alto contraste y constantes de estado
```

---

## Compilación y distribución interna (Piloto)

Para generar builds nativos de desarrollo o pruebas internas (**TestFlight** en iOS y **Google Play Internal Testing** en Android) usando EAS:

```bash
# Instalar EAS CLI (si aún no lo tienes)
npm install -g eas-cli

# Iniciar sesión en Expo
eas login

# Configurar proyecto EAS (genera eas.json al iniciar Fase 3)
eas build:configure

# Generar build de desarrollo o de piloto
eas build --profile development --platform all
eas build --profile preview --platform all
```
