# Graph Report - C:\Users\ASUS\Desktop\Workspaces\facturas-colombia  (2026-12-29)

## Corpus Check
- 10 files · ~55,046 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 101 nodes · 170 edges · 11 communities (8 shown, 3 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.57)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `21db46ba`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Validation Documentation and Limits
- Invoice Table and Validation UI
- XML Parsing and Invoice Utilities
- Invoice Processing Tests
- ZIP Archive Operations
- Excel Export and Validation Sheet
- Local Invoice Validation
- UBL Invoice Extraction
- Graphify Navigation
- Brand Identity
- Interface Screenshot

## God Nodes (most connected - your core abstractions)
1. `pintar()` - 13 edges
2. `Local Invoice Validation` - 13 edges
3. `extraer()` - 12 edges
4. `validarDocumento()` - 7 edges
5. `cargar()` - 6 edges
6. `iniciar()` - 6 edges
7. `crear()` - 6 edges
8. `ruta()` - 6 edges
9. `texto()` - 6 edges
10. `Local Invoice Validation` - 6 edges

## Surprising Connections (you probably didn't know these)
- `descargar()` --references--> `X`  [EXTRACTED]
  assets/app.js → pruebas/facturas.test.js
- `Local Invoice Validation` --semantically_similar_to--> `Local Invoice Validation`  [EXTRACTED] [semantically similar]
  README.md → index.html
- `Validaciones Worksheet` --semantically_similar_to--> `Validaciones Worksheet`  [EXTRACTED] [semantically similar]
  README.md → index.html
- `celdaNum()` --references--> `F`  [EXTRACTED]
  assets/app.js → pruebas/facturas.test.js
- `pintar()` --references--> `F`  [EXTRACTED]
  assets/app.js → pruebas/facturas.test.js

## Import Cycles
- None detected.

## Communities (11 total, 3 thin omitted)

### Community 0 - "Validation Documentation and Limits"
Cohesion: 0.10
Nodes (21): Basic Fields and XML Calculations, Not Full Schema or DIAN Rules Validation, Local Invoice Validation, NIT Status and Invoice-Acceptance Limitation, PDF and Paper-Invoice Limitation, Validaciones Worksheet, Basic Required-Field Checks, Digital Signature and DIAN Acceptance Limitation (+13 more)

### Community 1 - "Invoice Table and Validation UI"
Cohesion: 0.28
Nodes (16): cargar(), celdaNum(), celdaPersona(), claseTipo(), claveDocumento(), corto(), descargar(), ejemplos() (+8 more)

### Community 2 - "XML Parsing and Invoice Utilities"
Cohesion: 0.23
Nodes (8): buscar(), buscarCierre(), entidades(), hijos(), leerXml(), llave(), local(), procesar()

### Community 3 - "Invoice Processing Tests"
Cohesion: 0.17
Nodes (8): assert, EJ, enc, fs, path, test, X, Z

### Community 4 - "ZIP Archive Operations"
Cohesion: 0.38
Nodes (8): crc32(), crear(), entrada(), inflar(), listar(), nombre(), u16(), u32()

### Community 5 - "Excel Export and Validation Sheet"
Cohesion: 0.44
Nodes (8): celda(), columna(), crear(), esc(), etiquetaValidacion(), hoja(), serial(), textoFormula()

### Community 6 - "Local Invoice Validation"
Cohesion: 0.29
Nodes (8): calcularDvNIT(), compararMonto(), fechaISOValida(), r2(), resultado(), totales(), validarDocumento(), validarDv()

### Community 7 - "UBL Invoice Extraction"
Cohesion: 0.57
Nodes (8): extraer(), hijo(), leerDocumento(), num(), parte(), ruta(), texto(), tipoDocumento()

## Knowledge Gaps
- **26 isolated node(s):** `Graphify repository navigation workflow`, `Graphify query, path, and explain commands`, `Bitnet Software brand favicon`, `Invoice-to-Excel interface screenshot`, `test` (+21 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `F` connect `Invoice Table and Validation UI` to `Invoice Processing Tests`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Why does `ruta()` connect `UBL Invoice Extraction` to `Invoice Table and Validation UI`, `XML Parsing and Invoice Utilities`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **What connects `Graphify repository navigation workflow`, `Graphify query, path, and explain commands`, `Bitnet Software brand favicon` to the rest of the system?**
  _26 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Validation Documentation and Limits` be split into smaller, more focused modules?**
  _Cohesion score 0.10476190476190476 - nodes in this community are weakly interconnected._