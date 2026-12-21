# Catalina's Web — Guía del proyecto y traspaso

Documento único de referencia para entender el producto, preparar el entorno y continuar el desarrollo. Los estados de Git indicados abajo corresponden a la fecha de actualización; comprobarlos de nuevo antes de iniciar trabajo.

## 1. Propósito

Aplicación web para gestionar la operación de un negocio de repostería artesanal: ventas y pedidos, clientes, finanzas, inventario y producción. La prioridad es que los pedidos y pagos sean claros y trazables, y que los cambios que afectan dinero o inventario sean confiables.

## 2. Arquitectura y tecnologías

El repositorio contiene el frontend en `src/` y la API en `backend/`.

| Área | Tecnologías y responsabilidades |
| --- | --- |
| Interfaz | React 19, Vite, Tailwind CSS, React Router y Recharts |
| API | Node.js y Express |
| Persistencia | MongoDB con Mongoose |
| Autenticación | JWT |
| Archivos | Multer y Cloudinary |
| Tiempo real | Socket.IO |
| Asistencia de WhatsApp | Evolution API y clasificación de intención con IA |

### Directorios principales

- `src/components/`, `src/pages/`: componentes y pantallas de la aplicación.
- `src/context/`, `src/hooks/`: estado compartido y lógica reutilizable del cliente.
- `src/services/`: comunicación del frontend con la API.
- `backend/controllers/`, `backend/routers/`: lógica de API y rutas.
- `backend/models/`, `backend/middleware/`: modelos de datos y autenticación/autorización.

La API agrupa funcionalidades bajo rutas como `/api/auth`, `/api/catalinas`, `/api/orders`, `/api/admin` y `/api/expenses`.

## 3. Funcionalidades documentadas

El producto reúne gestión de pedidos y ventas desde el POS/tienda, clientes y cobranza, reportes financieros y gastos, recetas y producción por tandas. También se documentan notificaciones en tiempo real y automatización de pedidos entrantes por WhatsApp.

Esta lista describe áreas del producto, no certifica que cada flujo haya sido validado en producción ni con usuarios. Para cambios de negocio, verificar el comportamiento actual en el código y probar los casos relevantes antes de declarar una función lista.

## 4. Preparación y comandos

Requisitos: Node.js y npm. El frontend y el backend tienen dependencias y manifiestos separados.

```bash
# Terminal 1: instalar dependencias del frontend y arrancarlo
npm install
npm run dev

# Terminal 2: instalar dependencias del backend y arrancarlo
cd backend
npm install
npm run dev
```

Comandos disponibles desde la raíz:

```bash
npm run build
npm run lint
npm run preview
```

El backend ofrece `npm start` para iniciar `backend/index.js`. Configurar las variables de entorno requeridas por cada integración en el entorno local o de despliegue; no guardar credenciales en el repositorio. Consultar el código de configuración del servicio para identificar los nombres requeridos.

**Pruebas:** `backend/package.json` ejecuta `node --test` mediante `npm test`. La suite actual cubre el cálculo y validación de liquidaciones de pago; no cubre todavía la creación de pedidos ni el flujo completo del POS. `npm run lint` puede fallar antes de analizar el código porque la configuración actual usa `env`, opción incompatible con la configuración flat de ESLint 9.

## 5. Estado del repositorio

Actualizado el **18 de diciembre de 2026**:

- Rama actual: `main`.
- `HEAD` y `origin/main` coinciden en `9407f1fe5f05da5701ce2218461544a4a949e97a` (`feat(production): add baking assistant, productivity view, and utils`).
- El árbol de trabajo estaba limpio al revisar.
- **Los commits pendientes quedaron resueltos:** no había commits locales pendientes de integrar/publicar respecto de `origin/main` al hacer esta revisión.

Este estado puede cambiar; confirmar `git status --short`, `git branch --show-current` y la sincronización con el remoto antes de continuar o publicar cambios.

## 6. Prioridades recomendadas

1. Añadir una suite de pruebas enfocada en pedidos, transiciones de estado, pagos parciales e inventario.
2. Documentar y verificar de punta a punta los flujos principales: crear y actualizar pedidos, registrar pagos, preparar/entregar y ajustar inventario.
3. Revisar validación de datos, permisos e idempotencia en operaciones críticas de la API.
4. Medir consultas de listados y aplicar límites, paginación e índices según el uso real.
5. Validar los flujos con un grupo pequeño de usuarios y acordar un procedimiento manual de respaldo.

