# FEATURE-MAP

Leyenda: `(auth)` requiere login · `(mutación)` crea/actualiza/borra/sube/envía datos.

## 1. Público — Home y navegación

| FEATURE | ROUTE |
|---|---|
| VER HOME | "/" |
| VER CATEGORÍAS HOME | "/" > Sección categorías |
| VER PROFESIONALES DESTACADOS | "/" > Sección profesionales |
| VER CIUDADES | "/" > Sección ciudades |
| VER CÓMO FUNCIONA | "/" > Sección "Cómo funciona" |
| CTA BANNER PROFESIONAL | "/" > Sección "¿Sos profesional?" > agenda de ejemplo con selector Electricista/Masajista > CTA |
| BUSCAR DESDE NAVBAR | Navbar > Selector de rubro "¿Qué servicio buscás?" (escritorio y móvil) > elegir rubro > "/buscar?categoria=<slug>" |
| BUSCAR CON IA | Navbar > Botón "Buscar con IA" > Diálogo AISearch > navega con "categoria" si la IA devuelve categoriaSlug (categoría o subcategoría); si no, con "servicio". Hero: completa rubro y zona con categoria; si no, navega con "servicio" |
| MENÚ CATEGORÍAS NAVBAR | Navbar > "Buscar Servicios" |
| CHATBOT FLOTANTE (mutación) | Global > Botón chatbot flotante > Enviar mensaje |
| CHATBOT OCULTO EN AUTH | Botón chatbot flotante no se muestra en login/registro/pendiente/onboarding (cliente, profesional, owner) ni admin |
| FOOTER LINKS | Global > Footer > Grupos Explorar / Profesionales / Cuenta (visibles, sin acordeón) |
| FOOTER CTA PROFESIONAL | Global > Footer > Botón "Publicá tu servicio" > "/register/profesional" |
| FOOTER CTA CLIENTE | Global > Footer > Botón "Buscá un profesional" > "/buscar" |

## 2. Público — Búsqueda y exploración

| FEATURE | ROUTE |
|---|---|
| SELECTOR DE RUBRO | Navbar, Home > Hero y "/buscar" > Filtro > Combobox "Rubro de servicios" (RubroSelect): "Servicios de {rubro}" o "¿Qué servicio buscás?"; campo que solo filtra la lista (sin acentos); "Todos los servicios" limpia; no admite texto libre |
| BUSCAR PROFESIONALES | "/buscar" |
| FILTRAR BÚSQUEDA | "/buscar" > Filtros (rubro (RubroSelect), ubicación, precio mín./máx., orden). Mobile: precio y orden en sheet "Filtros" con badge + "Limpiar filtros" |
| BUSCAR POR RUBRO | "/buscar?categoria=<slug>" > título "Servicios de {nombre}" (+ " en {barrio}") para categoría o subcategoría; profesionales del rubro sin servicio activo salen en sección "Profesionales" |
| BUSCAR POR TEXTO (SOLO URL / RESPALDO IA) | "/buscar?servicio=x" (enlaces viejos y respaldo de IA; sin input de texto en la UI) > match acento/caso-insensible con raíz ("baile"/"bailar") en título, descripción, profesión, categoría, subcategoría y bio; profesionales sin servicio activo salen en sección "Profesionales" |
| BÚSQUEDA POR QUERY | "/search/[query]" > redirige a "/buscar?servicio=[query]" (conserva categoria, barrio, precioMin, precioMax, sort; ?kw=a,b pasa a servicio="a b") |
| ESTADO VACÍO DE BÚSQUEDA | "/buscar" > copy según filtro: con barrio "Probá con otra zona"; con categoría/precio "con esos filtros"; solo término "Probá con otro término" |
| REDIRECCIÓN /search | "/search" > redirige a "/buscar" (?q=x pasa a ?servicio=x; otros params se conservan) |
| EXPLORAR | "/explore" |
| EXPLORAR PROFESIONALES | "/explore/profesionales" |
| PROFESIONALES CERCANOS | "/explore" > Sección cercanos (geolocalización) |

## 3. Público — Perfiles y servicios

