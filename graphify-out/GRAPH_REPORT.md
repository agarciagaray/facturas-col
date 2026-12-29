# Graph Report - C:\Users\ASUS\Desktop\Workspaces\facturas-colombia  (2026-12-29)

## Corpus Check
- 10 files · ~52,425 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 86 nodes · 145 edges · 9 communities (7 shown, 2 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.65)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- DIAN Invoices and Product UI
- Invoice Browser Interface
- Invoice Processing Tests
- XML and ZIP Intake
- ZIP Archive Operations
- UBL Invoice Field Extraction
- Excel Workbook Generation
- Invoice Totals by Currency
- Graphify Navigation Guidance

## God Nodes (most connected - your core abstractions)
1. `extraer()` - 11 edges
2. `Tus facturas electrónicas, en un Excel` - 11 edges
3. `pintar()` - 10 edges
4. `cargar()` - 6 edges
5. `iniciar()` - 6 edges
6. `ruta()` - 6 edges
7. `texto()` - 6 edges
8. `Invoice-to-Excel web interface` - 6 edges
9. `crear()` - 5 edges
10. `leerXml()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `Invoice-to-Excel interface screenshot` --conceptually_related_to--> `Invoice-to-Excel web interface`  [INFERRED]
  docs/captura.png → index.html
- `Tus facturas electrónicas, en un Excel` --references--> `Invoice-to-Excel interface screenshot`  [EXTRACTED]
  README.md → docs/captura.png
- `Invoice-to-Excel web interface` --references--> `Bitnet Software brand favicon`  [EXTRACTED]
  index.html → assets/favicon.svg
- `descargar()` --references--> `X`  [EXTRACTED]
  assets/app.js → pruebas/facturas.test.js
- `celdaNum()` --references--> `F`  [EXTRACTED]
  assets/app.js → pruebas/facturas.test.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Invoice XML-to-Excel processing workflow** — readme_dian_electronic_invoices, readme_ubl_21_xml, readme_browser_only_processing, readme_excel_workbook [EXTRACTED 1.00]

## Communities (9 total, 2 thin omitted)

### Community 0 - "DIAN Invoices and Product UI"
Cohesion: 0.12
Nodes (18): Bitnet Software brand favicon, Invoice-to-Excel interface screenshot, Drag-and-drop XML and ZIP invoice upload, Download Excel workbook action, Invoice results table, Invoice-to-Excel web interface, Invoice fields mapped from DIAN XML elements, DIAN AttachedDocument container (+10 more)

### Community 1 - "Invoice Browser Interface"
Cohesion: 0.35
Nodes (13): cargar(), celdaNum(), celdaPersona(), claseTipo(), corto(), descargar(), ejemplos(), el() (+5 more)

### Community 2 - "Invoice Processing Tests"
Cohesion: 0.17
Nodes (8): assert, EJ, enc, fs, path, test, X, Z

### Community 3 - "XML and ZIP Intake"
Cohesion: 0.27
Nodes (7): buscarCierre(), entidades(), leerDocumento(), leerXml(), llave(), local(), procesar()

### Community 4 - "ZIP Archive Operations"
Cohesion: 0.38
Nodes (8): crc32(), crear(), entrada(), inflar(), listar(), nombre(), u16(), u32()

### Community 5 - "UBL Invoice Field Extraction"
Cohesion: 0.42
Nodes (9): buscar(), extraer(), hijo(), hijos(), num(), parte(), ruta(), texto() (+1 more)

### Community 6 - "Excel Workbook Generation"
Cohesion: 0.50
Nodes (7): celda(), columna(), crear(), esc(), hoja(), serial(), textoFormula()

## Knowledge Gaps
- **21 isolated node(s):** `test`, `assert`, `fs`, `path`, `Z` (+16 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `F` connect `Invoice Browser Interface` to `Invoice Processing Tests`?**
  _High betweenness centrality (0.119) - this node is a cross-community bridge._
- **Why does `ruta()` connect `UBL Invoice Field Extraction` to `Invoice Browser Interface`, `XML and ZIP Intake`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `iniciar()` (e.g. with `descargar()` and `ejemplos()`) actually correct?**
  _`iniciar()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `test`, `assert`, `fs` to the rest of the system?**
  _21 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `DIAN Invoices and Product UI` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._