Tratar estas prioridades como propuestas de trabajo, no como compromisos aprobados. Evitar reescrituras y optimizaciones especulativas: primero confirmar el problema y las reglas de negocio.

## 7. Decisiones registradas y pendientes

### Moneda de registro acordada

- USD es la moneda base para precios, totales de pedidos, pagos registrados y reportes.
- Se conserva la caja física en Bs como saldo independiente. Los pagos digitales recibidos en Bs guardan el monto recibido y la tasa utilizada, pero se contabilizan en USD.
- Los pedidos históricos no se convierten automáticamente: los POS antiguos que guardaron el total en Bs sin tasa permanecen sin migrar y no se suman a los totales USD; siguen visibles en la caja Bs.

- **Conciliación de pagos:** una referencia de transferencia informada por el cliente no prueba por sí sola que el dinero fue recibido. Definir verificación y registro de quién confirma el pago antes de automatizar su estado.
- **Acceso de clientes mayoristas:** no asumir un mecanismo passwordless ni proveedor de autenticación sin acordar recuperación de cuenta, sesiones y revocación.
- **Operación del piloto:** acordar usuarios, soporte, alternativa manual y criterios de éxito antes de una adopción amplia.

### Inteligencia de negocio y productividad comercial (por evaluar, no implementar todavía)

- **Objetivo:** Aprovechar el historial real de pedidos para medir la demanda, visualizar la carga semanal, detectar patrones de compra en bodegueros y mejorar el seguimiento comercial.
- **Bloques propuestos:**
  - **Calendario operativo:** vista diaria/semanal por fecha de entrega con totales de unidades/bandejas, estado de pago y alertas de carga.
  - **Cadencia por cliente:** reglas simples (frecuencia promedio, día más repetido, mediana y variación) para identificar candidatos a venta fija semanal.
  - **Productividad comercial:** clientes "en ventana de compra" (días sin pedir sobre su patrón), ticket promedio, pagos parciales/pendientes y productos ancla por zona/bodega.
  - **Puente con producción y cobros:** cruzar demanda semanal con capacidad de horneado/tandas y conciliación, manteniendo intactas las reglas del negocio en backend.
- **Restricciones para V1:** no generar pedidos fijos automáticamente (solo sugerir para confirmar en 1 clic); resolver con agregaciones acotadas en MongoDB (sin modelos pesados ni colas); mantener consultas de solo lectura separadas de mutaciones críticas.
- **Plan incremental:**
  - **V0:** endpoint de resumen semanal/diario y calendario simple con filtros de estado y totales (verificar índices y tiempos).
  - **V1:** tabla de clientes con cadencia detectada y próximos/vencidos a pedir.
  - **V2:** validación en campo durante un par de semanas reales con el equipo.
- **Pregunta abierta antes de V0:** definir si el calendario responderá primero *qué días se satura el horno/producción* o *qué bodegueros deberían estar pidiendo esta semana*.

## 8. Criterios para continuar el desarrollo

- Revisar el estado de Git y preservar cambios que ya existan.
- Aclarar reglas de negocio cuando una decisión afecte dinero, inventario, permisos o pedidos.
- Hacer cambios pequeños, validar el flujo afectado y ejecutar los chequeos disponibles.
- Mantener documentación y estado del proyecto sincronizados con evidencia; distinguir lo implementado de lo probado y de lo validado en operación.
- No incluir secretos ni datos personales innecesarios en código, respuestas o logs.

## 9. Bitácora

### 21 de diciembre de 2026 — Moneda seleccionada en ventas del POS

- **Problema:** el POS permitía seleccionar USD o Bs, pero enviaba `monedaPago: "N/A"` al crear la orden. Además, `createOrder` en el backend reemplazaba siempre el valor recibido con `"N/A"`.
- **Cambio:** el POS envía la moneda seleccionada y el backend la conserva, usando `"N/A"` como valor por defecto para los flujos que no envían una moneda. Se aclaró en el formulario que el total de la orden y los reportes se mantienen en USD.
- **Estado del pago:** la moneda seleccionada no confirma que se haya recibido el dinero. La orden continúa con `pagado: 0`; la confirmación y liquidación del pago siguen ocurriendo por el flujo de registro de pago.
- **Verificación:** `npm run build` pasó (Vite mostró una advertencia sobre el tamaño de un bundle superior a 500 kB); `npm test` ejecutado desde `backend/` pasó con 4 pruebas. ESLint no pudo analizar el archivo POS porque la configuración actual contiene `env`, incompatible con ESLint 9.