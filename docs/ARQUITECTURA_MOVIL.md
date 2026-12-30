# Arquitectura Móvil y Módulos — SillitasApp

Este documento describe la arquitectura funcional y de interfaz de la aplicación móvil de **SillitasApp** (React Native + Expo), derivada del *Documento de Planeación y Arquitectura v1.0*.

---

## 1. Decisiones técnicas clave (Móvil)

1. **Aplicación única con navegación condicional por rol:** Se construye una sola base de código en React Native (Expo) para iOS y Android. Tras autenticar al usuario con JWT, la app inspecciona su rol (`admin` o `employee`) y monta únicamente el grupo de navegación correspondiente.
2. **Postergación del rol "Encargado":** En el MVP solo existen dos perfiles operativos dentro de la app móvil: **Administrador / Dueño (`admin`)** y **Empleado / Repartidor (`employee`)**. El rol intermedio de "Encargado" se deja formalmente para etapas post-MVP.
3. **Sin cobros electrónicos dentro de la app en el MVP:** No se integran pasarelas de pago (Stripe / Mercado Pago). El administrador valida transferencias o anticipos bancarios fuera de la plataforma y luego confirma manualmente el pedido en la app.
4. **Control de permisos estricto por rol:** Un empleado únicamente puede consultar sus servicios asignados del día y ejecutar checklists/evidencias; no puede ver finanzas globales, catálogo completo ni aprobar pedidos.

---

## 2. Actores móviles y responsabilidades

| Rol (`role`) | Perfil | Responsabilidades principales en la app móvil |
| :--- | :--- | :--- |
| `admin` | Dueño / Administrador | Gestiona inventario base, precios, paquetes, zonas de flete y flotilla; aprueba o rechaza pre-reservas; revisa y aprueba solicitudes de modificación; asigna pedidos a repartidores **o a sí mismo (auto-asignación)** y vehículos; puede ejecutar entregas y recolecciones directamente desde su propia sesión en modo campo (ideal cuando opera sin empleados); revisa reportes de daños/faltantes y cierra pedidos; recibe alertas push críticas. |
| `employee` | Empleado / Repartidor | Consulta su hoja de ruta diaria; ejecuta checklists de carga en bodega, entrega en domicilio y recolección; captura firmas y evidencia fotográfica; reporta mermas/daños/faltantes; opera con cola offline local (*Outbox*). |

---

## 3. Flujo de autenticación y navegación condicional

```text
[ Inicio de la App ]
        │
        ▼
¿Existe sesión JWT válida en SecureStore?
   ├── No  ──▶ Grupo (auth): Login por teléfono + contraseña / Registro de negocio
   └── Sí  ──▶ Evaluar `user.role`
                 ├── "admin"    ──▶ Grupo (admin): Tabs de Administrador (+ acceso directo a Modo Chofer)
                 └── "employee" ──▶ Grupo (employee): Flujo Operativo / Hoja de Ruta
```

### Consideraciones de sesión
- Guardar tokens de autenticación exclusivamente en almacenamiento seguro del dispositivo (`expo-secure-store`), nunca en `AsyncStorage` plano.
- Enviar el token JWT en cada petición HTTP autenticada (`Authorization: Bearer <token>`).
- Si la API responde `401 Unauthorized`, invalidar sesión local y redirigir a `(auth)/login` (resguardando antes cualquier mutación pendiente en el *Outbox* del chofer para no perder trabajo en campo).

---

## 4. Ciclo de vida y estados de pedido visibles en la app

La app móvil debe representar y operar sobre los siguientes estados oficiales del pedido:

