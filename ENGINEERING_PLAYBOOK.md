# Acuerdo de Ingenieria - Catalina's Web

Este documento define como vamos a convertir necesidades del negocio en cambios seguros, verificables y sostenibles. Es una guia de decisiones para el trabajo diario, no una invitacion a sobrearquitecturar ni a refactorizar todo de una vez.

## Objetivo del producto

Catalina's Web debe permitir que un bodeguero haga un pedido de forma clara y confiable, y que el equipo pueda confirmarlo, prepararlo, entregarlo y conciliar el pago sin perder informacion ni depender de correcciones manuales ocultas.

El exito se mide por resultados operativos: pedidos completados correctamente, tiempo desde solicitud hasta confirmacion, errores o ajustes por pedido, entregas a tiempo, diferencias de inventario y clientes que vuelven a pedir. La adopcion real se valida con usuarios; una funcionalidad implementada no equivale a una funcionalidad validada.

## Acuerdo de trabajo

1. **Empezar por el problema.** Cada tarea debe identificar usuario afectado, proceso actual, resultado esperado, reglas del negocio, excepciones y criterio observable de aceptacion. Si falta una regla que pueda afectar dinero, inventario, permisos o pedidos, se aclara antes de codificar.
2. **Investigar localmente antes de cambiar.** Seguir el flujo desde la pantalla hasta servicio, API, autorizacion y modelo. Formular una hipotesis verificable y elegir la comprobacion mas barata que pueda refutarla.
3. **Hacer cambios pequenos y coherentes.** Preferir una mejora vertical completa y revisable. No mezclar refactors generales con cambios de comportamiento; no introducir abstracciones, dependencias o servicios separados sin un problema concreto que lo justifique.
4. **Preservar el trabajo existente.** Revisar el estado de Git antes de editar. No sobrescribir ni descartar cambios ajenos a la tarea. Mantener el diff limitado y explicable.
5. **Verificar segun el riesgo.** Ejecutar primero la prueba mas cercana al comportamiento modificado. Para cambios de negocio, cubrir reglas y casos limite; para cambios de API, comprobar contrato y permisos; para cambios de UI, probar estados de carga, vacio, error, exito y uso movil.
6. **Cerrar el ciclo.** Actualizar documentacion y roadmap cuando cambie el comportamiento o el estado real. Informar que cambio, que se verifico, que no se pudo verificar y cualquier riesgo pendiente. No declarar listo algo solo porque compila.

## Definition of Done

Un cambio se considera terminado cuando:

- cumple criterios de aceptacion ligados a una tarea real del usuario;
- valida los datos en el servidor y aplica autenticacion/autorizacion donde corresponda;
- contempla errores, estados vacios, reintentos y doble envio cuando sean relevantes;
- incluye pruebas proporcionales al riesgo y pasan los chequeos disponibles;
- mantiene una experiencia usable en movil y escritorio cuando toca interfaz;
- no expone secretos ni datos personales innecesarios en respuestas o logs;
- deja documentados cambios de contrato, datos, configuracion, despliegue o recuperacion;
- tiene una forma conocida de detectar fallos y, si el cambio es de alto riesgo, de revertirlo o corregirlo sin perder datos.

## Reglas para datos y escalabilidad

### Integridad del negocio

- El backend es la autoridad para precio, total, costo, permisos, disponibilidad y transiciones de estado. El cliente puede proponer datos, pero no decidir valores financieros definitivos.
- Un pedido debe conservar una fotografia historica de los productos, precios, cantidades y costos usados al confirmarlo. Cambiar el catalogo despues no debe reescribir ventas pasadas.
- Los estados de pedido y pago deben tener transiciones permitidas y explicitas. Evitar que una repeticion de solicitud cobre dos veces, descuente stock de nuevo o duplique una notificacion.
- Inventario y dinero necesitan trazabilidad: quien hizo el cambio, que valor cambio, cuando y por que. Para ampliar volumen, preferir movimientos auditables y operaciones atomicas sobre modificar un saldo sin historial.
- Toda cantidad debe tener unidad definida; toda cifra monetaria debe tener moneda definida. Antes de ampliar pagos y reportes, acordar precision, conversion, tasa aplicada y momento de dicha tasa. No mezclar monedas ni depender de redondeos implicitos de `Number` para saldos contables.

### Consultas y crecimiento

- Medir las consultas reales mas usadas antes de optimizar. Crear indices a partir de filtros y ordenamientos observados, y comprobar su efecto con datos representativos.
- Las listas deben tener limites y paginacion estable; las respuestas deben devolver solo los campos necesarios. Evitar cargar historiales completos para vistas que muestran una pagina.
- Hacer las escrituras repetibles de forma segura cuando haya reintentos de navegador, webhook o proveedor. Usar claves de idempotencia o mecanismos equivalentes en operaciones criticas.
- Mantener limites para cargas, busquedas y archivos. Proteger endpoints publicos y webhooks con validacion, autenticacion o firma cuando aplique, limites de frecuencia y deduplicacion persistente si el proceso puede reiniciarse.
- Escalar primero con consultas, limites, indices, medicion y una arquitectura modular clara. No adoptar microservicios, colas, cache distribuida o particionamiento hasta que una carga medida o un requisito operativo lo demande.

