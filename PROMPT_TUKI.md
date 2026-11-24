# Tuki · Prompt maestro para Claude Code

Actuá como diseñador de producto y desarrollador mobile sénior. Trabajá en el repositorio que tengo abierto e implementá **Tuki**, la app para vecinos, comercios y prestadores de **Rafaela, Santa Fe, Argentina**. El nombre definitivo es **Tuki**, con esa grafía. Usalo debajo del ícono de inicio del teléfono, en la apertura de la app, los avisos, la ayuda, los comprobantes y el título de la revisión. Rafaela es la ciudad seleccionada. Yo voy a probarla, anotar cambios y seguir construyéndola con vos.

El producto es **una app para Android y iPhone**. Quiero abrir **esa misma experiencia en Google Chrome** durante el desarrollo. Las pantallas, los datos, la navegación y las reglas de negocio deben ser compartidos. La app debe renderizar componentes nativos en los teléfonos. La salida web se reserva para mi revisión local. Esta iteración usa operaciones de prueba.

**Qué quiero recibir primero.** Una persona tiene que poder elegir una cena, pedirla, recibirla incompleta y obtener una solución de Tuki. Después quiero recorrer una compra o reserva por talle, un turno, un presupuesto y una ficha de un lugar de la ciudad. El catálogo de rubros de este documento define hasta dónde puede crecer Tuki. Desarrollá las operaciones comunes una sola vez y configurá cada lugar con las acciones que realmente ofrece. La guía, la atención y las operaciones deben ser navegables en la misma app.

## Qué problema quiero resolver

Un vecino debería poder decir qué necesita, descubrir quién lo puede resolver en Rafaela y obtener una confirmación concreta. Si algo sale mal, debería encontrar a una persona con el contexto y la autoridad para darle una solución. Diseñá para quien pregunta **«¿Quién lo tiene o lo puede hacer?»** y después puede necesitar saber **«¿Quién se hace cargo si falla?»**.

Pensá en tres momentos. Un viernes queremos elegir una cena para tres con un presupuesto cerrado. El sábado necesito botines de mi talle para un partido y quiero saber que me guardaron el par antes de salir a probármelo. El lunes quiero saber si alguien puede arreglar mi bici y cuánto me costaría. Cada recorrido necesita una respuesta diferente.

## Inicio y navegación

- La primera pantalla abre directamente en Rafaela. El encabezado permite elegir una zona de prueba. Destacá la búsqueda **«¿Qué necesitás en Rafaela?»**, la entrada **«¿Qué pedimos?»** y dos accesos reconocibles a **Tiendas** y **Servicios**. El contenido puede recorrerse como invitado.
- La búsqueda encuentra productos, platos, oficios y nombres de locales aun con diferencias de mayúsculas, tildes o plurales frecuentes. Quien conoce el comercio puede ir directo a su ficha. Quien llega con una necesidad puede comparar opciones. Ofrecé filtros pertinentes a cada rubro y una salida útil cuando una búsqueda queda vacía.
- Probá consultas cotidianas, como «muzza para tres», «botines 42», «arreglar la bici», «cancha el sábado» y «qué feria hay hoy». Ordená por cumplimiento de las condiciones elegidas y explicá por qué aparece cada resultado. «Abierto» indica horario de atención. «Disponible para reservar» requiere disponibilidad comprobada del artículo, profesional o espacio.
- Usá tres destinos en la barra inferior. **Inicio** sirve para descubrir. **Actividad** reúne pedidos, reservas, presupuestos y turnos con su estado y próxima acción. **Ayuda** reúne casos abiertos y anteriores. El detalle de cada operación también tiene ayuda directa, a un toque.
- Organizá rubros y subrubros desde los datos para poder sumar cualquier actividad local. Además de ropa y deportes, incluí artículos que se puedan pedir o reservar en una ferretería, una librería y un negocio de artículos para el hogar ficticios. Un mismo negocio puede ofrecer productos y servicios. Una bicicletería puede vender cascos y tomar arreglos desde una sola ficha. Un prestador a domicilio también puede participar e indicar qué barrios atiende.
- Dentro de Inicio, **Lugares de Rafaela** permite explorar por barrio, rubro, nombre o paseo. La persona puede guardar una ficha y volver a ella. **Sugerir un lugar** recibe los datos de un negocio, emprendimiento o servicio que falta. Una búsqueda vacía también ofrece esa opción y conserva lo que se escribió.

## Qué lugares entran en Tuki

Tuki incluye negocios con sede en Rafaela, sucursales que atienden en la ciudad, prestadores con cobertura local comprobable y espacios informativos de la ciudad. Una organización puede tener varias sucursales. Cada una tiene sus horarios, catálogo, stock, área de entrega y punto de retiro. Un prestador puede trabajar en una sede, a domicilio, en un punto acordado o a distancia desde Rafaela. Una feria reúne puestos de titulares distintos en una fecha y un lugar. Un museo puede funcionar dentro de un complejo cultural. Guardá esas relaciones para que una búsqueda lleve a la persona al mostrador, puesto, sala o profesional correcto.