| Estado (`status`) | Etiqueta sugerida | Quién interactúa en la app | Descripción operativa |
| :--- | :--- | :--- | :--- |
| `pre_reserved` | Pre-reservado | `admin` | Inventario retenido temporalmente con fecha límite (`expires_at`, entre 1 y 4 h). Requiere validación de anticipo externo y confirmación o rechazo manual del admin. |
| `confirmed` | Confirmado | `admin` | Anticipo validado por el admin. Inventario bloqueado en firme; listo para asignarse a un chofer y vehículo. |
| `assigned` | Asignado | `admin` / `employee` | Pedido vinculado a un responsable (`employee` o `admin` auto-asignado) y vehículo; aparece en la hoja de ruta del usuario asignado. |
| `loading` | En carga | `employee` / `admin` | Responsable validando mobiliario en bodega mediante el checklist de carga. |
| `in_route` | En ruta | `employee` / `admin` | Vehículo en traslado hacia la dirección del evento. |
| `delivered` | Entregado | `employee` / `admin` | Mobiliario entregado al cliente con checklist, firma y evidencia fotográfica (`delivery`). |
| `in_pickup` | En recolección | `employee` / `admin` | Responsable en sitio auditando el mobiliario de retorno y reportando daños o faltantes (`pickup` / `damage`). |
| `closed` | Cerrado | `admin` | Admin revisa el reporte final de recolección y confirma el cierre definitivo del pedido. |
| `expired` | Vencido | `admin` (solo lectura) | Pre-reserva que agotó su tiempo límite sin confirmación. |
| `cancelled` | Cancelado | `admin` (solo lectura) | Pedido cancelado formalmente por el administrador. |

---

## 5. Especificación funcional por módulo

### 5.1 Módulo Administrador (`admin`)

#### A. Tablero principal y alertas prioritarias
- Lista de pedidos filtrable por estado (`pre_reserved`, `confirmed`, `assigned`, `loading`, `in_route`, `delivered`, `in_pickup`, `closed`, `expired`, `cancelled`) y por fecha.
- Destacar visualmente las **pre-reservas próximas a vencer** con contador regresivo hacia `expires_at`.
- Sección o indicador de **alertas prioritarias**: nuevas pre-reservas, avisos preventivos de vencimiento (30–60 min antes), solicitudes de modificación de pedidos y casos escalados a atención humana.

#### B. Detalle de pedido, aprobación y modificaciones
- Visualización de datos del cliente, dirección del evento (con coordenadas `lat`, `lng` para abrir en mapas), rango de fechas/bloqueo (`blocked_from`, `blocked_until`), desglose de artículos, flete, recargos, total (`total_amount`) y saldo pendiente (`balance_due`).
- **Acciones en `pre_reserved`:** Botones claros para **Confirmar pedido** (tras validar el anticipo fuera de la app) o **Rechazar / Cancelar**.
- **Solicitudes de modificación (en `confirmed` o `assigned`):** Vista comparativa clara:
  - Mobiliario original vs. nuevo mobiliario solicitado.
  - Diferencia económica resultante.
  - Botón explícito **"Aceptar cambio"** o rechazar solicitud.
- **Asignación logística (en `confirmed` o `assigned`):** Seleccionar responsable (`employee_id` — acepta cualquier repartidor activo o al propio administrador para auto-asignación), vehículo (`vehicle_id`) y fecha/hora programada de entrega/recolección.
- **Ejecución directa en campo (Modo Chofer del Admin):** Cuando el administrador se auto-asigna un pedido (o desea operar entregas sin empleados), puede abrir la hoja de ruta directamente desde el detalle del pedido, desde **Mis rutas** en el tablero principal o desde **Perfil de Negocio → Modo Chofer**, manteniendo su propia sesión sin cerrar sesión ni cambiar de cuenta.
- **Cierre definitivo (tras `in_pickup`):** Revisión de checklist de retorno, fotografías de evidencia y reporte de piezas dañadas o faltantes, con botón de **Cierre definitivo (`closed`)**.

#### C. Gestión de catálogo, inventario y tarifas
- **Artículos base (`products`):** Alta y edición de nombre, modelo, precio base por jornada de 24 h, tiempo de mantenimiento/limpieza (`buffer_hours`) y visibilidad del desglose de stock:
  - `total_qty`: Total físico propiedad del negocio.
  - `damaged_qty`: Unidades dañadas en reparación.
  - `missing_qty`: Unidades extraviadas.
