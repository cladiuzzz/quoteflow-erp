# QuoteFlow ERP

**QuoteFlow ERP** es un monorepo SaaS B2B corporativo para la gestión de **inventario multi-almacén**, **Kardex valorizado** (entradas, salidas y transferencias) y **generación de cotizaciones comerciales en PDF** con cálculo automático de descuentos, IGV (18%), margen bruto en tiempo real y código QR de validación.

Diseñado bajo una estética **Light Mode corporativa y minimalista** inspirada en Stripe, Linear Light y Vercel (`#F8FAFC`, tarjetas `#FFFFFF` con borde `#E2E8F0`, acento cobalto `#2563EB` y tipografía `Geist` + `Geist Mono` con `tabular-nums`).

---

## Arquitectura del Monorepo

```mermaid
flowchart LR
    subgraph Client["Frontend — Next.js 15 (App Router + TypeScript)"]
        UI["Dashboard Ejecutivo<br/>Inventario & Kardex<br/>Creador de Cotizaciones"]
        PDF["Motor PDF + QR<br/>(jsPDF + AutoTable + QRCode)"]
        API_CLIENT["API Client con Fallback"]
        DEMO["Modo Demo Local<br/>(localStorage persistente)"]
        UI --> PDF
        UI --> API_CLIENT
        API_CLIENT -. "Fallback automático<br/>(Vercel / sin backend)" .-> DEMO
    end

    subgraph Backend["Backend — Java 21 + Spring Boot 3 (Clean Architecture)"]
        REST["api/<br/>REST Controllers + Swagger UI"]
        APP["application/<br/>DTOs + Services (IGV 18%, Margen, Kardex)"]
        DOM["domain/<br/>Entities + Repository Ports + Exceptions"]
        INFRA["infrastructure/<br/>Spring Data JPA Adapters + Flyway + OpenAPI"]
        REST --> APP --> DOM
        INFRA --> DOM
    end

    subgraph DB["Persistencia"]
        PG[("PostgreSQL 16<br/>V1__initial_schema.sql<br/>V2__seed_data.sql")]
    end

    API_CLIENT -- "HTTP / REST JSON<br/>/api/v1/*" --> REST
    INFRA --> PG
```

### Estructura de Carpetas

```text
quoteflow-erp/
├── backend/                        # Java 21 + Spring Boot 3 + PostgreSQL + Flyway + Swagger
│   ├── Dockerfile                  # Build multi-stage (Maven 3.9 + Temurin JRE 21)
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/quoteflow/erp/
│       │   ├── api/                # Controllers REST + GlobalExceptionHandler (RFC 7807)
│       │   ├── application/        # DTOs (Java 21 records) + Services de negocio
│       │   ├── domain/             # Entidades JPA, Enums, Excepciones y Puertos Repository
│       │   └── infrastructure/     # Adaptadores JPA, CORS y configuración OpenAPI/Swagger
│       └── resources/
│           ├── application.yml
│           └── db/migration/
│               ├── V1__initial_schema.sql
│               └── V2__seed_data.sql
├── frontend/                       # Next.js 15 + React 19 + Tailwind CSS + Recharts + jsPDF
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx            # Dashboard Ejecutivo (KPIs, alertas, gráfico 6 meses)
│   │   │   ├── inventario/page.tsx # Inventario Multi-Almacén & Kardex + Modal movimientos
│   │   │   └── cotizaciones/page.tsx # Creador de Cotizaciones + Margen en vivo + PDF QR
│   │   ├── components/             # AppShell, StatusBadge, MovementsChart, KardexMovementModal
│   │   ├── lib/                    # api-client, demo-store, demo-data, pdf-generator, formatters
│   │   └── types/                  # Contratos TypeScript alineados a DTOs de Spring Boot
│   └── .env.example
├── docker-compose.yml              # PostgreSQL 16 + Backend Spring Boot
└── README.md
```

---

## Módulos Principales

1. **Dashboard Ejecutivo (`/`)**
   - 4 tarjetas KPI corporativas: **Valor de Inventario** (costo vs. comercial), **Stock Crítico**, **Cotizaciones del Mes** y **Margen Promedio**.
   - Gráfico de barras con **Recharts** comparando Entradas, Salidas y Transferencias de los últimos 6 meses.
   - Panel de distribución valorizada por almacén y tabla de **Alertas de Reposición Prioritaria** con reposición directa en 1 clic.

2. **Inventario & Kardex (`/inventario`)**
   - Tabla buscable por SKU/nombre con filtros combinables por **Almacén**, **Categoría** y **Estado de Stock** (`Óptimo`, `Stock Bajo`, `Crítico`, `Agotado`).
   - Desglose de existencias en los 3 almacenes semilla (`ALM-LIM`, `ALM-AQP`, `ALM-TRU`).
   - **Modal de Registro de Kardex** para Entradas, Salidas y Transferencias entre almacenes con proyección de saldo en tiempo real y validación anti-stock negativo.

