# SillitasApp — Aplicación Móvil

Aplicación móvil multiplataforma (**iOS** y **Android**) construida con **React Native + Expo** para la operación interna de negocios de renta de mobiliario para eventos (sillas, mesas, mantelería, vajilla, toldos y carpas).

> **Estado actual del repositorio:** Proyecto base limpio en **React Native + Expo Router** (solo con `src/app/_layout.tsx` y `src/app/index.tsx` en blanco), listo para clonar, instalar dependencias con `npm install` y comenzar a desarrollar los módulos de la app móvil.

---

## Stack base ya incluido en el proyecto

Este repositorio ya cuenta con la configuración inicial lista para trabajar:

- **Expo SDK:** `~57.0.13`
- **React Native:** `0.86.2` / **React:** `19.2.3`
- **Navegación:** `expo-router` (`~57.0.13`) con `typedRoutes` y `reactCompiler` habilitados en `app.json`
- **Lenguaje:** TypeScript (`~6.0.3`) en modo estricto (`tsconfig.json`)
- **Animaciones y gestos:** `react-native-reanimated`, `react-native-gesture-handler`, `react-native-screens`, `react-native-safe-area-context`
- **Utilidades Expo base:** `expo-constants`, `expo-device`, `expo-font`, `expo-image`, `expo-linking`, `expo-splash-screen`, `expo-status-bar`, `expo-system-ui`, `expo-web-browser`

> **Nota:** Antes de escribir código, revisa la documentación oficial versionada de Expo para este SDK (`https://docs.expo.dev/versions/v57.0.0/`, referenciada en `AGENTS.md`).

---

## Alcance de este repositorio (Solo Móvil — MVP)

Este repositorio corresponde **exclusivamente a la aplicación móvil** de SillitasApp.

### Incluido en el MVP móvil
- **App única con navegación condicional por rol:** Una sola base de código que renderiza el módulo correspondiente según el rol autenticado (`admin` o `employee`).
- **Módulo Administrador (`admin`):** Revisión y confirmación/rechazo de pre-reservas, tablero de pedidos, gestión de catálogo e inventario (stock total, dañado y faltante), configuración de precios, zonas de flete y flotilla, asignación de rutas a choferes, aprobación de solicitudes de modificación y cierre definitivo de pedidos.
- **Módulo Empleado / Repartidor (`employee`):** Hojas de ruta diarias asignadas, checklists interactivos de carga en bodega, entrega y recolección, captura de firmas y evidencia fotográfica con cámara nativa, y reporte de daños o faltantes.
- **Operación offline segura (Outbox del Chofer):** Cola local en SQLite o MMKV cifrado para registrar checklists, notas y fotos en zonas sin cobertura celular, con sincronización idempotente al recuperar conexión.
- **Subida directa de evidencias:** Optimización de imágenes en el dispositivo y carga directa mediante *Presigned URLs* (sin enviar binarios pesados a través del servidor de aplicación).
- **Notificaciones Push (FCM / APNs):** Alertas críticas en tiempo real (nuevas pre-reservas, avisos preventivos de vencimiento, solicitudes de modificación y asignación de rutas).

### Fuera de alcance en este repositorio / MVP
- Backend, base de datos, cola de trabajos y lógica de servidor.
- Integración con WhatsApp Cloud API y asistente de IA.
- App pública para clientes finales o portal web administrativo.
- Pasarelas de pago dentro de la app (los cobros y anticipos se validan fuera de la plataforma en el MVP).
- Rol intermedio de **"Encargado"** (postergado a etapas post-MVP).
- Lectura masiva por códigos QR/RFID y subalquiler entre proveedores.
- Distribución pública en App Store / Google Play Store durante el piloto (se distribuirá mediante **TestFlight** y **Google Play Internal Testing**).

---

## Documentación técnica

Antes de comenzar a desarrollar los módulos, consulta la documentación detallada en la carpeta [`docs/`](./docs):

| Documento | Contenido |
| :--- | :--- |
| [Arquitectura Móvil y Módulos](./docs/ARQUITECTURA_MOVIL.md) | Roles, navegación condicional, pantallas por módulo (`admin` y `employee`), máquina de estados de pedidos y lineamientos UX. |
| [Operación Offline, Evidencias y Push](./docs/OFFLINE_Y_EVIDENCIAS.md) | Diseño del *Outbox Pattern* para repartidores, idempotencia (`client_mutation_id`), flujo de cámara + *Presigned URLs* y eventos de notificaciones push. |
| [Plan de Desarrollo, Cuentas y Pruebas Móviles](./docs/PLAN_Y_PRUEBAS_MOVIL.md) | Fases de desarrollo móvil (Fases 3 a 6), cuentas necesarias, matriz de casos de prueba móviles y mitigación de riesgos en campo. |

---

## Prerrequisitos del entorno

Asegúrate de contar con las siguientes herramientas instaladas en tu equipo:

- **Node.js** (versión LTS recomendada: v20+ o v22+) y **npm**.
- **Git** para control de versiones.
- **Watchman** *(solo macOS, recomendado por React Native)*: `brew install watchman`.
- **iOS *(solo macOS)*:** Xcode instalado desde la App Store con iOS Simulator configurado.
- **Android:** Android Studio con Android SDK, Platform Tools (`adb`) y al menos un dispositivo virtual (AVD / Emulator) configurado.
- **Dispositivo físico (opcional):** **Expo Go** para pruebas rápidas iniciales o **Development Build** (requerido al integrar cámara avanzada, MMKV o notificaciones push nativas).
- **EAS CLI** *(para compilaciones en la nube y distribución a TestFlight / Play Internal Testing)*:
  ```bash
  npm install -g eas-cli
  ```