| Familia | Lugares y actividades contemplados | Qué acción tiene sentido |
|---|---|---|
| Comida preparada | Restaurantes, pizzerías, rotiserías, parrillas, bares, cafeterías, heladerías, viandas y cocinas de barrio | Resolver una comida, pedir para ahora, programar retiro o consultar una reserva de mesa si la ofrecen. |
| Alimentos y compras diarias | Supermercados, autoservicios, almacenes, kioscos, verdulerías, carnicerías, granjas, pescaderías, panaderías, dietéticas y distribuidores de bebidas | Comprar por unidad o peso, elegir retiro o envío y decidir qué hacer si falta un producto. |
| Ropa, calzado y accesorios | Indumentaria para distintas edades, uniformes, ropa de trabajo, lencería, zapaterías, marroquinerías, joyerías y alquiler de prendas | Consultar talle y color en una sucursal, reservar para probar, comprar o gestionar un cambio. |
| Deportes y aire libre | Casas de deportes, bicicleterías, camping, indumentaria de clubes y accesorios de entrenamiento | Consultar talle o medida, reservar equipamiento, retirar o pedir un arreglo. |
| Hogar, muebles y electro | Mueblerías, colchonerías, iluminación, bazares, blanquerías, electrodomésticos, decoración y viveros | Ver medidas, variantes y stock. Para objetos grandes, pedir costo y fecha de flete antes de confirmar. |
| Ferretería, obra y campo | Ferreterías, pinturerías, corralones, madereras, sanitarios, herramientas e insumos de jardín y campo | Buscar por especificación, unidad o cantidad. Consultar compatibilidad, retiro o entrega de materiales. |
| Tecnología y comunicación | Informática, telefonía, electrónica, accesorios, imprentas y servicios de reparación | Elegir modelo compatible, encargar impresión o pedir diagnóstico con costo previo. |
| Libros, regalos e infancias | Librerías, papelerías, jugueterías, cotillones, regalerías, artesanías, florerías y artículos para bebés | Consultar un título o modelo, reservar, encargar un regalo y acordar fecha de entrega. |
| Mascotas | Pet shops, peluquerías caninas, paseadores, guarderías y veterinarias | Comprar alimento, reservar baño o consultar un turno. |
| Belleza, bienestar y atención profesional | Peluquerías, barberías, manicura, estética, ópticas, farmacias, consultorios, centros de salud y laboratorios | Comprar artículos habilitados, reservar un servicio o consultar canales y horarios publicados. En salud, usar fichas informativas y turnos de ejemplo con datos ficticios. |
| Autos, motos y movilidad | Repuesteras, gomerías, talleres, lubricentros, lavaderos, estaciones de servicio, estacionamientos y remiserías | Consultar compatibilidad, reservar taller, pedir presupuesto o acceder a información del punto de atención. |
| Oficios, mantenimiento y logística | Plomería, electricidad, gas, refrigeración, albañilería, cerrajería, jardinería, limpieza, costura, lavanderías, fletes, mudanzas y mensajería | Consultar zona y costo de visita, cotizar un trabajo o coordinar retiro y devolución. |
| Profesionales y formación | Estudios contables, jurídicos, técnicos y de arquitectura, inmobiliarias, fotografía, academias, idiomas, música, apoyo escolar y formación en oficios | Consultar, pedir una cita o cotizar. Una clase puede ser individual, por cupo o a distancia. |
| Deporte y recreación | Clubes, gimnasios, canchas, piletas, escuelas deportivas, bowling, juegos y talleres recreativos | Reservar un recurso por franja horaria o un lugar dentro de una actividad con cupo. |
| Cultura, salidas y turismo | Cines, teatros, museos, bibliotecas, centros culturales, circuitos, hoteles, hospedajes y agencias | Ver ubicación y agenda con su fuente, guardar una salida o solicitar disponibilidad para determinadas fechas. |
| Fiestas y alquileres | Salones, peloteros, catering, pastelería por encargo, sonido, DJ, alquiler de vajilla, equipos o mobiliario | Indicar fecha, cantidad de personas o duración. Recibir presupuesto con traslado, seña y condiciones si corresponden. |
| Emprendimientos, ferias y puestos móviles | Talleres artesanales, ventas por encargo, showrooms con cita, puestos de feria, feriantes y food trucks | Consultar dónde y cuándo atienden, encargar y elegir un punto público de retiro cuando lo ofrezcan. |
| Industria, mayoristas y producción | Metalúrgicas, mecanizado, repuestos industriales, proveedores agropecuarios, distribuidores e insumos para comercios | Pedir cotización por cantidad, conocer pedido mínimo, plazo de fabricación y flete. |
| Gestiones y servicios de atención | Sucursales bancarias, mutuales, cooperativas, aseguradoras, gestorías, correo y puntos de atención de servicios | Encontrar la sucursal que realiza una gestión, consultar sus horarios y acceder al canal oficial o a un turno habilitado. |
| Espacios públicos, instituciones y comunidad | Plazas, parques, paseos comerciales, vecinales, centros comunitarios, oficinas públicas, terminales, puntos de reciclaje, cementerios y espacios de culto | Consultar ubicación, accesos o fuente oficial, ver actividades y sugerir una corrección. Habilitar reservas únicamente por acuerdo con quien las administra. |

