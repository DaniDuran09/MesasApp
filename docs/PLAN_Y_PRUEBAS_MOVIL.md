# Plan de Desarrollo, Cuentas y Pruebas — App Móvil

Este documento resume exclusivamente las fases, cuentas, criterios de prueba y riesgos correspondientes al desarrollo y despliegue de la **aplicación móvil** de SillitasApp, extraídos del *Documento de Planeación y Arquitectura v1.0*.

---

## 1. Hoja de ruta de desarrollo móvil

Dentro del cronograma maestro de 24 semanas, los entregables móviles se concentran en las siguientes etapas:

### Fase 3: App Móvil React Native (Expo) y Notificaciones *(Semanas 7 a 13)*
- [ ] Inicializar el proyecto base en Expo + TypeScript + Expo Router.
- [ ] Implementar autenticación JWT, almacenamiento seguro en `SecureStore` y navegación condicional por rol (`admin` vs. `employee`).
- [ ] **Módulo Administrador:** Tablero de pedidos, vista de inventario (total, dañado, faltante), aprobación/rechazo de pre-reservas, comparativo de solicitudes de modificación, asignación de choferes/vehículos y cierre de pedidos.
- [ ] **Módulo Empleado:** Hojas de ruta diarias y checklists interactivos de carga, entrega y recolección con diseño de alto contraste y botones grandes.
- [ ] Integración de cámara nativa, compresión local de imágenes y subida directa vía *Presigned URLs*.
- [ ] Construcción del **Outbox offline** en SQLite/MMKV con `client_mutation_id` (UUID v4) y sincronización secuencial idempotente.
- [ ] Integración de notificaciones push (FCM y APNs) con *deep linking* a pedidos y rutas.

### Fase 4: Integración Integral y Pruebas Extremas *(Semanas 13 a 15)*
- [ ] Pruebas de punta a punta en ambiente de **Staging** contra datos reales de prueba.
- [ ] Simulación de desconexión forzada (modo avión / pérdida intermitente de señal) durante checklists y captura de evidencias en entrega.
- [ ] Verificación de que no existan fugas de tokens en logs locales ni acceso cruzado entre roles (`employee` intentando acceder a pantallas o acciones de `admin`).

### Fase 5: Piloto Operativo con Cliente 1 *(Semanas 15 a 19)*
- [ ] Generación de compilaciones internas con **EAS Build**.
- [ ] Distribución de la app al dueño y choferes del negocio piloto mediante **TestFlight** (iOS) y **Google Play Internal Testing** (Android).
- [ ] Capacitación en sitio a operadores y acompañamiento durante eventos reales de fin de semana para validar usabilidad en campo.

### Fase 6: Publicación Pública en Tiendas *(Semanas 19 a 24)*
- [ ] Preparación de fichas de tienda, metadatos, íconos, capturas de pantalla y textos legales (Aviso de Privacidad y Términos de Servicio).
- [ ] Trámite formal de revisión y publicación pública en **App Store** y **Google Play Store**.

---

## 2. Cuentas y servicios requeridos para móvil

| Plataforma / Servicio | Propósito en móvil | Cuándo se requiere | Costo referencial | Notas |
| :--- | :--- | :--- | :--- | :--- |
| **Expo / EAS** | Compilación en la nube (EAS Build) y CI/CD móvil. | Fase 3 | Gratuito (plan inicial) | Suficiente para builds internos durante desarrollo y piloto. |
| **Apple Developer Program** | Compilación y distribución en iPhone vía TestFlight y App Store. | Fase 0 / 3 | \$99 USD / año | Obligatorio para probar en iOS con dispositivos físicos del piloto. |
| **Google Play Console** | Distribución Android vía Internal Testing Tracks y Play Store. | Fase 0 / 3 | \$25 USD (pago único) | Obligatorio para pruebas internas y publicación Android. |
| **Firebase (FCM)** | Envío y recepción de notificaciones push en Android e iOS. | Fase 3 | Gratuito (Plan Spark) | Suficiente para desarrollo y piloto. |
| **Sentry** | Monitoreo de excepciones y crashes en la app móvil. | Fase 3 | Gratuito (Plan Developer) | Útil para detectar errores en dispositivos reales durante el piloto. |

---

## 3. Matriz de casos de prueba críticos (Móvil)

Casos extraídos del plan de pruebas maestro aplicables directamente a la app móvil:

| ID | Escenario de prueba | Condición inicial | Acción ejecutada en la app | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| **TC-03** | Alerta preventiva de vencimiento | Pedido en `pre_reserved` a 30 min de expirar. | Llega notificación push de alta prioridad al dispositivo del administrador. | El dispositivo muestra la alerta; al tocarla, abre directamente el detalle del pedido para confirmar o cancelar. |
| **TC-07** | Sincronización offline del chofer | Chofer sin señal de internet (modo avión) en domicilio de entrega. | Chofer completa checklist, captura 2 fotos y presiona **"Finalizar Entrega"**. Luego recupera señal 4G/Wi-Fi. | La app guarda todo en el *Outbox* local y permite continuar; al reconectar, sube las fotos y sincroniza secuencialmente usando `client_mutation_id` sin duplicar registros ni fotos. |
| **TC-08** | Registro de mermas y daños | Pedido en estado `in_pickup`. | Chofer reporta 3 sillas con pata rota y adjunta evidencia fotográfica (`damage`). Admin revisa y cierra. | Las fotos suben vía *Presigned URL*; el admin visualiza el reporte con evidencia y al cerrar (`closed`) el inventario refleja el aumento en `damaged_qty`. |
| **M-01** | Aislamiento de navegación por rol | Usuario autenticado con rol `employee`. | Inicia sesión o intenta abrir una ruta profunda de `(admin)`. | La app bloquea el acceso a rutas de administrador y mantiene al usuario estrictamente en el módulo `(employee)`. |
| **M-02** | Modificación de pedido confirmado | Pedido en `confirmed` con solicitud de cambio pendiente. | El administrador abre la alerta en la app móvil. | Se muestra el comparativo visual claro (mobiliario original vs. nuevo y diferencia económica) y permite aprobar o rechazar explícitamente. |
| **M-03** | Cierre de sesión seguro | Sesión activa en dispositivo compartido. | Usuario cierra sesión. | Se eliminan tokens de `SecureStore`, caché en memoria y suscripción de notificaciones push del dispositivo. |

---

## 4. Riesgos móviles y mitigaciones

| Riesgo detectado | Impacto | Probabilidad | Estrategia de mitigación en la app móvil |
| :--- | :--- | :--- | :--- |
| **Resistencia de repartidores al uso de la app** | Alto | Media | Diseñar una interfaz sumamente limpia, de botones grandes, pocos pasos y alto contraste; habilitar modo offline para que la falta de señal nunca entorpezca su trabajo. |
| **Redes celulares lentas o nulas en sitios de entrega** | Alto | Alta | Implementación obligatoria del *Outbox Pattern* en SQLite/MMKV para encolar checklists, firmas, notas y fotos comprimidas sin conexión activa, despachando de forma idempotente al reconectar. |
| **Consumo excesivo de datos móviles por fotografías** | Medio | Media | Comprimir y redimensionar las imágenes localmente antes de solicitar la *Presigned URL* y subirlas directamente al almacenamiento de objetos. |
