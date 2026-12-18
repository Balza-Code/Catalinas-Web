# Traspaso de Proyecto - Catalina's Web

Este archivo prepara la continuacion del trabajo en otro chat. Es una fotografia del estado observado el 2026-12-06, no una afirmacion de que cada funcion haya sido validada en produccion.

## Objetivo compartido

Madurar Catalina's Web como una herramienta confiable para operar con bodegueros: pedidos claros y repetibles, preparacion y entrega trazables, pagos conciliables e inventario consistente. Profesionalizar el desarrollo mediante cambios pequenos, decisiones justificadas, pruebas, documentacion y aprendizaje con usuarios reales.

Leer primero [ENGINEERING_PLAYBOOK.md](ENGINEERING_PLAYBOOK.md) para el acuerdo de trabajo, criterios de terminado, prioridades por riesgo y principios de escalabilidad.

## Estado observado

- Repo en la rama `main`; el ultimo commit observado es `e80a31b` (`fix(bot): add intent classification to ignore non-order whatsapp messages`), igual a `origin/main` al momento de la revision.
- Hay numerosos cambios locales modificados y archivos nuevos sin commit en frontend y backend. Son trabajo existente del usuario: revisar `git status` antes de actuar y no descartarlos, sobrescribirlos ni asumir que estan terminados.
- El build frontend (`npm run build`) paso, con advertencia de bundle JavaScript mayor a 500 kB.
- `npm run lint` falla antes de analizar archivos: `eslint.config.js` contiene `env` dentro de flat config, clave que ESLint 9 no acepta. El bloque tambien define globals del navegador de manera global, aunque el repo incluye codigo Node en `backend/`; corregir el alcance de globals por tipo de archivo y luego ejecutar lint para descubrir errores reales.
- `backend/package.json` no tiene pruebas reales configuradas: `npm test` solo imprime `no test specified` y termina con error.
- `CONTEXT.MD`, `ROADMAP.md` y `README.md` tienen afirmaciones y prioridades desactualizadas o contradictorias. Ejemplos: notificaciones y produccion se presentan como completas en contexto y aparecen pendientes en roadmap; el roadmap mantiene tareas ya implementadas y otras aun no validadas.
- La app tiene areas de pedidos/POS, finanzas, clientes, recetas/produccion, WhatsApp y notificaciones. Hay trabajo reciente en curso en esas areas, pero el estado del diff por si solo no valida su comportamiento.

## Ideas de producto por evaluar, no implementar todavia

### Reportar pago con referencia

Se considera sustituir la subida habitual de comprobante por el numero de referencia bancaria. La referencia escrita por el cliente no prueba por si sola que el pago se recibio. Flujo candidato: cliente informa referencia y fecha; pedido queda `Pago reportado / Pendiente de verificacion`; negocio concilia contra el banco y registra quien/cuando confirma. Prever duplicados, errores de digitacion, pagos no encontrados y alternativa excepcional durante el piloto. No marcar automaticamente como pagado sin fuente bancaria confiable.

### Acceso de bodeguero con poca friccion

Se considera acceso por numero de telefono con codigo de un solo uso, posiblemente entregado por WhatsApp, y recordar un dispositivo para evitar autenticarse en cada visita. No se ha aprobado proveedor, mecanismo ni duracion de sesion. Resolver recuperacion de cuenta, telefono perdido/compartido, revocacion de dispositivos y proteccion de sesiones antes de implementar. El bot de pedidos no equivale por si solo a autenticacion.

### Validacion con usuarios

Antes de adoptar ampliamente estos cambios, probarlos con pocos bodegueros y observar si pueden pedir, reportar el pago y volver a su historial sin ayuda. Tener proceso manual alternativo y medir errores, tiempo, asistencia y conciliacion.

## Secuencia recomendada para ordenar la casa

1. **Establecer baseline sin alterar trabajo existente:** revisar `git status`, dependencias y scripts; clasificar cambios locales y no mezclar su integracion con limpieza general.
2. **Recuperar lint:** corregir la configuracion flat en `eslint.config.js` con globals por entorno/archivo; correr `npm run lint`, separar fallos preexistentes y repararlos en cambios acotados.
3. **Crear pruebas iniciales de alto valor:** elegir framework y cubrir reglas criticas de pedidos, pagos parciales, transiciones de estado e inventario. Confirmar primero las reglas reales del negocio.
4. **Mapear el flujo bodeguero de punta a punta:** pantalla -> servicio -> endpoint -> autorizacion -> controlador -> modelo -> respuesta/UI; anotar validaciones, estados de error y puntos manuales.
5. **Conciliar documentacion:** usar una sola fuente de estado y sincronizar `CONTEXT.MD`, `ROADMAP.md` y `README.md` con hecho, en curso, pendiente y no validado en campo.
6. **Priorizar integridad de datos antes de escalar:** revisar cantidades/unidades, monedas y precision, snapshots de items, escrituras concurrentes, idempotencia, indices y limites/paginacion con evidencia de consultas.
7. **Preparar piloto y observabilidad:** definir responsables, soporte, alternativa manual, criterios de exito, manejo de incidentes y respaldo/restauracion verificados.

No empezar con una reescritura, microservicios, cache o optimizacion especulativa. Primero medir, entender las reglas y proteger las operaciones de mayor riesgo.

## Primer ticket sugerido

**Restablecer una linea base reproducible de ESLint.**

- Criterio: `npm run lint` ejecuta ESLint 9 con flat config y reporta errores de codigo, no un error de configuracion.
- Alcance inicial: solo `eslint.config.js`; diferenciar globals de navegador y Node para evitar enmascarar problemas.
- Despues: ejecutar lint y registrar fallos restantes; no arreglar archivos ajenos al alcance sin clasificarlos.
- No tocar lockfiles ni actualizar dependencias salvo que el diagnostico demuestre que es necesario.

## Instrucciones para continuar

1. Inspeccionar de nuevo `git status --short`; el estado puede haber cambiado desde esta nota.
2. Leer este archivo y `ENGINEERING_PLAYBOOK.md`.
3. Confirmar el alcance del primer ticket y revisar el diff local de `eslint.config.js` antes de editar.
4. Preservar todos los cambios existentes y validar inmediatamente despues de la primera edicion.
5. Mantener como preguntas de negocio abiertas la conciliacion del numero de referencia y el modelo de acceso/passwordless; no tomar decisiones silenciosas.