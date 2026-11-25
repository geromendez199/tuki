# Matriz de requisitos (250)

> Reconstruida a partir de la directiva V11 y del estado del repositorio. **No es el catálogo original**: los nombres son una aproximación y deben reemplazarse con el catálogo oficial cuando esté disponible.

Estados: NOT_STARTED, IN_PROGRESS, IMPLEMENTED (código y backend en el repo, verificación parcial en web), VERIFIED (ninguno todavía), BLOCKED (depende de proveedor, credenciales o build nativa), REGRESSION.

Resumen: BLOCKED 12, IMPLEMENTED 56, IN_PROGRESS 32, NOT_STARTED 150. Total 250.

| ID | Módulo | Requisito | Estado | Clase |
|---|---|---|---|---|
| 001 | Cliente | Explorar sin cuenta (sesión anónima) | IMPLEMENTED | CORE |
| 002 | Cliente | Registro con email | NOT_STARTED | ADVANCED |
| 003 | Cliente | Inicio de sesión | IN_PROGRESS | CORE |
| 004 | Cliente | Recuperación de contraseña | NOT_STARTED | ADVANCED |
| 005 | Cliente | Cambio de rol desde perfil | NOT_STARTED | ADVANCED |
| 006 | Cliente | Perfil personal (datos y barrio) | IN_PROGRESS | CORE |
| 007 | Cliente | Feed de comercios por barrio | IMPLEMENTED | CORE |
| 008 | Cliente | Búsqueda de productos, platos y locales | IMPLEMENTED | CORE |
| 009 | Cliente | Filtro por categoría de rubro | IMPLEMENTED | CORE |
| 010 | Cliente | Ficha de comercio con horario y estado abierto | IMPLEMENTED | CORE |
| 011 | Cliente | Mapa del comercio | IMPLEMENTED | CORE |
| 012 | Cliente | Cómo llegar (enlace a mapas) | IMPLEMENTED | CORE |
| 013 | Cliente | Contacto por WhatsApp, teléfono y web | IMPLEMENTED | CORE |
| 014 | Cliente | Catálogo con fotos | IMPLEMENTED | CORE |
| 015 | Cliente | Ficha de producto con detalle | IMPLEMENTED | CORE |
| 016 | Cliente | Productos agotados visibles | IMPLEMENTED | CORE |
| 017 | Cliente | Filtro vegetariano | IN_PROGRESS | CORE |
| 018 | Cliente | Categorías de productos dentro del local | IMPLEMENTED | CORE |
| 019 | Cliente | Carrito con varios productos | IMPLEMENTED | CORE |
| 020 | Cliente | Un solo local por pedido | IMPLEMENTED | CORE |
| 021 | Cliente | Cambiar cantidades | IMPLEMENTED | CORE |
| 022 | Cliente | Entrega a domicilio o retiro en local | IMPLEMENTED | CORE |
| 023 | Cliente | Elegir barrio de envío | IMPLEMENTED | CORE |
| 024 | Cliente | Dirección y referencia de entrega | IMPLEMENTED | CORE |
| 025 | Cliente | Costo de envío por zona | IMPLEMENTED | CORE |
| 026 | Cliente | Propina | NOT_STARTED | ADVANCED |
| 027 | Cliente | Confirmación de pedido validada en servidor | IMPLEMENTED | CORE |
| 028 | Cliente | Estado del pedido en vivo | IN_PROGRESS | CORE |
| 029 | Cliente | Historial de pedidos | IMPLEMENTED | CORE |
| 030 | Cliente | Detalle de pedido | IMPLEMENTED | CORE |
| 031 | Cliente | Repetir pedido | NOT_STARTED | ADVANCED |
| 032 | Cliente | Calificar pedido | NOT_STARTED | ADVANCED |
| 033 | Cliente | Reseñas de comercio | NOT_STARTED | ADVANCED |
| 034 | Cliente | Favoritos | NOT_STARTED | ADVANCED |
| 035 | Cliente | Notificaciones de estado del pedido | BLOCKED | EXTERNAL_DEPENDENCY |
| 036 | Cliente | Reclamo por pedido | IMPLEMENTED | CORE |
| 037 | Cliente | Seguimiento de reclamo | IMPLEMENTED | CORE |
| 038 | Cliente | Adjuntar fotos a un reclamo | NOT_STARTED | ADVANCED |
| 039 | Cliente | Seguimiento de reintegro | IN_PROGRESS | CORE |
| 040 | Cliente | Reserva de turnos | IMPLEMENTED | CORE |
| 041 | Cliente | Cancelar turno | IMPLEMENTED | CORE |
| 042 | Cliente | Reprogramar turno | NOT_STARTED | ADVANCED |
| 043 | Cliente | Recordatorio de turno | BLOCKED | EXTERNAL_DEPENDENCY |
| 044 | Cliente | Turnos por profesional | NOT_STARTED | ADVANCED |
| 045 | Cliente | Pedido de presupuesto de servicio | NOT_STARTED | ADVANCED |
| 046 | Cliente | Chat con el comercio | NOT_STARTED | ADVANCED |
| 047 | Cliente | Chat con el repartidor | NOT_STARTED | ADVANCED |
| 048 | Cliente | Cena armada por presupuesto | IMPLEMENTED | CORE |
| 049 | Cliente | Ofertas y promociones | NOT_STARTED | ADVANCED |
| 050 | Cliente | Cupones | NOT_STARTED | ADVANCED |
| 051 | Cliente | Pago en efectivo al recibir | IN_PROGRESS | CORE |
| 052 | Cliente | Pago con Mercado Pago | BLOCKED | EXTERNAL_DEPENDENCY |
| 053 | Cliente | Pago con tarjeta | BLOCKED | EXTERNAL_DEPENDENCY |
| 054 | Cliente | Total desglosado antes de confirmar | IMPLEMENTED | CORE |
| 055 | Cliente | Tamaño de texto del sistema (escalado) | IN_PROGRESS | CORE |
| 056 | Cliente | Modo oscuro | IMPLEMENTED | CORE |
| 057 | Cliente | Ver último estado sin conexión | NOT_STARTED | ADVANCED |
| 058 | Cliente | Recuperación de sesión | IN_PROGRESS | CORE |
| 059 | Cliente | Cerrar sesión y limpiar caché | NOT_STARTED | ADVANCED |
| 060 | Cliente | Borrar mis datos | IMPLEMENTED | CORE |
| 061 | Cliente | Exportar mis datos | NOT_STARTED | ADVANCED |
| 062 | Cliente | Direcciones guardadas | NOT_STARTED | ADVANCED |
| 063 | Cliente | Varias direcciones | NOT_STARTED | ADVANCED |
| 064 | Cliente | Comercios cercanos por ubicación | NOT_STARTED | ADVANCED |
| 065 | Cliente | Permiso de ubicación explicado | NOT_STARTED | ADVANCED |
| 066 | Cliente | Ordenar por distancia | NOT_STARTED | ADVANCED |
| 067 | Cliente | Horario y próxima apertura | IMPLEMENTED | CORE |
| 068 | Cliente | Aviso de comercio cerrado | IMPLEMENTED | CORE |
| 069 | Cliente | Lista de espera por zona | NOT_STARTED | ADVANCED |
| 070 | Cliente | Preguntas frecuentes | IN_PROGRESS | CORE |
| 071 | Cliente | Soporte dentro de la app | IN_PROGRESS | CORE |
| 072 | Cliente | Tutorial de primera vez | NOT_STARTED | ADVANCED |
| 073 | Cliente | Bienvenida y selección de modo | NOT_STARTED | ADVANCED |
| 074 | Cliente | Recordar último modo usado | NOT_STARTED | ADVANCED |
| 075 | Cliente | Selector de modo (cliente, repartidor, comercio) | NOT_STARTED | ADVANCED |
| 076 | Cliente | Carga progresiva de imágenes | IN_PROGRESS | CORE |
| 077 | Cliente | Compartir comercio (enlace) | NOT_STARTED | ADVANCED |
| 078 | Cliente | Instalar como app web (PWA) | NOT_STARTED | ADVANCED |
| 079 | Cliente | Área segura y safe areas | IN_PROGRESS | CORE |
| 080 | Cliente | Actualización de la app (service worker) | NOT_STARTED | ADVANCED |
| 081 | Repartidor | Solicitud para ser repartidor | NOT_STARTED | ADVANCED |
| 082 | Repartidor | Carga de documentación del repartidor | NOT_STARTED | ADVANCED |
| 083 | Repartidor | Revisión manual de documentos | NOT_STARTED | ADVANCED |
| 084 | Repartidor | Estado de habilitación visible | NOT_STARTED | ADVANCED |
| 085 | Repartidor | Vehículo registrado | NOT_STARTED | ADVANCED |
| 086 | Repartidor | Disponibilidad online y offline | NOT_STARTED | ADVANCED |
| 087 | Repartidor | Zonas de cobertura | NOT_STARTED | ADVANCED |
| 088 | Repartidor | Recibir oferta de entrega | NOT_STARTED | ADVANCED |
| 089 | Repartidor | Aceptar oferta con operación atómica | NOT_STARTED | ADVANCED |
| 090 | Repartidor | Rechazar oferta | NOT_STARTED | ADVANCED |
| 091 | Repartidor | Expiración de oferta | NOT_STARTED | ADVANCED |
| 092 | Repartidor | Asignación manual por operador | NOT_STARTED | ADVANCED |
| 093 | Repartidor | Marcar retiro en el comercio | NOT_STARTED | ADVANCED |
| 094 | Repartidor | Enlace a ruta hacia el comercio | NOT_STARTED | ADVANCED |
| 095 | Repartidor | Enlace a ruta hacia el cliente | NOT_STARTED | ADVANCED |
| 096 | Repartidor | Confirmar llegada | NOT_STARTED | ADVANCED |
| 097 | Repartidor | Confirmar entrega | NOT_STARTED | ADVANCED |
| 098 | Repartidor | Entrega fallida registrada | NOT_STARTED | ADVANCED |
| 099 | Repartidor | Foto de comprobante de entrega | NOT_STARTED | ADVANCED |
| 100 | Repartidor | Contacto con el cliente | NOT_STARTED | ADVANCED |
| 101 | Repartidor | Llamar o WhatsApp al cliente | NOT_STARTED | ADVANCED |
| 102 | Repartidor | Historial de entregas | NOT_STARTED | ADVANCED |
| 103 | Repartidor | Ganancias del día | NOT_STARTED | ADVANCED |
| 104 | Repartidor | Liquidación semanal | NOT_STARTED | ADVANCED |
| 105 | Repartidor | Pagos a repartidores | BLOCKED | EXTERNAL_DEPENDENCY |
| 106 | Repartidor | Propinas del repartidor | NOT_STARTED | ADVANCED |
| 107 | Repartidor | Seguro de accidentes | BLOCKED | EXTERNAL_DEPENDENCY |
| 108 | Repartidor | Alerta de documentación vencida | NOT_STARTED | ADVANCED |
| 109 | Repartidor | Suspensión por incumplimiento | NOT_STARTED | ADVANCED |
| 110 | Repartidor | Calificación del repartidor | NOT_STARTED | ADVANCED |
| 111 | Repartidor | Calificación del cliente al repartidor | NOT_STARTED | ADVANCED |
| 112 | Repartidor | Reporte de incidente en entrega | NOT_STARTED | ADVANCED |
| 113 | Repartidor | Soporte de emergencia | NOT_STARTED | ADVANCED |
| 114 | Repartidor | GPS en primer plano | NOT_STARTED | ADVANCED |
| 115 | Repartidor | GPS adaptativo por contexto | NOT_STARTED | ADVANCED |
| 116 | Repartidor | Umbral de distancia para enviar ubicación | NOT_STARTED | ADVANCED |
| 117 | Repartidor | Persistencia de la última ubicación | NOT_STARTED | ADVANCED |
| 118 | Repartidor | Retención de coordenadas | NOT_STARTED | ADVANCED |
| 119 | Repartidor | GPS en segundo plano (app nativa) | BLOCKED | EXTERNAL_DEPENDENCY |
| 120 | Repartidor | Interpolación visual del marcador | NOT_STARTED | ADVANCED |
| 121 | Repartidor | Actualizar ruta solo ante cambios relevantes | NOT_STARTED | ADVANCED |
| 122 | Repartidor | Mapa de zona para repartidor | NOT_STARTED | ADVANCED |
| 123 | Repartidor | Modo nocturno para conducir | NOT_STARTED | ADVANCED |
| 124 | Repartidor | Notificación de nueva oferta (push) | BLOCKED | EXTERNAL_DEPENDENCY |
| 125 | Repartidor | Vibración y sonido de oferta | NOT_STARTED | ADVANCED |
| 126 | Repartidor | Pausar disponibilidad | NOT_STARTED | ADVANCED |
| 127 | Repartidor | Objetivo de ganancias | NOT_STARTED | ADVANCED |
| 128 | Repartidor | Mapa de calor de demanda | NOT_STARTED | ADVANCED |
| 129 | Repartidor | Turnos de trabajo | NOT_STARTED | ADVANCED |
| 130 | Repartidor | Bonos por zona | NOT_STARTED | ADVANCED |
| 131 | Repartidor | Apelación de suspensión | NOT_STARTED | ADVANCED |
| 132 | Repartidor | Ayuda para repartidores | NOT_STARTED | ADVANCED |
| 133 | Repartidor | Entrega de varios pedidos en lote | NOT_STARTED | ADVANCED |
| 134 | Repartidor | Orden de paradas | NOT_STARTED | ADVANCED |
| 135 | Repartidor | Estimación de tiempo determinista | NOT_STARTED | ADVANCED |
| 136 | Repartidor | Cambio a modo repartidor sin cerrar sesión | NOT_STARTED | ADVANCED |
| 137 | Repartidor | Permiso de cámara para comprobante | NOT_STARTED | ADVANCED |
| 138 | Repartidor | Almacenamiento seguro de sesión nativa | NOT_STARTED | ADVANCED |
| 139 | Repartidor | Deep link a pedido | NOT_STARTED | ADVANCED |
| 140 | Repartidor | Aviso de pedido cancelado por el comercio | NOT_STARTED | ADVANCED |
| 141 | Repartidor | Cancelación por el repartidor | NOT_STARTED | ADVANCED |
| 142 | Repartidor | Reasignación automática | NOT_STARTED | ADVANCED |
| 143 | Repartidor | Seguimiento del tiempo de entrega | NOT_STARTED | ADVANCED |
| 144 | Repartidor | Cierre de jornada | NOT_STARTED | ADVANCED |
| 145 | Repartidor | Tiempo de espera en el punto de retiro | NOT_STARTED | ADVANCED |
| 146 | Comercio | Alta de comercio con solicitud | IMPLEMENTED | CORE |
| 147 | Comercio | Documentación de titularidad | IN_PROGRESS | CORE |
| 148 | Comercio | Verificación manual del alta | IMPLEMENTED | CORE |
| 149 | Comercio | Estado de alta visible | IMPLEMENTED | CORE |
| 150 | Comercio | Ingreso con código de equipo | IMPLEMENTED | CORE |
| 151 | Comercio | Miembros del local | IN_PROGRESS | CORE |
| 152 | Comercio | Invitar miembros con código | IMPLEMENTED | CORE |
| 153 | Comercio | Roles dentro del local | IN_PROGRESS | CORE |
| 154 | Comercio | Editar datos del local | NOT_STARTED | ADVANCED |
| 155 | Comercio | Editar horarios | NOT_STARTED | ADVANCED |
| 156 | Comercio | Logo del local | IN_PROGRESS | CORE |
| 157 | Comercio | Fotos de portada | IN_PROGRESS | CORE |
| 158 | Comercio | Editar precio de productos | IMPLEMENTED | CORE |
| 159 | Comercio | Disponibilidad de productos | IMPLEMENTED | CORE |
| 160 | Comercio | Porciones disponibles | IN_PROGRESS | CORE |
| 161 | Comercio | Agregar producto | NOT_STARTED | ADVANCED |
| 162 | Comercio | Editar producto | NOT_STARTED | ADVANCED |
| 163 | Comercio | Eliminar producto | NOT_STARTED | ADVANCED |
| 164 | Comercio | Carga masiva de catálogo | NOT_STARTED | ADVANCED |
| 165 | Comercio | Fotos de producto | IN_PROGRESS | CORE |
| 166 | Comercio | Categorías de producto | IN_PROGRESS | CORE |
| 167 | Comercio | Recibir pedidos en vivo | IN_PROGRESS | CORE |
| 168 | Comercio | Aceptar pedido | IMPLEMENTED | CORE |
| 169 | Comercio | Rechazar pedido con motivo | IN_PROGRESS | CORE |
| 170 | Comercio | Marcar en preparación | IMPLEMENTED | CORE |
| 171 | Comercio | Marcar listo para retiro o despacho | IMPLEMENTED | CORE |
| 172 | Comercio | Marcar entregado | IMPLEMENTED | CORE |
| 173 | Comercio | Tiempo de preparación configurable | NOT_STARTED | ADVANCED |
| 174 | Comercio | Pausar recepción de pedidos | NOT_STARTED | ADVANCED |
| 175 | Comercio | Cerrar el local temporalmente | NOT_STARTED | ADVANCED |
| 176 | Comercio | Ventas del día | NOT_STARTED | ADVANCED |
| 177 | Comercio | Historial de pedidos del comercio | NOT_STARTED | ADVANCED |
| 178 | Comercio | Ingresos del período | NOT_STARTED | ADVANCED |
| 179 | Comercio | Comisiones visibles | NOT_STARTED | ADVANCED |
| 180 | Comercio | Liquidación al comercio | BLOCKED | EXTERNAL_DEPENDENCY |
| 181 | Comercio | Facturación | BLOCKED | EXTERNAL_DEPENDENCY |
| 182 | Comercio | Reclamos recibidos | IN_PROGRESS | CORE |
| 183 | Comercio | Responder un reclamo | IN_PROGRESS | CORE |
| 184 | Comercio | Aplicar solución a un reclamo | IMPLEMENTED | CORE |
| 185 | Comercio | Confirmar reposición | IMPLEMENTED | CORE |
| 186 | Comercio | Agenda de turnos del comercio | NOT_STARTED | ADVANCED |
| 187 | Comercio | Alta y edición de servicios | IN_PROGRESS | CORE |
| 188 | Comercio | Profesionales por servicio | NOT_STARTED | ADVANCED |
| 189 | Comercio | Bloquear horarios | NOT_STARTED | ADVANCED |
| 190 | Comercio | Ver turnos del día | NOT_STARTED | ADVANCED |
| 191 | Comercio | Marcar turno atendido | NOT_STARTED | ADVANCED |
| 192 | Comercio | Mensajes con clientes | NOT_STARTED | ADVANCED |
| 193 | Comercio | Respuestas rápidas | NOT_STARTED | ADVANCED |
| 194 | Comercio | Promociones del comercio | NOT_STARTED | ADVANCED |
| 195 | Comercio | Cupones del comercio | NOT_STARTED | ADVANCED |
| 196 | Comercio | Estadísticas de ventas | NOT_STARTED | ADVANCED |
| 197 | Comercio | Productos más vendidos | NOT_STARTED | ADVANCED |
| 198 | Comercio | Exportar reporte | NOT_STARTED | ADVANCED |
| 199 | Comercio | Aviso de nuevo pedido (push) | BLOCKED | EXTERNAL_DEPENDENCY |
| 200 | Comercio | Modo cocina en pantalla | NOT_STARTED | ADVANCED |
| 201 | Comercio | Impresión de comanda | NOT_STARTED | ADVANCED |
| 202 | Comercio | Varias sucursales | NOT_STARTED | ADVANCED |
| 203 | Comercio | Cambio a modo comercio | NOT_STARTED | ADVANCED |
| 204 | Comercio | Sesión segura en el dispositivo | NOT_STARTED | ADVANCED |
| 205 | Comercio | Auditoría de cambios de precio | IN_PROGRESS | CORE |
| 206 | Comercio | Historial de precios | NOT_STARTED | ADVANCED |
| 207 | Comercio | Suspensión del comercio | NOT_STARTED | ADVANCED |
| 208 | Comercio | Ayuda para comercios | NOT_STARTED | ADVANCED |
| 209 | Comercio | Política de cancelación del comercio | NOT_STARTED | ADVANCED |
| 210 | Comercio | Aviso de stock bajo | NOT_STARTED | ADVANCED |
| 211 | Administración | Acceso admin solo para cuentas autorizadas | IMPLEMENTED | CORE |
| 212 | Administración | Código de Atención | IMPLEMENTED | CORE |
| 213 | Administración | Doble factor TOTP para admin | NOT_STARTED | ADVANCED |
| 214 | Administración | Panel de altas | IMPLEMENTED | CORE |
| 215 | Administración | Verificar titularidad | IMPLEMENTED | CORE |
| 216 | Administración | Rechazar alta con motivo | IMPLEMENTED | CORE |
| 217 | Administración | Editar precios de todos los locales | IMPLEMENTED | CORE |
| 218 | Administración | Disponibilidad global de productos | IMPLEMENTED | CORE |
| 219 | Administración | Editar datos de locales | NOT_STARTED | ADVANCED |
| 220 | Administración | Gestionar fotos de locales | NOT_STARTED | ADVANCED |
| 221 | Administración | Crear locales | NOT_STARTED | ADVANCED |
| 222 | Administración | Administrar turnos | NOT_STARTED | ADVANCED |
| 223 | Administración | Gestión de usuarios | NOT_STARTED | ADVANCED |
| 224 | Administración | Suspender usuario | NOT_STARTED | ADVANCED |
| 225 | Administración | Roles y permisos | IN_PROGRESS | CORE |
| 226 | Administración | Revisión de documentos de repartidores | NOT_STARTED | ADVANCED |
| 227 | Administración | Ver pedidos activos | NOT_STARTED | ADVANCED |
| 228 | Administración | Asignación manual de repartidor | NOT_STARTED | ADVANCED |
| 229 | Administración | Resolver excepciones de pedido | IN_PROGRESS | CORE |
| 230 | Administración | Cola de reclamos | IMPLEMENTED | CORE |
| 231 | Administración | Tomar un caso | IMPLEMENTED | CORE |
| 232 | Administración | Registrar reintegros | IMPLEMENTED | CORE |
| 233 | Administración | Reportes operativos | NOT_STARTED | ADVANCED |
| 234 | Administración | Métricas de consumo | IN_PROGRESS | CORE |
| 235 | Administración | Niveles operativos (Economy Engine) | IMPLEMENTED | CORE |
| 236 | Administración | Feature flags desde admin | IN_PROGRESS | CORE |
| 237 | Administración | Zonas habilitadas | NOT_STARTED | ADVANCED |
| 238 | Administración | Lista de espera | NOT_STARTED | ADVANCED |
| 239 | Administración | Límites de capacidad | NOT_STARTED | ADVANCED |
| 240 | Administración | Auditoría de acciones admin | IN_PROGRESS | CORE |
| 241 | Administración | Backups exportables | NOT_STARTED | ADVANCED |
| 242 | Administración | Prueba de restauración | NOT_STARTED | ADVANCED |
| 243 | Administración | Comunicaciones masivas | BLOCKED | EXTERNAL_DEPENDENCY |
| 244 | Administración | Moderación de reseñas | NOT_STARTED | ADVANCED |
| 245 | Administración | Moderación de catálogo | NOT_STARTED | ADVANCED |
| 246 | Administración | Configuración general | NOT_STARTED | ADVANCED |
| 247 | Administración | Promociones globales | NOT_STARTED | ADVANCED |
| 248 | Administración | Gestión de soporte | IN_PROGRESS | CORE |
| 249 | Administración | Mapa de operación | NOT_STARTED | ADVANCED |
| 250 | Administración | Kill switch de operación | NOT_STARTED | ADVANCED |
