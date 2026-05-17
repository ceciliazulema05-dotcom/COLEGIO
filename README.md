# Sistema de Calificaciones — Colegio Josefa Ortiz de Domínguez Preparatoria

Plataforma web para gestión de calificaciones escolares con importación desde Excel, concentrado de calificaciones, boletas individuales y estadísticas por grupo/alumno.

---

## Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend | React 18 + Vite + MUI v5 |
| Backend | Node.js + Express |
| Base de datos | Supabase (PostgreSQL) |
| Deploy | Render.com |

---

## 1. Configurar Supabase

### 1.1 Crear proyecto
1. Ir a [supabase.com](https://supabase.com) → New Project
2. Anotar la **Project URL** y la **service_role key** (Settings → API)

### 1.2 Ejecutar el esquema de base de datos
1. Ir a **SQL Editor** en el dashboard de Supabase
2. Copiar y pegar el contenido de `supabase/schema.sql`
3. Ejecutar con **Run**

Esto crea las tablas: `school_config`, `grupos`, `materias`, `alumnos`, `parciales`, `calificaciones`, `ordinarios` y la vista `v_concentrado`.

---

## 2. Variables de Entorno

### Backend (`backend/.env`)
```env
PORT=3001
SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
SUPABASE_SERVICE_KEY=eyJhbGci...   # service_role key (larga)
FRONTEND_URL=http://localhost:5173  # o la URL de producción del frontend
```

### Frontend (`frontend/.env`)
```env
VITE_API_URL=http://localhost:3001  # o la URL de producción del backend
```

---

## 3. Instalación Local

```bash
# Backend
cd backend
npm install
npm run dev      # o: node server.js

# Frontend (en otra terminal)
cd frontend
npm install
npm run dev
```

Abrir: http://localhost:5173

---

## 4. Deploy en Render

### 4.1 Backend
1. Ir a [render.com](https://render.com) → New → Web Service
2. Conectar el repositorio de GitHub
3. Configurar:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
4. Añadir variables de entorno (SUPABASE_URL, SUPABASE_SERVICE_KEY, FRONTEND_URL)
5. Deploy → anotar la URL generada (ej: `https://school-grades-backend.onrender.com`)

### 4.2 Frontend
1. Nuevo servicio → Static Site
2. Configurar:
   - **Root Directory:** `frontend`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`
3. Añadir variable de entorno:
   - `VITE_API_URL` = URL del backend de arriba
4. Añadir Redirect/Rewrite Rule:
   - Source: `/*` → Destination: `/index.html` → Type: Rewrite
5. Deploy

---

## 5. Uso del Sistema

### Importar calificaciones
1. El maestro llena el Excel de **CALIF MENSUAL** (mismo formato que `201_CALIF_MENSUAL_2do_PARCIAL.xlsx`)
2. Ir a **Importar** → Subir el archivo
3. Revisar la vista previa → Confirmar importación
4. Los alumnos y calificaciones se crean automáticamente

### Concentrado
- Ver calificaciones de todos los alumnos por parcial
- Editar calificaciones individualmente
- Exportar a Excel o PDF con el mismo formato original

### Boletas
- Buscar alumno por nombre o grupo
- Ver boleta individual con todas las materias y promedios
- Exportar boleta en Excel con el mismo formato original

### Estadísticas
- Análisis por grupo: materias más/menos dominadas, ranking de alumnos
- Análisis individual: materias a mejorar, evolución por parcial

---

## 6. Fórmulas de Calificaciones

| Cálculo | Fórmula |
|---------|---------|
| Promedio parcial | `(P1 + P2 + P3 + P4) / 4` (siempre /4 aunque falten parciales) |
| Promedio final sin ordinario | `Promedio_parcial / 2` |
| Promedio final con ordinario | `(Promedio_parcial + Ordinario) / 2` |

---

## 7. Estructura del Proyecto

```
school-app/
├── backend/
│   ├── routes/
│   │   ├── alumnos.js        # CRUD alumnos
│   │   ├── calificaciones.js # CRUD calificaciones y ordinarios
│   │   ├── config.js         # Configuración del plantel
│   │   ├── export.js         # Exportar concentrado y boletas
│   │   └── upload.js         # Importar Excel de maestros
│   ├── utils/
│   │   ├── exportBoleta.js   # Genera Excel de boleta individual
│   │   ├── exportConcentrado.js # Genera Excel de concentrado
│   │   ├── parseExcel.js     # Parsea Excel de maestros
│   │   └── supabase.js       # Cliente de Supabase
│   └── server.js
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── ImportPage.jsx
│       │   ├── ConcentradoPage.jsx
│       │   ├── BoletasPage.jsx
│       │   ├── BoletaDetailPage.jsx
│       │   ├── EstadisticasPage.jsx
│       │   └── ConfigPage.jsx
│       ├── lib/api.js
│       ├── App.jsx
│       └── main.jsx
└── supabase/
    └── schema.sql
```

---

## 8. Datos del Plantel (valores por defecto)

Estos se configuran desde el menú **Configuración** del sistema o se pueden inicializar en `supabase/schema.sql`:

- **Institución:** Colegio Josefa Ortiz de Domínguez Preparatoria
- **Dirección:** Javier Mina No. 264, Los Mochis, Ahome, Sinaloa
- **Clave:** 25PBH0127G
- **Teléfono:** 6688-181765
- **Director:** Lic. Francisco Palma Alvarado
- **Subdirector:** Prof. José Daniel Moreno Guerrero