3. **Creador de Cotizaciones & PDF (`/cotizaciones`)**
   - Formulario B2B con datos de cliente (Razón Social, RUC, email, almacén de despacho, vigencia).
   - Selección de productos con edición de cantidad, precio unitario y descuento por línea o descuento global.
   - **Motor de Rentabilidad en tiempo real**: Subtotal, Descuento, Base Imponible, **IGV 18%**, Total, Utilidad Bruta y semáforo de **Margen Real %**.
   - **Exportación a PDF profesional** con logotipo corporativo, tabla de ítems, desglose tributario, observaciones y **código QR escaneable de validación**.

---

## Documentación API — Swagger UI (OpenAPI 3)

Con el backend levantado en local o Docker, accede a la documentación interactiva en:

- **Swagger UI:** `http://localhost:8080/swagger-ui.html`
- **OpenAPI JSON:** `http://localhost:8080/v3/api-docs`
- **Health Check:** `http://localhost:8080/actuator/health`

### Endpoints Principales (`/api/v1`)

| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/v1/dashboard/summary` | KPIs consolidados, alertas de reposición, serie mensual y valoración por almacén |
| `GET` | `/api/v1/warehouses` | Listado de almacenes activos (`ALM-LIM`, `ALM-AQP`, `ALM-TRU`) |
| `GET` | `/api/v1/inventory/products` | Catálogo con stock multi-almacén (`?warehouseId=&category=&search=`) |
| `POST` | `/api/v1/inventory/products` | Registro de nuevo SKU con carga inicial opcional |
| `GET` | `/api/v1/inventory/movements` | Historial de Kardex (`?warehouseId=&productId=`) |
| `POST` | `/api/v1/inventory/movements` | Registra `IN`, `OUT`, `TRANSFER` o `ADJUSTMENT` actualizando saldos atómicamente |
| `GET` | `/api/v1/quotes` | Listado de cotizaciones B2B con ítems y márgenes |
| `POST` | `/api/v1/quotes` | Crea cotización calculando subtotal, descuento, IGV 18% y margen bruto |
| `PATCH` | `/api/v1/quotes/{id}/status` | Actualiza estado (`DRAFT`, `SENT`, `APPROVED`, `REJECTED`) |

Al iniciar, Flyway aplica automáticamente `V1__initial_schema.sql` y `V2__seed_data.sql` con **3 almacenes, 12 productos B2B, 18 movimientos históricos de Kardex y 5 cotizaciones semilla**.

---

## Cómo Ejecutar en Local

### Opción A — Stack Completo (Docker: PostgreSQL + Spring Boot + Frontend)

1. **Levantar PostgreSQL 16 y Backend Java 21 con Docker Compose:**
   ```bash
   docker compose up --build -d
   ```
   Verifica que el backend esté listo en `http://localhost:8080/swagger-ui.html`.

2. **Levantar el Frontend Next.js 15:**
   ```bash
   cd frontend
   cp .env.example .env.local
   npm install
   npm run dev
   ```
   Abre `http://localhost:3000`. Verás el indicador **"API Java / Sincronizado con PostgreSQL"** en la barra superior.

---

### Opción B — Modo Demo Instantáneo (Sin Backend ni Docker — Ideal para Vercel)

Si deseas evaluar la plataforma o desplegarla **gratis en Vercel** sin mantener un servidor Java encendido 24/7:

```bash
cd frontend
npm install
npm run dev
```

Cuando el frontend detecta que `NEXT_PUBLIC_API_URL` no responde, activa automáticamente el **Modo Demo** con exactamente el mismo set de datos corporativos de `V2__seed_data.sql` persistido en `localStorage`:
- Todos los registros de Kardex (entradas, salidas, transferencias) recalculan existencias, alertas de reposición, gráficos y KPIs al instante.
- Todas las cotizaciones creadas se guardan en el historial y descargan PDFs reales con código QR.
- Puedes restaurar los datos iniciales en cualquier momento desde el botón **"Reiniciar Demo"** en el menú lateral.

#### Despliegue rápido en Vercel
1. Importa este repositorio en [Vercel](https://vercel.com/new).
2. Selecciona `frontend` como **Root Directory**.
3. Despliega directamente sin variables obligatorias (operará en Modo Demo) o configura `NEXT_PUBLIC_API_URL` si conectas un backend desplegado.

---

## Verificación de Calidad

```bash
cd frontend
npx tsc --noEmit   # Verificación estricta de TypeScript
npm run lint       # ESLint + Next.js Core Web Vitals
npm run build      # Compilación de producción Next.js 15
```