| FEATURE | ROUTE |
|---|---|
| VER PERFIL PROFESIONAL | "/perfil/profesional/[username]" |
| NAVEGAR SECCIONES DEL PERFIL | "/perfil/profesional/[username]" > Navegación fija "Servicios (n)" / "Profesional" > salta a la sección y marca la activa |
| VER SERVICIOS EN EL PERFIL | "/perfil/profesional/[username]" > Sección "Servicios" (#servicios) > Tarjetas de servicios activos y "Packs de sesiones"; con precio: "Agendar"; sin precio: "Consultar precio" y sin "Agendar"; sin servicios: aviso con "Enviar mensaje" |
| RESERVAR DESDE LA BARRA DEL PERFIL (auth) | "/perfil/profesional/[username]" (desde 1024 px, con servicios activos) > Navegación "Secciones del perfil" > "Agendar" > "/perfil/profesional/[username]/agendar" |
| VER SECCIÓN PROFESIONAL DEL PERFIL | "/perfil/profesional/[username]" > Sección "Profesional" (#profesional, título "Sobre {nombre}") > Sobre mí, publicaciones, video, formación y reseñas |
| VER CERTIFICACIONES PROFESIONAL | "/perfil/profesional/[username]/certifications" |
| VER EDUCACIÓN PROFESIONAL | "/perfil/profesional/[username]/education" |
| VER PORTFOLIO PROFESIONAL | "/perfil/profesional/[username]" > Publicaciones en formato post (avatar, @usuario, "Trabajo realizado", imagen cuadrada) > "ver más" abre el detalle |
| VER GALERÍA PORTFOLIO EN GRID 3x2 CON SCROLL HORIZONTAL (>6) | "/perfil/profesional/[username]" > Publicaciones (posts con "Trabajo realizado") |
| VER RESEÑAS | "/perfil/profesional/[username]" > Lista reseñas |
| VER VIDEO INTRO | "/perfil/profesional/[username]" > Video intro |
| VER PERFIL CLIENTE (auth) | "/perfil/cliente/[username]" |
| VER SERVICIO POR HANDLE | "/[handle]/servicios/[serviceId]" |
| CTA RESERVAR SERVICIO | "/[handle]/servicios/[serviceId]" > Botón sticky reservar |
| CONTACTAR PROFESIONAL (auth) (mutación) | "/perfil/profesional/[username]" > ChatWidget > Enviar mensaje (ContactCard: sin servicios "Enviar mensaje" lleva al chat; con servicios dice "Agendá tu cita") |
| AGREGAR FAVORITO (auth) (mutación) | "/perfil/profesional/[username]" > Botón favorito |
| QUITAR FAVORITO (auth) (mutación) | Botón favorito / Menú quitar favorito |

## 4. Autenticación y registro

| FEATURE | ROUTE |
|---|---|
| LOGIN CLIENTE | "/login" > Botón "Ingresar" |
| LOGIN CON GOOGLE | "/login" > Botón Google |
| LOGIN PROFESIONAL | "/profesional/login" > Botón "Ingresar" |
| LINK REGISTRO PROFESIONAL | "/profesional/login" > "Registrate como profesional" |
| LOGIN OWNER | "/owner/login" > Botón "Ingresar al panel" |
| ELEGIR TIPO REGISTRO | "/register" |
| REGISTRAR CLIENTE (mutación) | "/register" > Botón "Crear cuenta" |
| REGISTRAR CLIENTE (VISTA DEDICADA) (mutación) | "/register/cliente" |
| REGISTRAR PROFESIONAL (mutación) | "/register/profesional" > Formulario profesional (DNI, ubicación, especialidad) |
| REGISTRAR PROFESIONAL (ALT) (mutación) | "/profesional/register" |
| VALIDAR USERNAME DISPONIBLE | "/register" > Input username |
| NORMALIZAR Y VALIDAR USERNAME EN REGISTRO PROFESIONAL (mutación) | "/profesional/register" > Input "Nombre de usuario" (texto libre) > Debajo: username normalizado (minúsculas, sin tildes, espacios -> "_") con estado verificando / disponible (check verde) / no disponible o muy corto (X roja) |
| COMPLETAR REGISTRO GOOGLE (auth) (mutación) | "/register/completar" |
| CUENTA PENDIENTE APROBACIÓN (auth) | "/pendiente" |
| ONBOARDING PROFESIONAL (auth) (mutación) | "/profesional/onboarding" > Wizard |
| POPUP PRIMER SERVICIO (auth) (mutación) | Tras registrarse como profesional o completar el onboarding > "/profesional/perfil?bienvenida=1" > Popup (solo sin servicios): nombre, categoría, precio y duración > "Publicar servicio" |
| CERRAR SESIÓN (auth) | Navbar > Menú usuario > Cerrar sesión |

## 5. Área cliente

| FEATURE | ROUTE |
|---|---|
| VER MIS TURNOS (auth) | "/cliente/turnos" |
| CANCELAR TURNO (auth) (mutación) | "/cliente/turnos" > Botón cancelar turno |
| DEJAR RESEÑA (auth) (mutación) | "/cliente/turnos" > Botón "Dejar reseña" |
| VER MI PERFIL CLIENTE (auth) | "/cliente/perfil" |
| EDITAR PERFIL CLIENTE (auth) (mutación) | "/cliente/perfil" > Modal editar perfil / Fila editable |
| SUBIR AVATAR CLIENTE (auth) (mutación) | "/cliente/perfil" > Modal editar perfil > Avatar |
| LISTA CONVERSACIONES CLIENTE (auth) | "/cliente/mensajes" |
| CHAT CLIENTE (auth) (mutación) | "/cliente/mensajes/[id]" > Enviar mensaje |
| MENSAJE INTERNO DNI OCULTO AL CLIENTE (auth) | "/cliente/mensajes/[id]" y ChatWidget > No muestra "El cliente compartió el frente de su DNI" |
| VER FAVORITOS (auth) | "/favoritos" |
| QUITAR DE FAVORITOS (auth) (mutación) | "/favoritos" > Menú quitar favorito |

## 6. Reserva de turnos (agendar)

| FEATURE | ROUTE |
|---|---|
| ABRIR WIZARD RESERVA (auth) | "/perfil/profesional/[username]/agendar" |
| VER DISPONIBILIDAD MENSUAL | "/perfil/profesional/[username]/agendar" > Calendario mes |
| ELEGIR HORARIO | "/perfil/profesional/[username]/agendar" > Slots del día |
| DNI CLIENTE RESERVA (auth) (mutación) | "/perfil/profesional/[username]/agendar" > Paso DNI (solo número, sin foto; PATCH /api/cliente/perfil) |
| CONFIRMAR CITA (auth) (mutación) | "/perfil/profesional/[username]/agendar" > Botón "Confirmar cita" |
| PROFESIONAL BLOQUEADO MODAL | "/perfil/profesional/[username]/agendar" > Modal profesional no disponible |

## 7. Configuración de cuenta

| FEATURE | ROUTE |
|---|---|
| VER CONFIGURACIÓN (auth) | "/configuracion" |
| EDITAR CONFIGURACIÓN (auth) (mutación) | "/configuracion" > Formulario > Guardar |
| CAMBIAR CONTRASEÑA (auth) (mutación) | "/configuracion" > Sección contraseña |
| SUBIR DNI (auth) (mutación) | "/configuracion" > Sección DNI |

## 8. Área profesional — Perfil

| FEATURE | ROUTE |
|---|---|
| VER DASHBOARD PERFIL PROFESIONAL (auth) | "/profesional/dashboard/perfil/[username]" |
| VER MI PERFIL PROFESIONAL (auth) | "/profesional/perfil" |
| MIS SERVICIOS EN EL PANEL (auth) (mutación) | "/profesional/perfil" > Sección "Mis servicios" > Nuevo servicio, Editar, Pausar/Activar o Eliminar; sin servicios: "Crear mi primer servicio" (abre el popup). La lista muestra 5 servicios por página, con "Anterior", números de página y "Siguiente", visibles solo con más de 5 servicios |
| EDITAR HEADER PERFIL (auth) (mutación) | "/profesional/perfil" > Header compacto > Editar |
| SUBIR AVATAR PROFESIONAL (auth) (mutación) | "/profesional/perfil" > Avatar > Recortar y guardar |
| EDITAR SOBRE MÍ (auth) (mutación) | "/profesional/perfil" > Sección "Sobre mí" |
| SUBIR VIDEO INTRO (auth) (mutación) | "/profesional/perfil" > Video intro > Subir |
| BORRAR VIDEO INTRO (auth) (mutación) | "/profesional/perfil" > Video intro > Eliminar |
| CREAR CERTIFICACIÓN (auth) (mutación) | "/profesional/perfil" > Formación > Agregar certificación |
| EDITAR/BORRAR CERTIFICACIÓN (auth) (mutación) | "/profesional/perfil" > Formación > Certificación |
| CREAR EDUCACIÓN (auth) (mutación) | "/profesional/perfil" > Formación > Agregar educación |
| EDITAR/BORRAR EDUCACIÓN (auth) (mutación) | "/profesional/perfil" > Formación > Educación |
| CREAR ITEM PORTFOLIO (auth) (mutación) | "/profesional/perfil" > Publicaciones > Agregar (se ve como post: avatar, @usuario, "Trabajo realizado", imagen cuadrada) |
| EDITAR/BORRAR ITEM PORTFOLIO (auth) (mutación) | "/profesional/perfil" > Publicaciones > Post > "ver más" / editar / borrar |
| MEJORAR PLAN (auth) (mutación) | Área profesional > Diálogo upgrade plan > Suscribir |

## 9. Área profesional — Servicios y paquetes

| FEATURE | ROUTE |
|---|---|
| LISTAR MIS SERVICIOS (auth) | "/profesional/servicios" > Pestañas Activo / Borrador / Pausado |
| CREAR SERVICIO WIZARD (auth) (mutación) | "/profesional/servicios/nuevo" > Wizard (nombre, precio y duración, horarios, descripción, galería, revisar) > "Publicar servicio" |
| SUBIR MEDIA SERVICIO (auth) (mutación) | "/profesional/servicios/nuevo" > Paso galería |
| EDITAR SERVICIO (auth) (mutación) | "/profesional/servicios/[id]/editar" > "Guardar" en cualquier paso (un servicio activo o pausado conserva su estado; un borrador se publica con "Publicar servicio") |
| BORRAR SERVICIO (auth) (mutación) | "/profesional/servicios" o "/profesional/perfil" > "Mis servicios" > Botón Eliminar > Diálogo > "Eliminar servicio" |
| PAUSAR/ACTIVAR SERVICIO (auth) (mutación) | "/profesional/servicios" o "/profesional/perfil" > "Mis servicios" > Botón "Pausar" / "Activar" |
| LISTAR PAQUETES (auth) | "/profesional/paquetes" |
| CREAR PAQUETE (auth) (mutación) | "/profesional/paquetes/nuevo" > Guardar |
| EDITAR PAQUETE (auth) (mutación) | "/profesional/paquetes/[id]/editar" > Guardar |
| BORRAR/TOGGLE PAQUETE (auth) (mutación) | "/profesional/paquetes" > Card paquete |

## 10. Área profesional — Agenda

| FEATURE | ROUTE |
|---|---|
| VER AGENDA (auth) | "/profesional/agenda" > Calendario |
| VER CITAS DEL PANEL (auth) | "/profesional/agenda" > Panel citas |
| ACEPTAR/RECHAZAR/ACTUALIZAR TURNO (auth) (mutación) | "/profesional/agenda" > Panel citas / Modal día |
| CREAR BLOQUEO HORARIO (auth) (mutación) | "/profesional/agenda" > Modal día > Bloquear |
| BORRAR BLOQUEO (auth) (mutación) | "/profesional/agenda" > Modal día > Quitar bloqueo |
| EDITAR DISPONIBILIDAD SEMANAL (auth) (mutación) | "/profesional/agenda" > Diálogo disponibilidad semanal |
| CONECTAR GOOGLE CALENDAR (auth) (mutación) | "/profesional/agenda" > Botón Google Calendar |
| SINCRONIZAR GOOGLE CALENDAR (auth) (mutación) | "/profesional/agenda" > Botón sincronizar |
| DESCONECTAR GOOGLE CALENDAR (auth) (mutación) | "/profesional/agenda" > Botón "Desconectar Google Calendar" |

## 11. Área profesional — Mensajes y notificaciones

| FEATURE | ROUTE |
|---|---|
| LISTA CONVERSACIONES PROFESIONAL (auth) | "/profesional/mensajes" |
| CHAT PROFESIONAL (auth) (mutación) | "/profesional/mensajes/[id]" > Enviar mensaje |
| VER FOTO DNI EN CHAT (auth) | "/profesional/mensajes/[id]" > Link "Ver foto" del mensaje de DNI |
| DROPDOWN BANDEJA MENSAJES (auth) | Navbar > "Mensajes" |
| MESSENGER DOCK (auth) (mutación) | Global > Dock de chat |
| NOTIFICACIONES (auth) | Navbar > Campana notificaciones |
| MARCAR NOTIFICACIONES LEÍDAS (auth) (mutación) | Navbar > Campana > Marcar leídas |

## 12. Panel owner (admin)

| FEATURE | ROUTE |
|---|---|
| HOME OWNER (auth) | "/owner" |
| DASHBOARD OWNER (auth) | "/owner/dashboard" |
| DASHBOARD AGENDA (auth) | "/owner/dashboard/agenda" |
| DASHBOARD CATÁLOGO (auth) | "/owner/dashboard/catalogo" |
| DASHBOARD CLIENTES (auth) | "/owner/dashboard/clientes" |
| DASHBOARD CONVERSACIONES (auth) | "/owner/dashboard/conversaciones" |
| DASHBOARD INGRESOS (auth) | "/owner/dashboard/ingresos" |
| DASHBOARD PROFESIONALES (auth) | "/owner/dashboard/profesionales" |
| GESTIONAR CATEGORÍAS (auth) | "/owner/categorias" |
| CREAR/EDITAR/BORRAR CATEGORÍA (auth) (mutación) | "/owner/categorias" > Formulario categoría (imagen) |
| CREAR/EDITAR/BORRAR SUBCATEGORÍA (auth) (mutación) | "/owner/categorias" > Subcategorías |
| REVISAR DOCUMENTACIÓN (auth) | "/owner/documentacion" |
| APROBAR/RECHAZAR DOCUMENTACIÓN (auth) (mutación) | "/owner/documentacion" > Acciones usuario |
| APROBAR/RECHAZAR PROFESIONAL (auth) (mutación) | "/owner/documentacion" > Acciones profesional |
| VER PETICIONES SUBCATEGORÍA (auth) | "/owner/peticiones" |
| RESOLVER PETICIÓN (auth) (mutación) | "/owner/peticiones" > Aprobar/Rechazar |
| LISTAR USUARIOS (auth) | "/owner/usuarios" |
| EDITAR USUARIO (auth) (mutación) | "/owner/usuarios" > Diálogo editar usuario |
| ELIMINAR USUARIO (auth) (mutación) | "/owner/usuarios" > Botón "Eliminar todo permanentemente" > "Confirmar" |

## 13. API — Auth y registro

| FEATURE | ROUTE |
|---|---|
| API NEXTAUTH (mutación) | GET, POST /api/auth/[...nextauth] |
| API CHECK USERNAME | GET /api/register/check-username |
| API REGISTRAR CLIENTE (mutación) | POST /api/register/cliente |
| API REGISTRAR PROFESIONAL (mutación) | POST /api/register/profesional |
| API COMPLETAR REGISTRO (auth) (mutación) | POST /api/register/completar |
| API ME (auth) | GET /api/me |

## 14. API — Públicas

| FEATURE | ROUTE |
|---|---|
| API AVATAR | GET /api/avatar |
| API LISTAR CATEGORÍAS | GET /api/categorias |
| API LISTAR SUBCATEGORÍAS | GET /api/subcategorias |
| API CHATBOT | POST /api/chatbot |
| API BÚSQUEDA IA | POST /api/search/ai |
| API PROFESIONALES CERCANOS | GET /api/explore/nearby |
| API DISPONIBILIDAD PROFESIONAL | GET /api/profesional/[id]/disponibilidad |
| API DISPONIBILIDAD MES | GET /api/profesional/[id]/disponibilidad/mes |

## 15. API — Cliente, citas, favoritos, mensajes

| FEATURE | ROUTE |
|---|---|
| API LISTAR CITAS (auth) | GET /api/citas |
| API CREAR CITA (auth) (mutación) | POST /api/citas |
| API ACTUALIZAR/CANCELAR CITA (auth) (mutación) | PATCH /api/citas/[id] |
| API DNI FRENTE CITA (auth) | GET /api/citas/[id]/dni-frente |
| API EDITAR PERFIL CLIENTE (auth) (mutación) | PATCH /api/cliente/perfil |
| API SUBIR AVATAR CLIENTE (auth) (mutación) | POST /api/cliente/upload-avatar |
| API URL SUBIDA CLIENTE (auth) | GET /api/cliente/upload-url |
| API CREAR RESEÑA (auth) (mutación) | POST /api/resenas |
| API LISTAR FAVORITOS (auth) | GET /api/favoritos |
| API ESTADO FAVORITO (auth) | GET /api/favoritos/[type]/[id] |
| API AGREGAR/QUITAR FAVORITO (auth) (mutación) | POST, DELETE /api/favoritos/[type]/[id] |
| API LISTAR CONVERSACIONES (auth) | GET /api/mensajes |
| API CREAR CONVERSACIÓN (auth) (mutación) | POST /api/mensajes |
| API LEER CONVERSACIÓN (auth) | GET /api/mensajes/[id] |
| API ENVIAR/MARCAR MENSAJE (auth) (mutación) | POST, PATCH /api/mensajes/[id] |
| API LISTAR NOTIFICACIONES (auth) | GET /api/notificaciones |
| API MARCAR NOTIFICACIONES (auth) (mutación) | PATCH /api/notificaciones |
| API SOLICITAR SUBCATEGORÍA (auth) (mutación) | POST /api/subcategorias/solicitar |

## 16. API — Configuración

| FEATURE | ROUTE |
|---|---|
| API LEER CONFIGURACIÓN (auth) | GET /api/configuracion |
| API SUBIR DNI (auth) (mutación) | POST /api/configuracion/dni |
| API CAMBIAR CONTRASEÑA (auth) (mutación) | PATCH /api/configuracion/password |
| API URL SUBIDA CONFIGURACIÓN (auth) | GET /api/configuracion/upload-url |

## 17. API — Profesional

| FEATURE | ROUTE |
|---|---|
| API ESTADO PROFESIONAL (auth) | GET /api/profesional/status |
| API ONBOARDING LEER (auth) | GET /api/profesional/onboarding |
| API ONBOARDING GUARDAR (auth) (mutación) | PATCH /api/profesional/onboarding |
| API EDITAR PERFIL PROFESIONAL (auth) (mutación) | PATCH /api/profesional/perfil |
| API SUBIR AVATAR PROFESIONAL (auth) (mutación) | POST /api/profesional/upload-avatar |
| API VIDEO INTRO (auth) (mutación) | POST, DELETE /api/profesional/video |
| API FOTO DNI (auth) | GET /api/profesional/dni-photo |
| API SUSCRIBIR PLAN (auth) (mutación) | POST /api/profesional/plan/subscribe |
| API LISTAR CERTIFICACIONES (auth) | GET /api/profesional/certificaciones |
| API CREAR CERTIFICACIÓN (auth) (mutación) | POST /api/profesional/certificaciones |
| API EDITAR/BORRAR CERTIFICACIÓN (auth) (mutación) | PATCH, DELETE /api/profesional/certificaciones/[id] |
| API LISTAR EDUCACIÓN (auth) | GET /api/profesional/educacion |
| API CREAR EDUCACIÓN (auth) (mutación) | POST /api/profesional/educacion |
| API EDITAR/BORRAR EDUCACIÓN (auth) (mutación) | PATCH, DELETE /api/profesional/educacion/[id] |
| API LISTAR PORTFOLIO (auth) | GET /api/profesional/portfolio |
| API CREAR PORTFOLIO (auth) (mutación) | POST /api/profesional/portfolio |
| API EDITAR/BORRAR PORTFOLIO (auth) (mutación) | PATCH, DELETE /api/profesional/portfolio/[id] |
| API SUBIR IMAGEN PORTFOLIO (auth) (mutación) | POST /api/profesional/portfolio/upload-image |
| API LISTAR SERVICIOS (auth) | GET /api/profesional/servicios |
| API CREAR SERVICIO (auth) (mutación) | POST /api/profesional/servicios |
| API EDITAR/BORRAR SERVICIO (auth) (mutación) | PATCH, DELETE /api/profesional/servicios/[id] |
| API SUBIR IMAGEN SERVICIO (auth) (mutación) | POST /api/profesional/servicios/upload-image |
| API SUBIR MEDIA SERVICIO (auth) (mutación) | POST /api/profesional/servicios/upload-media |
| API LISTAR PAQUETES (auth) | GET /api/profesional/paquetes |
| API CREAR PAQUETE (auth) (mutación) | POST /api/profesional/paquetes |
| API LEER PAQUETE (auth) | GET /api/profesional/paquetes/[id] |
| API EDITAR/BORRAR PAQUETE (auth) (mutación) | PATCH, DELETE /api/profesional/paquetes/[id] |
| API LEER AGENDA (auth) | GET /api/profesional/agenda |
| API CITAS AGENDA (auth) | GET /api/profesional/agenda/citas |
| API ACTUALIZAR TURNO (auth) (mutación) | PATCH /api/profesional/agenda/turno/[id] |
| API CREAR/BORRAR BLOQUEO (auth) (mutación) | POST, DELETE /api/profesional/agenda/bloqueo |
| API LEER DISPONIBILIDAD (auth) | GET /api/profesional/disponibilidad |
| API GUARDAR DISPONIBILIDAD (auth) (mutación) | PUT /api/profesional/disponibilidad |
| API GOOGLE CALENDAR CONNECT (auth) | GET /api/profesional/google-calendar/connect |
| API GOOGLE CALENDAR CALLBACK (auth) (mutación) | GET /api/profesional/google-calendar/callback |
| API GOOGLE CALENDAR DISCONNECT (auth) (mutación) | POST /api/profesional/google-calendar/disconnect |
| API GOOGLE CALENDAR SYNC (auth) (mutación) | POST /api/profesional/google-calendar/sync |

## 18. API — Owner

| FEATURE | ROUTE |
|---|---|
| API LISTAR CATEGORÍAS OWNER (auth) | GET /api/owner/categorias |
| API CREAR CATEGORÍA (auth) (mutación) | POST /api/owner/categorias |
| API EDITAR/BORRAR CATEGORÍA (auth) (mutación) | PUT, DELETE /api/owner/categorias/[id] |
| API CREAR SUBCATEGORÍA (auth) (mutación) | POST /api/owner/categorias/[id]/subcategorias |
| API EDITAR/BORRAR SUBCATEGORÍA (auth) (mutación) | PUT, DELETE /api/owner/categorias/[id]/subcategorias/[subId] |
| API DASHBOARD OWNER (auth) | GET /api/owner/dashboard |
| API DASHBOARD AGENDA (auth) | GET /api/owner/dashboard/agenda |
| API DASHBOARD CATÁLOGO (auth) | GET /api/owner/dashboard/catalogo |
| API DASHBOARD CLIENTES (auth) | GET /api/owner/dashboard/clientes |
| API DASHBOARD CONVERSACIONES (auth) | GET /api/owner/dashboard/conversaciones |
| API DASHBOARD INGRESOS (auth) | GET /api/owner/dashboard/ingresos |
| API DASHBOARD PROFESIONALES (auth) | GET /api/owner/dashboard/profesionales |
| API LISTAR DOCUMENTACIÓN (auth) | GET /api/owner/documentacion |
| API REVISAR DOCUMENTACIÓN (auth) (mutación) | PATCH /api/owner/documentacion/[userId] |
| API LISTAR PETICIONES (auth) | GET /api/owner/peticiones |
| API RESOLVER PETICIÓN (auth) (mutación) | PATCH /api/owner/peticiones |
| API LISTAR PROFESIONALES OWNER (auth) | GET /api/owner/profesionales |
| API APROBAR/RECHAZAR PROFESIONAL (auth) (mutación) | PATCH /api/owner/profesionales/[id] |
| API URL SUBIDA OWNER (auth) | GET /api/owner/upload-url |
| API LISTAR USUARIOS (auth) | GET /api/owner/usuarios |
| API EDITAR/ELIMINAR USUARIO (auth) (mutación) | PATCH, DELETE /api/owner/usuarios |
