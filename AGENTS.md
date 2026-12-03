# Reglas y Especificación Completa: App Finanzas Personal (PWA Offline)

## 1. Stack y Arquitectura
- **100% Frontend puro:** HTML5 semántico, CSS3 moderno (Variables CSS, Flexbox/Grid) y JavaScript Vanilla (ES6+).
- **Cero dependencias:** Prohibido usar frameworks (React, Vue, Bootstrap, Tailwind) o librerías externas pesadas (Chart.js, D3.js, etc.).
- **Almacenamiento:** 100% offline usando `localStorage` bajo una única llave maestra (`finanzas_app_v1`).

## 2. Esquema Oficial de Datos (`finanzas_app_v1`)
Mantener siempre esta estructura exacta sin renombrar propiedades ni borrar datos existentes del usuario al actualizar funciones:
- `accounts`: `[{ id, name, balance, color }]`
  - Cuentas iniciales por defecto si `localStorage` está vacío (todas en `0`): `Efectivo` (`#10b981`), `Nequi` (`#6366f1`), `Cuenta Nu` (`#a855f7`), `Bancolombia` (`#eab308`).
- `transactions`: `[{ id, type, amount, accountId, toAccountId, category, note, date }]`
  - `type`: `'income' | 'expense' | 'transfer'`
  - `amount`: entero positivo exacto en COP.
  - `toAccountId`: ID de la cuenta destino si `type === 'transfer'`, de lo contrario `null`.
  - `date`: string en formato ISO (`new Date().toISOString()`).
- `categories`: `["Comida", "Transporte", "Sublimación", "Gustos", "Servicios", "Otros"]`

## 3. Reglas de Integridad Financiera y UI/UX
- **Moneda (COP):** Formatear siempre sin decimales (ej: `$ 45.000`).
- **Cálculos exactos:** Nunca usar floats sueltos para dinero; trabajar siempre con números enteros exactos. Al leer montos desde inputs, eliminar cualquier carácter no numérico antes de convertir a entero (`parseInt(val.replace(/\D/g, ''), 10)`) para evitar que `45.000` se lea como `45`.
- **Diseño Mobile-First:** Pensado para uso con una sola mano en celular (ancho máximo `480px`, centrado en pantallas grandes).
- **Paleta y Temas:** Soportar modo oscuro y modo claro. En modo oscuro: fondo `#0f172a` (azul marino profundo), tarjetas `#1e293b`, texto principal `#f8fafc`, texto secundario `#94a3b8`, verde ingresos `#10b981`, rojo gastos `#ef4444`.
- **Modales propios:** Prohibido usar `alert()`, `confirm()` o `prompt()` nativos del navegador; usar siempre modales HTML/CSS propios y suaves.
- **Ergonomía táctil:** Botones e inputs con altura mínima de `44px`.

## 4. Hoja de Ruta y Requerimientos por Fase

### FASE 1: Estructura Base y Gestión de Cuentas (Completada)
- Dashboard con **Saldo Total Consolidado** (suma de todas las cuentas).
- Lista de tarjetas de cuentas mostrando nombre, etiqueta/subtítulo claramente separado y saldo formateado.
- Modal para editar cuenta (nombre, ajuste manual de saldo) o eliminarla (solo si su saldo es `0`).
- Modal para crear nuevas cuentas/cajitas (ej. `Cajita Nu`).
- Botón discreto en el pie de página para reiniciar datos de prueba.

### FASE 2: Registro Ultra-Rápido de Movimientos y Transferencias
- **Botón Flotante (`+`):** Anclado en la esquina inferior derecha para acceso rápido con el pulgar.
- **Modal de Registro (< 10 segundos):**
  - Selector superior de 3 modos: `Gasto` | `Ingreso` | `Transferencia`.
  - Campo de monto con `inputmode="numeric"`, enfoque automático y validación de enteros positivos.
  - Selectores contextuales: `Cuenta` y `Categoría` (para Gasto/Ingreso); `Cuenta Origen` y `Cuenta Destino` (para Transferencia, impidiendo elegir la misma cuenta).
  - Campo opcional de nota corta.
- **Lógica Contable:**
  - *Gasto:* Resta el monto de `accountId` (validar saldo suficiente).
  - *Ingreso:* Suma el monto a `accountId`.
  - *Transferencia:* Resta de `accountId` y suma a `toAccountId` de forma atómica (validar saldo suficiente en origen).
- **Historial y Reversión:**
  - Lista cronológica inversa en la pantalla principal mostrando categoría/tipo, nota, cuenta(s), fecha legible y monto con color semántico (verde/rojo/neutro).
  - Opción en cada movimiento para eliminarlo previa confirmación en modal propio, revirtiendo exactamente su efecto sobre el saldo de las cuentas involucradas.

### FASE 3: Resumen Mensual y Respaldo de Seguridad
- **Vista/Pestaña "Resumen Mensual" (mes natural en curso):**
  - Tarjetas de métricas: Total Ingresos del mes, Total Gastos del mes y Balance Neto mensual.
  - Desglose de gastos por categoría ordenado de mayor a menor, usando barras de progreso horizontales en CSS puro con monto y porcentaje.
- **Respaldo Offline (JSON):**
  - Botón **Exportar Copia de Seguridad (.json)**: descarga el estado completo de `finanzas_app_v1` con el nombre `respaldo-finanzas-AAAA-MM-DD.json`.
  - Botón **Importar Copia de Seguridad**: lee un archivo `.json`, valida que contenga `accounts`, `transactions` y `categories` válidos antes de sobrescribir `localStorage`, y recarga la interfaz.

### FASE 4: Conversión a PWA e Instalación Móvil
- **`manifest.json`:** Configurar `display: "standalone"`, `theme_color: "#0f172a"`, `background_color: "#0f172a"`, `orientation: "portrait"`, nombre e íconos (`icon-192.png` y `icon-512.png`, generar íconos SVG/PNG limpios si no existen).
- **`sw.js` (Service Worker):** Estrategia *Cache-First* para todos los recursos estáticos (`index.html`, `styles.css`, `app.js`, `manifest.json`, íconos) garantizando arranque y operación 100% sin conexión (modo avión).
- Registro del Service Worker en `app.js`.

## 5. Protocolo de Ejecución para Codex
- **Unifocalidad:** Ejecutar **estrictamente** la fase o sub-tarea solicitada en el prompt actual. Prohibido adelantar funciones de fases posteriores.
- **Preservación:** Al editar `index.html`, `styles.css` o `app.js`, conservar intactas las funcionalidades, eventos y estilos de fases anteriores.
- **Código limpio:** Modular y comentado brevemente en español.