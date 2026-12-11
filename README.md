# NoteVault Desktop

A local-first desktop workspace built with **Electron**, **React**, **TypeScript**, and **Tailwind CSS** for organizing notes, MDX documents, PowerPoint presentations, and Excel workbooks on your drive.

## Features

- **Local Drive Vault & Custom Location**
  - Saves notes, folders, `.mdx`, `.pptx`, and `.xlsx` files directly to your local drive (default: `Documents/NoteVault`, with OneDrive-safe directory handling).
  - Change your vault folder anytime in **Settings → General** (with native folder picker and **Open in File Explorer**).
- **Collapsible Folder Tree & 10-Day Trash**
  - Nested folders with custom colors, collapsible sidebar tree, and instant search (`Ctrl+K`).
  - Deleting any note, file, or folder moves it to **Trash** with **10-day recovery** before automatic permanent deletion, plus **Preview**, **Restore**, **Delete forever**, and **Empty Trash** confirmations.
- **MDX & Markdown Documents (`.mdx`)**
  - **Source | Split (50/50) | Preview** tabs with sanitized HTML rendering, syntax-highlighted code blocks, tables, callouts, and checklists.
  - **VS Code-style Mermaid Graph Viewer**: dot-grid canvas, drag-to-pan, cursor-centered zoom, Fit to View, source toggle, Copy/Download SVG, and fullscreen mode.
- **PowerPoint Presentations (`.pptx`)**
  - Tabbed PowerPoint Ribbon (**Home**, **Insert**, **Design**, **View**) with Undo/Redo (`Ctrl+Z` / `Ctrl+Y`).
  - 5 slide layouts (**Title Slide**, **Title & Content**, **Two Columns**, **Section Header**, **Image & Text**, **Data Table**), per-slide themes & custom background colors, font family & point-size selector, **Bold / Italic / Underline**, alignment, **Hide Slide**, **Slide Sorter** grid, drag-and-drop slide reordering, **Speaker Notes**, fullscreen **Present** mode with timer, and real `.pptx` file export via `pptxgenjs`.
- **Excel Workbooks (`.xlsx`)**
  - Multi-sheet spreadsheet grid with formula bar (`fx`), multi-cell range selection, `Ctrl+C` / `Ctrl+V` copy/paste, Undo/Redo, and live `Count / Avg / Sum` status bar.
  - Formula engine supporting `SUM`, `AVERAGE`, `MIN`, `MAX`, `COUNT`, `IF`, `ROUND`, `ABS`, `UPPER`, `LOWER`, `LEN`, `CONCAT`, and arithmetic.
  - Cell formatting (Bold, Italic, Align, Currency `$`, Percent `%`, Fill & Text colors), column sorting (`A→Z` / `Z→A`), **Freeze** header row, **Find**, `.csv` export, and real `.xlsx` file export via `exceljs`.

## Recommended IDE Setup

- [VSCode](https://code.visualstudio.com/) + [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) + [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)

## Project Setup

### Install

```bash
npm install
```

### Development

```bash
npm run dev
```

### Typecheck & Build

```bash
npm run typecheck

# For Windows
npm run build:win

# For macOS
npm run build:mac

# For Linux
npm run build:linux
```