### Cambios de esquema

Cada cambio de datos debe especificar compatibilidad con documentos existentes, valores por defecto, migracion o backfill, orden de despliegue y plan ante fallo. La aplicacion debe tolerar durante la transicion los datos antiguos y nuevos si ambos pueden coexistir. Nunca confiar en que un cambio de schema Mongoose actualice por si solo todos los documentos de MongoDB.

## Fiabilidad, seguridad y operacion

- Separar errores esperables de fallos internos; responder con un contrato consistente sin filtrar stack traces ni detalles sensibles.
- Registrar eventos utiles con identificador de solicitud, entidad y resultado, evitando tokens, comprobantes y datos personales innecesarios. Los logs deben ayudar a responder que paso con un pedido sin exponer informacion privada.
- Proteger rutas por rol y validar la propiedad del recurso en el servidor, no solo ocultar controles en la interfaz.
- Tener configuracion separada para desarrollo, pruebas y produccion; validar variables requeridas al iniciar y documentar como rotar secretos.
- Antes de depender de la aplicacion para operar, definir copias de seguridad, retencion y una prueba periodica de restauracion. Un backup no verificado no es un plan de recuperacion.
- Definir senales operativas minimas: disponibilidad de API y base de datos, errores de creacion/actualizacion de pedidos, fallos de webhook y retrasos de notificaciones. Una notificacion en tiempo real no debe ser la unica fuente de verdad del pedido.

## Proceso de entrega

1. **Descubrimiento:** describir actor, necesidad, flujo actual, excepciones y costo de equivocarse.
2. **Criterios:** redactar ejemplos verificables de exito y fallo, incluyendo permisos y datos existentes.
3. **Diseno ligero:** identificar componentes afectados, contrato de API, impacto en datos, seguridad, concurrencia y estrategia de recuperacion.
4. **Implementacion:** realizar el cambio mas pequeno que complete el flujo; mantener la logica de negocio fuera de componentes visuales cuando ya exista una capa adecuada.
5. **Verificacion:** correr prueba enfocada, lint y build aplicables; ejecutar una comprobacion manual del flujo cuando no haya automatizacion. No ignorar fallos preexistentes: registrarlos y distinguirlos de regresiones nuevas.
6. **Entrega:** revisar diff y documentos, desplegar primero a un entorno controlado cuando exista, observar errores y tener un criterio de rollback.
7. **Aprendizaje:** contrastar el resultado con usuarios y metricas; convertir hallazgos en tareas priorizadas, no en cambios improvisados durante la operacion.

## Priorizacion por riesgo

- **Critico:** dinero, inventario, autenticacion, permisos, datos personales, migraciones y estados de pedido. Requiere pruebas de reglas y errores, revision del impacto en datos y plan de recuperacion.
- **Alto:** creacion de pedidos, pagos, webhooks y produccion. Requiere pruebas de integracion o un recorrido verificable, idempotencia donde aplique y monitoreo.
- **Moderado:** navegacion, filtros, presentacion de datos. Requiere pruebas del comportamiento afectado y revision responsive.
- **Bajo:** cambios visuales aislados sin efecto en datos. Requiere build, revision visual y accesibilidad basica.

## Piloto con bodegueros

Antes de una adopcion amplia, realizar un piloto acotado con usuarios reales, catalogo y condiciones conocidos, soporte cercano y procedimiento manual alternativo. Registrar problemas sin culpar al usuario: si una persona se equivoca repetidamente, el flujo debe hacerse mas claro.

El piloto debe comprobar al menos que el bodeguero puede encontrar productos, entender disponibilidad y precio, enviar y confirmar un pedido, consultar su estado y resolver un cambio o cancelacion. El equipo debe poder recibirlo, prepararlo, registrar entrega y pago, y reconciliar inventario. Definir de antemano criterios de exito, limites de perdida aceptable y quien responde ante una incidencia.

## Primeras prioridades del proyecto

1. Recuperar una linea base reproducible: hacer que lint y build funcionen y configurar pruebas iniciales para reglas de pedidos, pagos e inventario.
2. Mapear y probar el flujo bodeguero de punta a punta con datos de prueba; documentar reglas de precio, disponibilidad, entrega, pagos parciales, cancelaciones y correcciones.
3. Revisar consistencia y concurrencia de dinero e inventario antes de aumentar el volumen; definir unidades, monedas, transiciones de estado e historial auditable.
4. Sincronizar `CONTEXT.MD`, `ROADMAP.md` y README con lo que existe, lo que esta en progreso y lo que aun no se ha validado con usuarios.
5. Ejecutar el piloto y priorizar el trabajo siguiente con evidencia de uso, incidencias y esfuerzo operativo.

## Responsabilidades compartidas

- **Producto y negocio:** aportar reglas reales, prioridades, ejemplos y acceso a usuarios; decidir que compromisos operativos y comerciales son aceptables.
- **Ingenieria:** explicitar riesgos y alternativas, proteger datos y compatibilidad, mantener cambios revisables y verificar lo que se afirma como terminado.
- **En conjunto:** no confundir una demo con una operacion confiable, ni complejidad tecnica con profesionalidad. La calidad se demuestra con decisiones justificadas, comportamiento observable y capacidad de recuperacion.