---

## Instalación y ejecución local

### 1. Clonar el repositorio e instalar dependencias

```bash
git clone https://github.com/DaniDuran09/MesasApp.git
cd MesasApp
npm install
```

### 2. Ejecutar la aplicación

```bash
# Iniciar Metro Bundler (Expo)
npm start

# Abrir directamente en simulador iOS (solo macOS)
npm run ios

# Abrir directamente en emulador Android
npm run android

# Abrir en navegador web
npm run web
```

### 3. Verificación de tipos y linter

```bash
# Verificar TypeScript sin generar archivos
npx tsc --noEmit

# Ejecutar linter de Expo
npm run lint
```

### 4. Variables de entorno (al conectar la API)

Crea un archivo `.env.local` o `.env` en la raíz (ignorado por Git). Todas las variables accesibles desde el cliente en Expo deben usar el prefijo `EXPO_PUBLIC_`:

```env
# URL base de la API REST (entorno local o staging)
EXPO_PUBLIC_API_URL=https://api-staging.tudominio.com

# Ambiente actual de ejecución (development | staging | production)
EXPO_PUBLIC_APP_ENV=development

# DSN público de Sentry para monitoreo de errores en móvil (opcional en local)
EXPO_PUBLIC_SENTRY_DSN=
```

> **Seguridad:** Nunca guardes llaves privadas, tokens maestros, secretos de almacenamiento ni credenciales de servidor en el código móvil ni en archivos versionados en Git.

---

## Dependencias adicionales por instalar (al implementar Fase 3)

La base de navegación y Expo Router ya está instalada en `package.json`. Conforme se implementen los módulos descritos en `docs/`, instala únicamente los paquetes adicionales necesarios usando `npx expo install` para mantener compatibilidad con el SDK 57:

```bash
# Almacenamiento seguro de sesión (JWT)
npx expo install expo-secure-store

# Persistencia local para Outbox offline del chofer (elegir una o combinar)
npx expo install expo-sqlite
# Alternativa clave-valor cifrado: react-native-mmkv (requiere Development Build)

# Detección de conectividad para sincronización del Outbox
npx expo install @react-native-community/netinfo

# Cámara nativa y optimización de evidencias fotográficas
npx expo install expo-camera expo-image-manipulator expo-file-system

# Notificaciones push (FCM / APNs) — expo-device ya está incluido
npx expo install expo-notifications

# Generación de UUID v4 para client_mutation_id (idempotencia offline)
npx expo install expo-crypto
```

> **Importante:** Módulos nativos como notificaciones push remotas, cámara avanzada y MMKV requieren un **Development Build** (`eas build --profile development` o `npx expo prebuild`) en lugar de Expo Go.

---

## Estructura del proyecto

### Estructura actual (base limpia)

```text
MesasApp/
├── app.json                  # Configuración de Expo (nombre, íconos, plugins, typedRoutes)
├── package.json              # Dependencias base de Expo SDK 57 + React Native
├── tsconfig.json             # Configuración TypeScript estricta (alias @/* -> ./src/*)
├── assets/                   # Íconos y splash screen base
├── docs/                     # Documentación técnica y funcional (solo móvil)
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
│   ├── (auth)/               # Flujo de inicio de sesión
│   │   └── login.tsx
│   ├── (admin)/              # Módulo Administrador (Dueño)
│   │   ├── _layout.tsx       # Navegación por tabs del administrador
│   │   ├── index.tsx         # Tablero de pedidos y alertas prioritarias
│   │   ├── orders/           # Detalle de pedido, aprobación de pre-reservas y modificaciones
│   │   ├── inventory/        # Catálogo, stock disponible/dañado/faltante y precios
│   │   └── logistics/        # Flotilla, choferes, zonas de flete y asignaciones
│   └── (employee)/           # Módulo Empleado / Repartidor
│       ├── _layout.tsx       # Navegación simplificada de alto contraste
│       ├── index.tsx         # Hoja de ruta diaria asignada
│       └── routes/           # Checklists (carga, entrega, recolección), cámara y daños
├── components/               # Componentes UI reutilizables
├── features/                 # Lógica por dominio (auth, orders, inventory, routes, outbox)
├── services/                 # Cliente HTTP REST, subida a Presigned URLs y registro Push
├── storage/                  # Esquema SQLite/MMKV del Outbox y manejo de SecureStore
├── types/                    # Tipos TypeScript (roles, estados de pedido, entidades)
└── constants/                # Tema visual, colores de alto contraste y constantes de estado
```

---

## Compilación y distribución interna (Piloto)

Para generar builds nativos de desarrollo o distribución interna (**TestFlight** en iOS y **Google Play Internal Testing** en Android) mediante EAS:

```bash
# Iniciar sesión en Expo
eas login

# Configurar proyecto EAS (genera eas.json al iniciar la Fase 3)
eas build:configure

# Generar build de desarrollo
eas build --profile development --platform all

# Generar build de piloto (preview) para pruebas en campo
eas build --profile preview --platform all
```

---

## Convenciones y estándares recomendados

- **TypeScript estricto:** Mantener `"strict": true` en `tsconfig.json` y validar con `npx tsc --noEmit`.
- **Alias de rutas:** Usar `@/` para importar desde `src/` y `@/assets/` para recursos en `assets/`.
- **Diseño orientado a campo (Módulo Empleado):** Botones grandes, tipografía clara, alto contraste y retroalimentación visible del estado de sincronización offline.
- **Aislamiento de sesión:** Limpiar por completo caché local, tokens en `SecureStore` y estado en memoria al cerrar sesión.
