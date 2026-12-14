# LegalManager — Cliente Web (Frontend SPA)

> **Trabajo Integrador Final (TIF)**  
> **Institución:** Universidad Tecnológica Nacional — Facultad Regional Rosario (UTN FRR)  
> **Carrera:** Tecnicatura Universitaria en Programación (TUP)  
> **Año Académico:** 2026  
>
> **Equipo de Desarrollo:**  
> - **Agustín Angelini**  
> - **Franco Cuscianna**  
> - **Thiago Cuscianna**  
>
> **Tutor del Proyecto:**  
> - **Matías Kraier**  
>
> 🌐 **Despliegue en Producción (Microsoft Azure):**  
> - **Cliente Web (Frontend SPA):** [https://www.legalmanager.tech](https://www.legalmanager.tech)  
> - **API REST (Punto de acceso):** [https://legalmanager-api-f4gqhqfsejdshrcm.chilecentral-01.azurewebsites.net](https://legalmanager-api-f4gqhqfsejdshrcm.chilecentral-01.azurewebsites.net)  
> - **Repositorio del Backend:** [francocus/legal-manager-api](https://github.com/francocus/legal-manager-api)

---

## 1. Introducción y Planteo del Problema

El ejercicio profesional en estudios jurídicos modernos enfrenta desafíos organizativos críticos: dispersión de expedientes, seguimiento manual de etapas procesales, superposición de turnos por falta de sincronización horaria y canales de comunicación informales que generan incertidumbre en los clientes.

**LegalManager** es una plataforma web desarrollada como Single Page Application (SPA) para centralizar y digitalizar la operativa diaria de estudios de abogados. Su principal diferencial frente a los sistemas jurídicos genéricos es que integra en un mismo entorno a los tres actores del estudio —**Administradores**, **Abogados** y **Clientes**—, permitiendo que cada cliente consulte en tiempo real el estado de sus expedientes, acceda a documentación aprobada y gestione sus propios turnos desde computadora o celular.

---

## 2. Objetivos del Proyecto

### Objetivo General
Diseñar, desarrollar e implementar una aplicación web cliente moderna (SPA), responsiva (desktop y mobile) y segura, que interactúe de forma desacoplada con la API REST de **LegalManager** en Azure.

### Objetivos Específicos
- **Experiencia de Usuario Inmersiva y Responsive:** Desarrollar interfaces reactivas con **React 19**, soporte nativo de modo oscuro/claro desde la barra de navegación y diseño adaptado tanto a escritorio como a dispositivos móviles (navegación inferior, calendario tipo agenda y tarjetas adaptativas).
- **Seguridad y Control de Acceso (RBAC):** Gestionar autenticación mediante tokens JWT, control estricto de rutas protegidas y renderizado condicional según el rol activo.
- **Gestión Integral de Expedientes:** Visualización en tiempo real del estado de causas (`Activo`, `Pendiente`, `Cerrado`), carga y descarga de PDFs, generación de constancias oficiales y redacción asistida de resúmenes mediante **Inteligencia Artificial (LLM)**.
- **Seguridad en Operaciones Críticas:** Mecanismo de confirmación reforzado para el cierre definitivo de causas, exigiendo el tipeo manual del número de expediente para prevenir cierres involuntarios.
- **Agenda y Disponibilidad Dinámica:** Permitir a cada abogado configurar autónomamente sus días y horarios de atención, sincronizando en tiempo real la disponibilidad al momento de solicitar una cita.
- **Segmentación Profesional y Edición Controlada:** Garantizar la confidencialidad mostrando a los abogados únicamente los clientes vinculados a sus causas o turnos, habilitando además la edición controlada de datos de contacto y especialidades en el perfil propio.
- **Papelera de Reciclaje y Auditoría:** Integrar un panel de recuperación con baja lógica (*soft delete*) para auditar y restaurar registros inactivos.

---

## 3. Stack Tecnológico

| Capa / Herramienta | Tecnología | Justificación y Uso |
|---|---|---|
| **Librería UI Principal** | React 19 | Arquitectura modular basada en componentes declarativos, Hooks y ciclo de vida optimizado. |
| **Herramienta de Construcción** | Vite 8 + Rolldown | Entorno de desarrollo rápido con Hot Module Replacement (HMR) y empaquetado optimizado para producción. |
| **Enrutamiento** | React Router DOM v7 | Enrutamiento declarativo del lado del cliente, rutas protegidas con validación de roles y persistencia de historial. |
| **Framework de Estilos** | Bootstrap 5.3 + React-Bootstrap | Sistema de grillas flexible, controles accesibles y modales interactivos. |
| **Estilos Personalizados** | CSS3 Vanilla con Variables | Diseño fluido, efectos de desenfoque (*glassmorphism*), tematización claro/oscuro y media queries mobile-first. |
| **Iconografía** | Lucide React + Bootstrap Icons | Íconos vectoriales SVG escalables y coherentes en desktop y mobile. |
| **Cliente HTTP** | Axios | Interceptores centralizados para inyección de token JWT y manejo uniforme de respuestas y expiración de sesión. |

---

## 4. Arquitectura y Organización del Proyecto

El código fuente sigue una arquitectura modular organizada por dominios de negocio (`biz`), componentes compartidos (`shared`), autenticación (`auth`), rutas (`routes`) y servicios (`services`):

```
legal-manager-client/
├── public/                     # Archivos estáticos públicos (favicon, íconos)
├── src/
│   ├── assets/                 # Recursos gráficos (logos, recursos visuales)
│   ├── components/
│   │   ├── auth/               # Login, registro, confirmación de email y recuperación
│   │   ├── biz/                # Módulos centrales del dominio de negocio
│   │   │   ├── appointments/   # Gestión de turnos, reserva dinámica y reprogramación
│   │   │   ├── calendar/       # Calendario semanal/mensual y vista agenda mobile
│   │   │   ├── cases/          # Expedientes, detalle, cierre seguro y resúmenes IA
│   │   │   ├── clients/        # Padrón de clientes, filtros y segmentación por rol
│   │   │   ├── dashboard/      # Panel principal, Expedientes Recientes y avisos de perfil
│   │   │   ├── documents/      # Carga, listado, descarga y aprobación de documentos PDF
│   │   │   ├── profile/        # Perfil controlado, especialidades múltiples y horarios
│   │   │   ├── trash/          # Papelera de reciclaje y restauración por entidad
│   │   │   └── users/          # Administración de abogados y administradores (Admin)
│   │   ├── routes/             # Definición de rutas (`AppRoutes`) y guardia (`ProtectedRoute`)
│   │   ├── services/           # Capa de servicios, contextos, hooks y utilidades
│   │   │   ├── api/            # Clientes Axios (auth, cases, users, appointments, documents, trash)
│   │   │   ├── auth/           # Contexto de autenticación y persistencia de sesión
│   │   │   ├── consts/         # Constantes maestras (roles, especialidades, storage keys)
│   │   │   ├── data/           # Catálogos y datos auxiliares
│   │   │   ├── hooks/          # Hooks personalizados reutilizables
│   │   │   ├── http/           # Instancia Axios e interceptores JWT
│   │   │   ├── preferences/    # Preferencias regionales / formato
│   │   │   ├── scroll/         # Manejo de scroll en navegación
│   │   │   ├── theme/          # Proveedor de tema claro / oscuro
│   │   │   ├── utils/          # Formateo de fechas, texto y helpers
│   │   │   └── validators/     # Validaciones de formularios en cliente
│   │   └── shared/             # Navbar, navegación mobile, modales, toasts y loaders
│   ├── App.jsx                 # Componente raíz de la aplicación
│   ├── main.jsx                # Punto de entrada y montaje en el DOM
│   └── index.css               # Reglas globales, variables de tema y estilos responsive
├── staticwebapp.config.json    # Configuración de ruteo SPA para Azure Static Web Apps
├── vite.config.js              # Configuración de Vite y plugins
└── package.json                # Dependencias y scripts del proyecto
```

---

## 5. Matriz de Roles y Control de Acceso

| Funcionalidad / Módulo | Administrador | Abogado | Cliente |
|---|:---:|:---:|:---:|
| **Acceso al Panel Principal (Expedientes Recientes)** | ✅ Sí | ✅ Sí | ✅ Sí |
| **Gestión de Usuarios (Admins y Abogados)** | ✅ Total | ❌ No | ❌ No |
| **Gestión de Clientes** | ✅ Todos | 👁️ Solo vinculados | ❌ No |
| **Creación y Edición de Expedientes** | ✅ Sí | ✅ Sí | ❌ No |
| **Cierre Definitivo de Expedientes (con confirmación)** | ✅ Sí | ✅ Sí (asignados) | ❌ No |
| **Generación de Resumen con IA (Causas Abiertas/Cerradas)** | ✅ Sí | ✅ Sí | ❌ No |
| **Descarga de Constancias y Documentos PDF** | ✅ Sí | ✅ Sí | 👁️ De causas propias |
| **Configuración de Días y Horarios Libres de Atención** | ❌ No | ✅ Sí (su agenda) | ❌ No |
| **Solicitud de Turnos** | ✅ Sí | ✅ Para sus clientes | ✅ Para sí mismo |
| **Visualización de Calendario de Citas** | ✅ Global | 👁️ Su agenda | 👁️ Sus turnos |
| **Acceso a Papelera de Reciclaje y Restauración** | ✅ Sí (Total) | ✅ Sí (sus expedientes y turnos) | ❌ No |
| **Edición Controlada de Perfil Propio** | ✅ Sí | ✅ Teléfono y especialidades | ✅ Teléfono y dirección |

---

## 6. Módulos y Funcionalidades Destacadas

### A. Panel Principal Inteligente y Avisos de Configuración
- **Expedientes Recientes:** Reemplaza accesos redundantes con la barra de navegación por un acceso directo a los últimos expedientes consultados para retomar el trabajo al instante.
- **Avisos Contextuales por Rol:**
  - Si un **Abogado** aún no configuró sus días y horarios de atención, ve un cartel con acceso directo a la configuración de su agenda.
  - Si un **Cliente** tiene datos de contacto pendientes (teléfono o dirección), ve un cartel equivalente invitándolo a completar su perfil.

### B. Gestión de Expedientes, Especialidades y Cierre Seguro
- **Trazabilidad y Validación Temporal:** Cada expediente registra título, número único, cliente asignado, abogados responsables, especialidades múltiples (desde catálogo cerrado), estado (`Activo`, `Pendiente`, `Cerrado`) y fecha de última actualización (`LastUpdate` ≥ `StartDate`).
- **Resúmenes con Inteligencia Artificial:** Integración con la API de inferencia LLM para generar resúmenes ejecutivos tanto en causas activas como cerradas, con flujo de revisión y aprobación antes de quedar visibles para el cliente.
- **Confirmación Estricta de Cierre:** Para prevenir cierres accidentales, un modal exige escribir manualmente el **Número de Expediente** antes de habilitar el cierre definitivo.

### C. Agenda Profesional, Turnos Ticket y Experiencia Mobile
- **Tarjetas de Turnos con Barra Inferior de Acciones:** Diseño tipo ticket (`.appointment-ticket`) con talón de fecha/hora y una barra inferior unificada con todos los botones de gestión alineados (confirmar, reprogramar, cancelar, enviar a papelera).
- **Disponibilidad Dinámica en Tiempo Real:** Los abogados definen días y horarios desde su perfil; al reservar, el sistema muestra únicamente fechas y franjas disponibles reales.
- **Versión Mobile Reestructurada:** Navegación inferior fija (*bottom nav*) en celulares, calendario adaptado a vista agenda por día y tarjetas responsivas pensadas para acceder cómodamente desde un teléfono (por ejemplo, escaneando un código QR).

### D. Perfil Controlado y Selección Múltiple de Especialidades
- Permite editar únicamente los campos habilitados por rol (teléfono, dirección en clientes, y especialidades en abogados mediante selector múltiple desde lista cerrada), manteniendo protegidos los datos sensibles de identidad.
- El cambio de tema **claro/oscuro** se accede directamente desde la barra de navegación superior con estilos consistentes en foco y selección.

### E. Papelera de Reciclaje (Baja Lógica y Restauración)
- Lista los registros con baja lógica (`Active == false`) clasificados por pestañas (usuarios, clientes, expedientes, turnos y documentos), mostrando fecha y hora exacta de baja (`DD/MM/AAAA HH:mm hs`) y restauración con un clic.

---

## 7. Puesta en Marcha en Entorno Local

### Requisitos Previos
- **Node.js:** Versión 18.0 o superior (recomendado 20.x LTS)
- **Gestor de paquetes:** npm 9.x o superior
- **Instancia del Backend:** API REST de `LegalManager` en ejecución local o en Azure.

### Instrucciones de Instalación

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/francocus/legal-manager-client.git
   cd legal-manager-client
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configuración de Variables de Entorno:**
   Crear un archivo `.env` en la raíz del proyecto:
   ```env
   # URL base de la API REST de LegalManager en ejecución local
   VITE_API_URL=http://localhost:5133/api
   ```
   *(Para conectar con el entorno en la nube de Azure, utilizar `https://legalmanager-api-f4gqhqfsejdshrcm.chilecentral-01.azurewebsites.net/api`)*.

4. **Ejecutar el Servidor de Desarrollo:**
   ```bash
   npm run dev
   ```
   La aplicación levantará en `http://localhost:5173`.

   > **Cuentas de Prueba Pre-configuradas (Seed TIF):**  
   > La base se inicializa automáticamente con usuarios de los tres roles para demostrar todos los flujos:
   > - **Administrador:** `admin@legalmanager.local` / `Admin123!`
   > - **Abogado principal (Mateo Quiroga):** `abogado@legalmanager.local` / `Abogado123!`
   > - **Otros abogados:** `sofia.martinez@legalmanager.local` y `martin.lopez@legalmanager.local` (`Abogado123!`)
   > - **Cliente principal (Agustín Angelini):** `cliente@legalmanager.local` / `Cliente123!`
   > - **Otros clientes:** `valentina.rossi@legalmanager.local` (completo) y `lucas.fernandez@legalmanager.local` (perfil incompleto) (`Cliente123!`)

5. **Linting y Compilación para Producción:**
   ```bash
   npm run lint
   npm run build
   npm run preview
   ```

---

## 8. Proyección y Mejoras Futuras

La arquitectura modular de la SPA facilita incorporar personalizaciones por estudio jurídico, incluyendo:
- **Identidad y flujos a medida:** Adaptación visual por estudio y vocabulario procesal específico por jurisdicción.
- **Sincronización con Google Calendar / iCal:** Suscripción directa desde el calendario del sistema.
- **Recordatorios automáticos y videoconsultas:** Avisos por mail/WhatsApp y salas virtuales autogeneradas en turnos remotos.
- **Previsualización ampliada de archivos:** Soporte nativo para imágenes (JPG/PNG) junto a documentos PDF.

---

## 9. Despliegue en la Nube (Microsoft Azure)

La aplicación web se encuentra desplegada de forma continua en **Azure Static Web Apps**:
- **Dominio de Producción:** [https://www.legalmanager.tech](https://www.legalmanager.tech)
- **Pipeline CI/CD:** Configurado en `.github/workflows/azure-static-web-apps-*.yml`. Ante cada `push` en `main`, ejecuta `npm run build` y publica automáticamente `dist/`.
- **Ruteo de SPA (`staticwebapp.config.json`):** Redirige las rutas del navegador hacia `/index.html` para que React Router resuelva vistas como `/cases`, `/appointments` o `/profile` sin errores 404.