- **Paquetes promocionales (`packages`):** Agrupaciones de productos con cantidades fijas y precio preferente.
- **Zonas de flete (`shipping_zones`):** Gestión de zonas/colonias o códigos postales, tarifa base de transporte y recargos por maniobras complejas (pisos sin elevador, horario nocturno).
- **Flotilla (`vehicles`) y operadores (`users`):** Administración de vehículos (placas, modelo, capacidad, chofer predeterminado) y cuentas de repartidores.
- **Historial de mermas y auditoría (`inventory_logs`):** Consulta de ajustes por roturas, extravíos, reparaciones o reingresos con enlace a la fotografía de evidencia.

---

### 5.2 Módulo Empleado / Repartidor (`employee`)

#### Lineamientos UX obligatorios en campo
Para mitigar la resistencia al uso de la app por parte de repartidores y facilitar el trabajo bajo sol o en movimiento:
- **Interfaz sumamente limpia**, sin saturación de menús ni métricas innecesarias.
- **Botones grandes** con áreas táctiles amplias y confirmaciones claras.
- **Alto contraste** y tipografía legible en exteriores.
- **Indicador persistente de conectividad y sincronización** (ej. "En línea", "Sin señal — 2 pendientes por enviar", "Sincronizando...").

#### Flujo operativo diario del repartidor
1. **Hoja de ruta diaria:** Lista ordenada de servicios asignados para el día (entregas y recolecciones), mostrando horario, dirección, botón para abrir navegación en app de mapas externa y estado actual.
2. **Carga en bodega (`assigned` → `loading` → `in_route`):**
   - Checklist interactivo con cada artículo y cantidad a subir al vehículo.
   - Botón principal para iniciar carga y luego marcar **Salida a ruta**.
3. **Entrega en domicilio (`in_route` → `delivered`):**
   - Checklist de entrega al cliente.
   - Captura de firma en pantalla (si aplica) y **evidencia fotográfica obligatoria** (`delivery`) mediante cámara nativa.
   - Botón **Finalizar entrega** (debe funcionar incluso sin señal, encolando en el *Outbox*).
4. **Recolección y auditoría de retorno (`delivered` → `in_pickup`):**
   - Conteo de mobiliario recuperado.
   - Formulario rápido para reportar **piezas dañadas o faltantes** (cantidad, notas y foto obligatoria tipo `damage` / `pickup`).
   - Registro del reporte final listo para cierre por el administrador.

---

## 6. Entidades principales consumidas por la app móvil

Resumen de los modelos de datos que la app tipará en TypeScript (`src/types/`) para comunicarse con la API REST:

- **Sesión / Usuario (`User`):** `id`, `name`, `email`, `role` (`'admin' | 'employee'`).
- **Cliente (`Customer`):** `id`, `name`, `phone`, `secondary_phone`, `default_address`, `notes`.
- **Producto (`Product`):** `id`, `name`, `model`, `total_qty`, `damaged_qty`, `missing_qty`, `daily_price`, `buffer_hours`.
- **Paquete (`Package`):** `id`, `name`, `price`, `items[]`.
- **Zona de flete (`ShippingZone`):** `id`, `name`, `postal_codes[]`, `base_fee`, `extra_charges`.
- **Vehículo (`Vehicle`):** `id`, `plates`, `model`, `capacity`, `default_employee_id`.
- **Pedido (`Order`):** `id`, `folio`, `customer`, `status`, `expires_at`, `blocked_from`, `blocked_until`, `event_address`, `lat`, `lng`, `total_amount`, `balance_due`, `items[]`.
- **Despacho (`Fulfillment`):** `id`, `order_id`, `vehicle_id`, `employee_id`, `scheduled_at`, `checklist_status`.
- **Evidencia (`Evidence`):** `id`, `fulfillment_id`, `type` (`'delivery' | 'pickup' | 'damage'`), `file_key`, `notes`, `timestamp`.