Para sumar un rubro nuevo, registrá qué ofrece y cómo se concreta. Por ejemplo, una florería puede vender un ramo para hoy y cotizar el arreglo de un salón para diciembre. Si un negocio todavía atiende consultas por disponibilidad, ese es el botón que ve el vecino. Abrí categorías con contenido y dejá **Sugerir otro rubro** disponible. En la demo, cada modalidad tiene al menos un ejemplo que llega hasta el resultado. Las demás familias pueden usar una ficha útil o una solicitud de consulta.

### Cómo representar la ciudad

- Distinguí el **barrio** que la persona explora, la **dirección de destino**, la **sucursal** que acepta y el **lugar de retiro o prestación**. “Está en mi barrio” y “entrega en mi dirección” son datos independientes. Permití elegir la zona manualmente, incluso si se rechazó el permiso de ubicación.
- Para un edificio, trabajo o domicilio, pedí calle y altura y dejá piso, timbre o referencia como campos opcionales. Para un puesto, mostrá feria, fecha y ubicación del puesto. Para un servicio a domicilio, la ficha pública indica barrios atendidos y el domicilio de la visita se comparte con el prestador asignado al confirmarse. Para un emprendimiento en una vivienda, el titular elige qué punto de retiro es público.
- Modelá horarios cortados, días especiales, cierre temporal, última hora para tomar pedidos, actividad después de medianoche y próxima apertura. Si una sede cambia o suspende una fecha, avisá en las reservas afectadas y ofrecé la acción correspondiente. Si una entrega queda fuera de cobertura, conservá la selección y ofrecé retiro o cambio de destino.
- Como referencias geográficas reales podés usar **Paseo del Centro**, **Paseo Roca**, **Comercial Oeste** y **Paseo Yrigoyen**. Para una ficha cultural informativa, usá el **Complejo Cultural del Viejo Mercado**. Un lugar real conserva su fuente y fecha de verificación. La condición de comercio adherido, los turnos, precios y cupos de prueba se asignan a entidades ficticias identificadas. [Paseos comerciales del CCIRR](https://ccirr.org.ar/entidades-asociadas/Centros-Comerciales-Abiertos/) · [Complejo Cultural del Viejo Mercado](https://vivirafaela.rafaela.gob.ar/destino-rafaela/?id=162) · [Agenda de la ciudad](https://vivirafaela.rafaela.gob.ar/Agenda/)
- Cada ficha informa qué datos fueron confirmados, por quién y cuándo. Si se publica accesibilidad, describí el dato concreto declarado, como entrada sin escalón o baño accesible. Si falta información relevante, la persona puede consultarla o sugerir una corrección. Un cambio de sede guarda el historial de las operaciones anteriores.

## Por dónde entra y sale la persona

Hacé que cada una de estas pantallas tenga una entrada normal en la app, una acción principal y una forma de volver. Al volver a una lista, conservá búsqueda, filtros y posición. Los accesos de Revisión permiten llegar más rápido a la misma pantalla.

| Entrada | Qué puedo hacer | Dónde sigo |
|---|---|---|
| Inicio, búsqueda o categoría | Elegir zona, buscar una necesidad o un negocio, ajustar filtros y ordenar por criterios visibles | Resultados, ficha de sede o propuesta de comida. Una búsqueda vacía permite ampliar el filtro o sugerir un lugar. |
| Lugar, sucursal o puesto | Ver qué ofrece esa sede, si está abierta, cómo se llega, cuándo se actualizó y qué acciones admite | Producto, menú, turno, consulta, presupuesto, agenda o ficha guardada. |
| Plato, propuesta o producto | Elegir opciones, cantidad, talle o modalidad | Carrito, reserva o consulta según disponibilidad. El resumen muestra la sede elegida. |
| Carrito y confirmación | Revisar artículos, domicilio o punto de retiro, tiempos, total y pago de prueba | Comprobante y detalle en Actividad. Si cambia un dato, reviso la diferencia antes de aceptar. |
| Servicio, recurso o evento | Elegir profesional, fecha, horario, cupo o enviar una solicitud | Turno, reserva o presupuesto en Actividad. Una actividad informativa puede guardarse y abrir su fuente. |
| Actividad y avisos | Ver pendientes e historial, abrir un aviso y retomar la operación exacta | Seguimiento, reprogramación, cambio, cancelación o ayuda con el contexto cargado. |
| Ayuda | Elegir una operación o una consulta general sobre Tuki, adjuntar una explicación y ver el responsable | Caso con historial, próxima actualización, solución y reapertura. |
| Encabezado de Inicio | Revisar zona, direcciones, guardados y preferencias de avisos | Vuelvo a la tarea anterior con los cambios aplicados. El invitado puede usar estos datos en su dispositivo. |
| Directorio | Sugerir alta, avisar de una ficha duplicada o corregir un horario | Confirmación con número de sugerencia. La edición pública se aplica cuando la revisa quien administra el catálogo. |

## Gastronomía · ¿Qué pedimos?

1. Preguntá cuántas personas comen, cuánto quieren gastar **entre todas**, si alguna quiere una opción vegetariana, si prefieren envío o retiro y cuánto pueden esperar. Resolvelo con controles breves que se puedan editar. La búsqueda por plato o local también tiene que funcionar.
2. Armá hasta tres propuestas de **un solo local cada una**. Cada propuesta indica los platos y cantidades, para cuántos alcanzan según la porción declarada por el local, qué opción cubre la preferencia vegetariana, precio final y ventana estimada. Calculá con datos del menú. Para la demo alcanza con reglas deterministas.
3. Para considerar que una opción cumple, verificá disponibilidad, porciones, presupuesto con todos los cargos y extremo superior del tiempo estimado. Si hay que gastar más o esperar más, mostrá cuánto y dejá que la persona elija modificar ese límite.
4. Permití abrir una propuesta, editar cantidades y revisar comida, descuentos, envío y cualquier otro cargo antes de confirmar con un medio de pago simulado. Si se ofrece propina, el vecino elige expresamente el importe. Para envío, elegí una dirección de ejemplo. Para retiro, indicá punto y horario y recalculá el envío a cero. Conservá el carrito al volver y consultá antes de reemplazarlo por el de otro local. Desde Actividad puedo seguir la preparación, la salida a reparto o el aviso para retirar, y la entrega.

**Ejemplo obligatorio de la demo.** En un local ficticio, una pizza para dos cuesta $18.000 y una tarta individual vegetariana $8.000. Con envío de $2.000, la cena para tres cuesta **$28.000** y tarda entre 30 y 40 minutos. Cumple con un presupuesto de $30.000 y un máximo de 45 minutos. Incluí una segunda propuesta de $27.000 en comida más $4.000 de envío para comprobar que el cálculo descarte los $31.000 como coincidencia exacta.

## Tiendas · ¿Quién lo tiene?

Implementá indumentaria y casas de deportes con ejemplos que se puedan recorrer completos. La ficha de producto incluye fotos, precio, variantes relevantes, local, forma de entrega o retiro y condiciones de cambio del ejemplo. Al cambiar de talle o color, actualizá la disponibilidad de esa variante.

Quiero poder buscar **«botines de sintético talle 42»** y encontrar un par que se pueda reservar para probar en el local. Mostrá si está confirmado, hasta qué hora me lo guardan y qué tengo que hacer para retirarlo. La reserva aparece en Actividad. Si cancelo o vence, la unidad vuelve a estar disponible.

Para los comercios que actualizan el stock a mano, ofrecé **Consultar disponibilidad**. El vecino hace una sola consulta a los locales pertinentes que elija. Cada uno puede confirmar o indicar que se agotó. Una respuesta afirmativa muestra precio y vigencia, y permite reservar. Diferenciá visualmente **Por confirmar**, **Disponible** y **Reservado para vos**. Mientras el talle siga por confirmar, indicá en el detalle «Esperá la confirmación antes de acercarte». Si vence el plazo de respuesta, avisá y ofrecé consultar otra sede conservando el talle buscado.

Incluí una venta con retiro y otra con envío. Antes del pago, resumí sucursal, variantes y artículos, quién entrega, costo y franja. El comprobante conserva lo que se acordó aunque después cambie el catálogo. Si la última unidad está en otra sucursal, mostrame la dirección y el horario nuevos, y dejame decidir si la quiero. Un producto equivocado, dañado o de talle incorrecto puede generar una solicitud de cambio desde la compra. La solicitud reserva la variante de reemplazo cuando hay confirmación y conserva la relación con la venta original.

Para alimentos por peso, identificá el precio por unidad de medida, el peso solicitado y el total estimado. En la demo ofrecé **Omitir si falta** o **Consultarme por un reemplazo**. Si el nuevo artículo o peso cambia el importe fuera del límite acordado, pedí conformidad antes del cobro simulado.

## Servicios · Turnos y presupuestos

Incluí dos formas de contratar. Para un servicio con precio y duración conocidos, como un corte de pelo, mostrá horarios disponibles, permití reservar un turno y después reprogramarlo o cancelarlo. Cuando se libera el horario, debe volver a estar disponible.

Para un trabajo de alcance variable, como arreglar una bici, dejá describir el problema, elegir zona o entrega en taller y pedir un presupuesto. El prestador responde con lo que incluye, precio, vigencia y fecha posible. Si existe un costo de diagnóstico o visita, mostralo antes de enviar la solicitud. El vecino puede aceptar o rechazar la propuesta. **Solicitud enviada**, **Presupuesto recibido** y **Trabajo confirmado** representan hechos distintos. La ficha debe aclarar si el servicio es en local, a domicilio o ambas cosas.

Un turno ocupa a un profesional o recurso por una duración definida. Una clase admite varias personas hasta su cupo. Una cancha se reserva completa por franja. En una reprogramación conservá la reserva anterior hasta que se confirme la nueva. Si el profesional falta, ofrecé reprogramar o cancelar y abrí ayuda sobre esa reserva. Si para terminar un arreglo se descubre un gasto adicional, presentalo como una nueva propuesta que el cliente puede aceptar o rechazar. Conservá el presupuesto que aceptó originalmente.

## Quién actúa en cada punta

Probá los dos lados de una operación sobre el mismo registro. En esta primera versión los actores se representan con datos de prueba y acciones dentro de Revisión. Dejá el flujo del vecino en la app y usá los componentes compartidos para las vistas de trabajo. La selección libre de rol se habilita exclusivamente para la demo de desarrollo.

| Rol | Qué necesita ver | Qué puede resolver en la prueba |
|---|---|---|
| Vecino | Sus direcciones, pedidos, reservas, consultas, avisos y casos | Confirmar, elegir una alternativa, ver su importe, cancelar cuando corresponda y pedir ayuda. |
| Comercio o encargado de sucursal | La cola de su sede, stock por variante, horarios y demoras | Aceptar o rechazar, pausar un plato, confirmar un talle, proponer un reemplazo y marcar listo para retiro o reparto. |
| Prestador o responsable de un espacio | Agenda, recursos, cupos, barrio atendido y solicitud asociada | Cotizar, confirmar visita, bloquear un horario, proponer reprogramación y completar un trabajo. |
| Repartidor | La tarea asignada, el punto de retiro y los datos de entrega necesarios para ese viaje | Aceptar, avisar que retiró, indicar llegada, registrar entrega o abrir un incidente. |
| Atención local de Tuki | Operación, mensajes previos, opciones autorizadas, responsable y próximo contacto | Tomar el caso, contactar a quien corresponde, aplicar una solución, pasar el caso a la siguiente guardia y registrar el resultado. |
| Administración del catálogo | Altas sugeridas, correcciones, fichas duplicadas y orígenes de datos | Aprobar una corrección, vincular una sucursal o fusionar un duplicado conservando las referencias desde operaciones previas. |

Al cambiar de vecino en el simulador, cada uno ve sus propios mensajes, direcciones y operaciones. El comercio opera sobre las suyas, el repartidor recibe los datos necesarios para el viaje asignado y la persona que modera el catálogo revisa fichas públicas. Mantené las notas privadas de revisión fuera de los mensajes de los actores.

En reparto, la cocina y el viaje tienen estados independientes. Un pedido puede estar listo mientras espera repartidor. Si nadie acepta, informá la demora y ofrecé alternativas viables con el nuevo costo y horario. Si el repartidor llega y no encuentra a la persona, registrá el intento, siguiente paso y acceso a ayuda. La entrega se marca cuando se concreta. Para retiro en local, el circuito termina al registrar que alguien lo retiró. Los eventos en la demo tienen autor y hora, y llegan a Actividad aunque el vecino tenga los avisos del teléfono apagados.

## Ayuda local con capacidad de resolver

Este recorrido tiene la misma prioridad que comprar. Desde un pedido, reserva o turno, **Necesito ayuda** abre un caso vinculado a esa operación. El equipo recibe el detalle, los importes y el historial. Para un faltante, la persona marca el producto y la cantidad. Puede agregar una explicación corta.

Diseñá un caso que yo pueda vivir completo. La cena llega sin la tarta. Abro el pedido, marco la tarta y elijo entre pedir la reposición o el reintegro de **$8.000**. Una persona de atención de ejemplo toma el caso. Veo su nombre, qué está haciendo y a qué hora me actualizará. Si el local demora su respuesta, quien atiende puede aplicar la solución que el comercio autorizó previamente en el escenario de prueba.

Una reposición prometida sigue abierta hasta la entrega. Un reintegro solicitado sigue pendiente hasta que la simulación registra el importe devuelto. El historial conserva cada paso y el vecino puede tocar **Sigo con el problema** para reabrir el mismo caso. Aplicá cada reintegro una sola vez, incluso al tocar dos veces o recargar. Para una reserva de ropa o un turno incumplido, ofrecé opciones que correspondan a esa operación, como liberar la reserva o reprogramar.

Mostrá el horario de la atención local. Fuera de horario, guardá el reclamo e indicá cuándo se retoma. Identificá la atención y los movimientos de dinero como simulados en esta versión. La conversación tiene que poder resolverse dentro de la app.

La urgencia depende de lo que esté pasando. Un repartidor esperando en la puerta o una cena incompleta necesitan tratamiento durante la operación. Un cambio de talle puede coordinarse para el próximo horario comercial. Si cambia el turno del operador, el siguiente ve qué se prometió y cuándo. Cuando dos personas reportan el mismo incidente del pedido, vinculá las novedades al caso existente. Permití reportar un problema distinto sobre otro artículo.

Agregá al simulador una demora, un comercio que rechaza por falta de stock, un cobro pendiente, un intento de entrega fallido y un prestador que no concurre. Cada situación muestra quién puede actuar y qué queda pendiente. Si se pagó en efectivo, el caso debe poder registrar quién devuelve el importe y cómo se confirma la recepción. Una devolución al medio de prueba queda registrada por su monto y asociada al pago original.

## Qué pasa si cambian las condiciones

| Si sucede esto | Tuki tiene que hacer esto |
|---|---|
| Cambiaron precio, envío, porción, horario o talle desde la selección | Revalidar al confirmar, mostrar qué cambió y por cuánto. Conservar lo que todavía sirve y esperar la decisión del vecino. |
| Una reserva vence mientras la pantalla está abierta | Marcarla vencida, liberar la unidad o cupo una sola vez y dar acceso a consultar la disponibilidad actual. |
| Dos personas intentan quedarse con la última unidad u horario | En el simulador, una sola confirmación puede consumirlo. La otra persona conserva su búsqueda y ve alternativas de la misma variante o una fecha distinta. |
| Un pago de prueba está pendiente, es rechazado o se pierde la respuesta | Recuperar el resultado del mismo intento. Ante un rechazo confirmado se puede iniciar otro intento para el mismo pedido. Cada operación aprobada genera un solo comprobante. |
| Se corta la conexión | Permitir consultar lo guardado y conservar borradores. Si se cortó antes de enviar, indicar que falta enviar. Si se cortó después, recuperar el estado del mismo intento al volver y evitar duplicados. |
| El local cancela un pedido ya confirmado | Mostrar motivo y aviso, liberar las reservas pertinentes y seguir la devolución de lo que ya se cobró. Un importe pendiente de pago puede quedar cancelado. |
| Hay devolución parcial, reposición o cambio | Calcular sobre cantidades e importes netos de las líneas compradas, con sus descuentos aplicados. Registrar lo ya resuelto y evitar superar lo efectivamente cobrado. Mantener visible el resto de la operación. |
| El turno, el presupuesto o la feria cambian de fecha | Identificar las reservas afectadas, informar alternativas y permitir aceptar la nueva fecha o cancelar. Los presupuestos vencidos permiten pedir actualización. |
| Falta un dato fiable, se negó un permiso o el enlace abre algo vencido | Mostrar qué dato falta o qué pasó. Ofrecer zona manual, volver a la ficha vigente, revisar Actividad o informar una corrección, según corresponda. |

## Identidad visual e íconos

- Construí una identidad propia de comercio de cercanía. Como punto de partida, usá verde profundo `#103E35`, fondo claro `#F8FAF7`, tinta `#172823` y mandarina `#FFAE78` como acento con texto oscuro. Centralizá colores, espaciado, tipografía y nombre de marca para que podamos ajustarlos. Usá español argentino y voseo en todas las pantallas.
- **Cero íconos de Google.** Dibujá una familia propia en SVG con `react-native-svg`, grilla de 24 × 24, trazo ópticamente parejo y remates coherentes. Incluí las pestañas, búsqueda, filtros, comida, tiendas, servicios, seguimiento y ayuda. Revisá también los íconos heredados del proyecto inicial. Quedan excluidos Material Icons, Material Symbols, MaterialCommunityIcons, fuentes de íconos de Google y emojis usados como botones.
- Diseñá el símbolo de Tuki para que se reconozca tanto en el inicio de iPhone como bajo las distintas máscaras de Android. El logotipo se lee **Tuki**. En pantallas chicas, usá texto concreto en las acciones, como **Reservar talle 42**, **Pedir presupuesto** o **Ver mi reclamo**. Una situación pendiente o fallida tiene tanto cuidado visual como una venta exitosa.
- Dale protagonismo a lo que se decide en cada ficha. En comida, una foto reconocible del plato, porciones, total y demora. En ropa o deportes, el producto y el talle elegido. En servicios, quién hace el trabajo, dónde y cuándo. Usá imágenes locales con permiso de uso, proporciones consistentes y una presentación cuidada para fichas sin foto.
- Mantené legible el texto al agrandarlo. Usá objetivos táctiles de al menos 48 × 48, etiquetas accesibles en controles, foco visible en Chrome, texto además de color para los estados y movimiento reducido. Cuidá los márgenes del sistema, el teclado, la barra de inicio de iPhone y el botón Atrás de Android.

## Implementación y revisión en Google Chrome

Inspeccioná el repositorio y respetá el trabajo existente. Para un proyecto nuevo usá **Expo, React Native, TypeScript, Expo Router y React Native Web** con versiones estables compatibles. Instalá las dependencias de Expo con `npx expo install` cuando corresponda. Si el proyecto ya tiene una base móvil apta, conservá lo aprovechable y explicá cualquier adaptación importante. Las pantallas del producto usan componentes móviles compartidos.

Guardá los datos de ejemplo y las reglas de negocio fuera de las vistas. Usá pesos argentinos, formato `es-AR` e importes enteros en centavos para calcular. Usá un reloj de demo reproducible en hora de Rafaela para horarios y vencimientos. Persistí localmente carrito, operaciones y casos con el almacenamiento compatible con las tres plataformas. Un toque repetido o una recarga deben recuperar la misma operación. Usá comercios, personas y transacciones ficticios. La demo debe poder recorrerse sin registrar cuentas ni configurar claves o servicios externos.

Guardá referencias estables a la organización, la sucursal, la oferta o recurso, la operación, sus pagos de prueba y los casos asociados. Tomá una copia de precio, variante, condiciones, dirección acordada y horario al confirmar. Las modificaciones posteriores generan eventos con responsable, momento y motivo. Para las pruebas simulá dos vecinos, dos sucursales con stock distinto y un operador que cambia de turno. Los roles operan sobre la misma fuente de datos. Reservá en una sola actualización el último talle o turno y registrá el identificador del intento de confirmación. En un piloto multiusuario, el servidor deberá ser la autoridad sobre autorizaciones, stock, cupos y cobros.

**Quiero organizar cambios mientras uso la app en Chrome.** En desarrollo web, agregá una herramienta discreta y plegable llamada **Revisión**. En un monitor amplio, centrá la app en un ancho de teléfono y ubicá la herramienta fuera de ella. En una pantalla angosta, el teléfono ocupa todo el ancho y el revisor se abre bajo demanda. Habilitá estas cuatro funciones exclusivamente en la revisión de desarrollo.

1. Alternar entre anchos de referencia de 360, 390 y 412 px y volver al ancho disponible. La navegación, el scroll y los botones deben seguir funcionando.
2. Navegar el índice de pantallas y cargar escenarios reproducibles de cena, sucursales, talle por confirmar, turno, presupuesto, lugar cultural, feria y reclamo. Permitir elegir un actor de demo, avanzar el reloj y disparar eventos como falta de conexión, respuesta del comercio o acreditación del reintegro. Estos controles actualizan la misma operación que ve el vecino.
3. **Anotar mejora** guarda localmente una observación vinculada a pantalla, escenario, rol y ancho. Permití marcarla pendiente o resuelta, volver a abrir ese contexto y **Copiar mejoras pendientes** para pegártelas en mi próximo mensaje. Si el navegador impide copiar, dejá el texto seleccionable.
4. Restablecer los datos del escenario con confirmación. Mis notas sobreviven al restablecimiento y a una recarga de Chrome.

## Pruebas de aceptación

| Quiero probar | Resultado que tengo que poder ver |
|---|---|
| Pedir cena para tres con tope de $30.000 y 45 minutos | Encuentro la propuesta de $28.000. La de $31.000 queda fuera de las coincidencias y requiere aceptar $1.000 más. Al pasar a retiro, la primera vale $26.000. |
| Reservar el último par de botines 42 | El talle correcto queda reservado hasta una hora visible. Un segundo intento no reserva el mismo par. Al cancelar o vencer, se libera. |
| Consultar por una remera talle M con stock incierto | El estado queda pendiente hasta que el comercio responde. Si ofrece solo L, el cambio requiere mi aceptación. |
| Contratar servicios | Puedo reprogramar un turno y, en otro caso, revisar un presupuesto antes de aceptarlo. Ambos muestran el acuerdo vigente en Actividad. |
| Reclamar la tarta desde el pedido entregado | Puedo seguir el mismo caso hasta la reposición o el reintegro de $8.000. Recargar mantiene el historial y el importe. Puedo reabrirlo. |
| Anotar un cambio de diseño | Anoto «agrandar el talle seleccionado» en el producto, recargo y copio la nota con su pantalla y escenario. |
| Buscar sin GPS y elegir entrega fuera de zona | Puedo elegir el barrio a mano. La app me muestra retiro disponible, recalcula el total y conserva el carrito. |
| Abrir una sucursal cerrada en el corte del mediodía | Veo la próxima apertura y cuál sede puede resolver el pedido. Cambiar de sede me muestra su propio stock. |
| Intentar confirmar mientras cambia el precio o vuelve la conexión | Veo el cambio antes de aceptar. Dos toques, un reintento o una recarga dan un solo pedido y un solo pago aprobado. |
| Comprar por peso y agotar un artículo del pedido | El reemplazo y el nuevo importe quedan a mi elección. Mi comprobante conserva lo que acepté. |
| Seguir una entrega fallida | Puedo ver que el comercio ya preparó, que el repartidor intentó entregar y quién dará el próximo paso. El pedido sigue abierto. |
| Reprogramar una cancha ya ocupada en la franja nueva | Mantengo la reserva original y puedo elegir otro horario. Para una clase con cupo queda registrada una plaza por inscripción. |
| Recibir un presupuesto de arreglo con un extra posterior | Puedo rechazar el extra, consultar el acuerdo original y abrir ayuda con ambas versiones visibles. |
| Cambiar un talle después del retiro | El reclamo parte de la compra original y muestra si el talle de reemplazo quedó reservado en la sucursal. |
| Ver una feria que cambió de lugar y un espacio cultural público | En la feria de prueba veo nueva sede y efecto sobre mi retiro. En el lugar público veo ubicación, fuente y agenda con su vigencia. |
| Sugerir un local o corregir una ficha duplicada | Recibo constancia. Al pasar a administración de demo, puedo revisar la sugerencia. Una fusión de fichas conserva el historial. |
| Abrir un reclamo fuera de horario y cambiar de operador | Veo cuándo se retomará. El nuevo operador ve lo prometido y me permite continuar la conversación en el mismo caso. |
| Usar Chrome con teclado o el teléfono con texto grande | Puedo seleccionar talle, confirmar, volver y pedir ayuda sin que el teclado o la barra inferior tapen la acción. |

## Orden de trabajo y entrega

Trabajá en cortes que pueda recorrer.

1. **Una cena y un reclamo.** Marca Tuki, íconos propios, Inicio, menú, carrito, pago de prueba, Actividad y Ayuda. Dejá ya disponible el comando local de Chrome. Probá la tarta, la reposición y el reintegro.
2. **La ciudad y sus comercios.** Búsqueda, directorio, sucursales, stock, cambios, ferias, fichas informativas y correcciones. Incorporá turnos, cupos y presupuestos con un caso completo por modalidad.
3. **La operación y la revisión.** Conectá comercio, prestador, reparto y soporte en los escenarios. Completá el índice de pantallas, el cuaderno de notas y las pruebas de aceptación. Implementá controles con efecto visible y estados de carga, vacío, error recuperable y confirmación donde correspondan.

Corré TypeScript y las comprobaciones del proyecto. Probá las reglas de totales, stock, turnos y reintegros repetidos. Verificá el empaquetado para Android e iOS y, donde haya simulador o dispositivo disponible, probá navegación, teclado y márgenes nativos. Abrí la vista de revisión en **Google Chrome** si el entorno lo permite y recorré las pruebas de aceptación. En el cierre, distinguí qué probaste en navegador, qué empaquetaste y qué verificaste en un teléfono o simulador.

Dejame un comando simple para volver a abrir la revisión, basado en `npx expo start --web` si usaste Expo, y la **URL local real** que imprimió el servidor. Mantenelo disponible para que pueda navegarlo. Indicame cómo correrlo en Android e iPhone y qué haría falta conectar para que un comercio, prestador u operador atienda operaciones reales.

**Decisiones para el primer piloto con personas reales.** Al cerrar, dejame una lista breve de decisiones para tomar con los comercios de Rafaela. Necesito saber quién mantiene precios y stock, quién cubre cada franja de atención, quién puede autorizar reposiciones y reintegros, quién pone el dinero, qué sucede si un local cierra con reclamos abiertos y qué parte del costo de reparto y soporte cubre cada operación. Incluí cómo dar de alta un comercio que hoy vive del mostrador y el teléfono, y cómo corroborar la titularidad para habilitar ventas. Para decidir qué rubro o barrio abrir después, medí búsquedas sin respuesta, reservas respetadas, operaciones repetidas, tiempo hasta una solución cumplida y casos reabiertos. En el informe indicá cuáles de esas mediciones surgen de una simulación.

Referencias oficiales para la implementación con Expo. [Vista en navegador](https://docs.expo.dev/workflow/web/) · [Navegación compartida](https://docs.expo.dev/router/introduction/) · [SVG en Android, iOS y web](https://docs.expo.dev/versions/latest/sdk/svg/)
