# Reglas del Proyecto: App Finanzas Personal (PWA Offline)

## Stack y Arquitectura
- 100% Frontend puro: HTML5 semántico, CSS3 moderno (Variables CSS, Flexbox/Grid) y JavaScript Vanilla (ES6+).
- Prohibido usar frameworks (React, Vue, Bootstrap, Tailwind) o librerías externas pesadas.
- Todo funciona 100% offline usando `localStorage` bajo una única llave maestra (`finanzas_app_v1`).

## Reglas de Negocio y Datos
- Moneda: Pesos Colombianos (COP). Formatear siempre sin decimales (ej: `$ 45.000`).
- Integridad financiera: Nunca usar floats sueltos para cálculos críticos; trabajar con enteros exactos.
- No borrar ni sobrescribir datos existentes del usuario al actualizar funciones.

## Diseño UI/UX (Mobile-First)
- Diseñado exclusivamente para uso con una mano en celular (ancho máximo `480px`, centrado en pantallas grandes).
- Paleta: Fondo principal `#0f172a` (azul marino profundo), tarjetas `#1e293b`, texto principal `#f8fafc`, texto secundario `#94a3b8`, verde ingresos `#10b981`, rojo gastos `#ef4444`, modo oscuro y modo claro.
- Prohibido usar `alert()`, `confirm()` o `prompt()` nativos del navegador; usar siempre modales HTML/CSS propios y suaves.
- Botones táctiles cómodos para celular (mínimo `44px` de alto).

## Flujo de Trabajo
- Construir estrictamente lo que se pide en la fase actual. No adelantar funciones de fases futuras.
- Mantener el código modular y comentado brevemente en español.