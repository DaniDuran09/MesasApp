# Operación Offline, Evidencias Fotográficas y Notificaciones Push

Este documento detalla los tres mecanismos técnicos críticos del cliente móvil definidos en el *Documento de Planeación y Arquitectura v1.0*: el **Outbox offline del chofer**, la **subida directa de evidencias vía Presigned URLs** y el **manejo de notificaciones push**.

---

## 1. Operación offline segura (Outbox Pattern)

En eventos realizados en quintas, jardines o zonas periféricas es frecuente operar con señal celular débil o nula. Para evitar pérdida de información o bloqueos al repartidor, la app implementa el patrón **Outbox**.

### Reglas estrictas de alcance offline
- **Prohibido offline:** La app móvil **NO** permite editar inventarios globales, modificar precios ni crear pedidos nuevos sin conexión.
- **Permitido offline (exclusivo del módulo `employee`):**
  - Completar checklists de carga, entrega y recolección.
  - Registrar notas de entrega, firmas y reportes de daños/faltantes.
  - Capturar fotografías de evidencia (guardando temporalmente el archivo comprimido en el almacenamiento local de la app).

### Diseño de la cola local (SQLite o MMKV cifrado)

Cada acción operativa realizada por el chofer genera un registro persistente en la tabla/cola `outbox_mutations`:

| Campo | Tipo | Propósito |
| :--- | :--- | :--- |
| `client_mutation_id` | `string` (UUID v4) | Identificador único generado en el dispositivo para garantizar **idempotencia** ante reintentos de red. |
| `type` | `string` | Tipo de acción (ej. `COMPLETE_LOADING`, `COMPLETE_DELIVERY`, `REPORT_PICKUP_DAMAGE`, `UPLOAD_EVIDENCE`). |
| `fulfillment_id` | `string` | Servicio/despacho al que pertenece la mutación. |
| `payload_json` | `string` | Datos serializados del checklist, notas, conteos o metadatos de daño. |
| `local_file_uri` | `string \| null` | Ruta local del archivo de imagen pendiente de subir (si aplica). |
| `status` | `'pending' \| 'syncing' \| 'failed' \| 'synced'` | Estado actual de sincronización. |
| `retry_count` | `number` | Contador de reintentos fallidos para backoff exponencial. |
| `created_at` | `string` (ISO 8601) | Marca de tiempo para garantizar el despacho **secuencial (FIFO)**. |

### Ciclo de sincronización idempotente

1. El chofer presiona **"Finalizar Entrega"** (o cualquier acción de checklist) sin señal.
2. La app genera un `client_mutation_id` (UUID v4), guarda la mutación y las rutas locales de las fotos en SQLite/MMKV y actualiza inmediatamente la UI para no entorpecer la labor en campo.
3. Un listener de conectividad (`@react-native-community/netinfo`) detecta cuando el dispositivo recupera Wi-Fi o datos móviles (4G/5G).
4. El motor del *Outbox* despacha las mutaciones `pending` **una por una en orden cronológico (`created_at ASC`)**:
   - Si la mutación incluye fotos, primero ejecuta el flujo de subida vía *Presigned URL* (Sección 2).
   - Luego envía la mutación a la API incluyendo el `client_mutation_id`.
   - Si la red se corta a mitad del envío y la app reintenta con el mismo `client_mutation_id`, la API reconoce la llave existente y evita duplicar registros o fotos.
5. Una vez confirmada la sincronización (`synced`), se limpia el archivo temporal local si ya no es necesario y se actualiza el indicador visual en pantalla.

---

## 2. Captura y subida directa de evidencias (Presigned URLs)

Los dispositivos móviles **nunca** deben enviar imágenes binarias pesadas directamente al servidor de aplicación. El flujo oficial es la subida directa al almacenamiento privado de objetos mediante *Presigned URLs*.

### Tipos de evidencia
- `delivery`: Evidencia del mobiliario entregado en buen estado en el domicilio.
- `pickup`: Evidencia del estado del mobiliario al momento de la recolección.
- `damage`: Evidencia específica de piezas rotas, quemadas, manchadas o faltantes (vinculada a notas y cantidad afectada).

### Flujo paso a paso (Subida — `PUT`)

```text
[ Cámara Nativa (expo-camera) ]
              │
              ▼  1. Compresión y redimensionado local (expo-image-manipulator)
[ Archivo JPEG/WebP optimizado en almacenamiento local ]
              │
              ▼  2. Solicitud a la API: extensión + tipo MIME + fulfillment_id + tipo
[ API retorna Presigned URL de subida (vigencia: 15 min) + file_key ]
              │
              ▼  3. Subida directa HTTP PUT del binario al bucket privado
[ Almacenamiento de Objetos (Cloudflare R2 / AWS S3) ]
              │
              ▼  4. Confirmación a la API con file_key + client_mutation_id
[ Evidencia vinculada al pedido/despacho ]
```

### Lineamientos clave de implementación
- **Optimización previa:** Redimensionar y comprimir las fotos en el dispositivo antes de subirlas (ej. ancho máximo ~1280–1600 px, calidad JPEG ~0.75) para reducir consumo de datos móviles en campo y acelerar la cola offline.
- **Manejo de expiración de URL:** La *Presigned URL* de subida caduca a los **15 minutos**. Si una foto estuvo en cola offline más tiempo, la app debe solicitar una nueva *Presigned URL* justo en el momento de sincronizar, nunca reutilizar una vencida.
- **Visualización segura (`GET`):** Para mostrar evidencias ya guardadas (ej. en el Módulo Administrador al revisar daños), la app solicita una *Presigned URL* de lectura temporal (vigencia máxima de **30 minutos**). No asumir URLs públicas permanentes.
- **Permisos de cámara:** Solicitar permiso de cámara de forma contextual y mostrar un estado claro con acceso directo a Ajustes del dispositivo si el usuario lo denegó.

---

## 3. Notificaciones Push (FCM / APNs)

La app móvil utiliza **Firebase Cloud Messaging (FCM)** en Android y **Apple Push Notification service (APNs)** en iOS (integrados mediante `expo-notifications` y *Development Builds*).

### Ciclo en el cliente móvil
1. Tras iniciar sesión exitosamente, la app solicita permiso de notificaciones al usuario.
2. Obtiene el token de dispositivo (FCM / APNs / Expo Push Token según la configuración elegida) y lo registra en la API asociado a la sesión actual.
3. Al cerrar sesión, desregistra el token del dispositivo para evitar recibir alertas de otra cuenta.
4. Implementa *deep linking* (con Expo Router) para que, al tocar una notificación, la app navegue directamente al pedido o a la hoja de ruta correspondiente.

### Eventos push esperados por rol

| Rol destinatario | Evento | Prioridad | Destino sugerido al tocar (*Deep Link*) |
| :--- | :--- | :--- | :--- |
| `admin` | Nueva pre-reserva generada | Alta | Detalle del pedido en `pre_reserved` |
| `admin` | Aviso preventivo de vencimiento (30–60 min antes de `expires_at`) | Alta | Detalle del pedido para confirmar anticipo o cancelar |
| `admin` | Solicitud de modificación de pedido confirmado/asignado | Alta | Pantalla de comparativo visual de modificación |
| `admin` | Caso escalado a atención humana | Alta | Bandeja de alertas / detalle del caso |
| `employee` | Nueva hoja de ruta o servicio asignado | Normal / Alta | Hoja de ruta diaria del repartidor |
