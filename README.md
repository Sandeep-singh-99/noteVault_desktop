# NoteVault Desktop

A local-first desktop workspace built with **Electron**, **React**, **TypeScript**, and **Tailwind CSS** for organizing notes, documents, spreadsheets, presentations, whiteboards, database schemas, and data files on your own drive.

The latest version in this checkout is **v1.6.2**, with installers and auto-updates for **Windows x64** and **Linux/Fedora x64 (AppImage)**.

## Features

- **Local Vault, Backup & Restore, Open File & Open Folder**
  - Stores notes, folders, and vault files directly on your local drive (default: `Documents/NoteVault`, with OneDrive-safe directory handling).
  - Change your vault folder anytime in **Settings → General** (with native folder picker and **Open in File Explorer**), with built-in **vault backup and restore**.
  - **Open File…** opens supported local files directly in NoteVault.
  - **Open Folder…** mounts existing folders right inside the **Files** sidebar without changing your default vault location. Opened-folder files stay out of `vault.json` and **Files** root, with **Refresh folder**, **Reveal in Explorer**, and **Remove from sidebar** in the folder's right-click menu.
- **Sidebar Tree, Multi-Select, Tabs, Tags & 10-Day Trash**
  - VS Code-style edge-to-edge sidebar with crisp `1px` border, draggable resize sash (double-click to reset), clean icon-only collapsed mode, and persisted width/collapse state.
  - Nested color-coded folders with optional folder icons, pinning, drag-and-drop, multi-selection with batch context-menu actions, clearer properties display, normalized `#tag` views (`tag:` prefix prevents folder-ID collisions) with hideable list panel, favorites, and instant search (`Ctrl+K`).
  - Tab bar with pinning, detach-to-window support with multi-window state restore, focus/zen modes, and **Trash** with **10-day recovery**, preview, restore, delete forever, and **Empty Trash**.
- **Window State & Fault Isolation**
  - Persists and restores main and detached window bounds, maximized state, active display, sidebar width/collapse state, and open tabs across restarts, clamping windows cleanly onto a visible screen when a monitor disconnects.
  - Four-layer crash isolation: keyed React `ErrorBoundary` around each editor tab and secondary panel, global renderer `error`/`unhandledrejection` toasts, main-process crash logging (`crash.log`) + `safeHandle` IPC wrapper + detached-window recovery, and JSON validation with a read-only raw file viewer for corrupt `.excalidraw`, `.archflow`, and `.json` files.
- **Word Documents (`.docx`)**
  - Rich-text editor with headings, font family and point-size selection, syntax-highlighted code blocks, page setup, lists, tables with merged cells, embedded and linked images, comments, and Find & Replace.
  - External Word files support confirmation-gated **Replace original** with SHA-256 source revision checks so external edits aren't silently overwritten.
  - Standalone `.docx` files opened via **Open File…** open as vault copies; `.docx` files opened from mounted folders stay out of `vault.json` until you click **Replace original** or export.
- **MDX & Markdown Documents (`.md`, `.mdx`)**
  - **Source | Split (50/50) | Preview** tabs with sanitized HTML rendering, syntax-highlighted code blocks, tables, callouts, and checklists.
  - Interactive **Mermaid Graph Viewer** with dot-grid canvas, drag-to-pan, cursor-centered zoom, Fit to View, source toggle, Copy/Download SVG, and fullscreen mode.
- **PowerPoint Presentations (`.pptx`)**
  - Tabbed Ribbon (**Home**, **Insert**, **Design**, **View**) with Undo/Redo (`Ctrl+Z` / `Ctrl+Y`).
  - Slide layouts (**Title Slide**, **Title & Content**, **Two Columns**, **Section Header**, **Image & Text**, **Data Table**), slide templates and themes (including apply-to-all), formatting controls, **Hide Slide**, **Slide Sorter** grid, drag-and-drop reordering, **Speaker Notes**, fullscreen **Present** mode with timer, and `.pptx` export via `pptxgenjs`.
  - External `.pptx` originals remain protected from lossy overwrites.
- **Excel Workbooks (`.xlsx`) & CSV (`.csv`)**
  - Multi-sheet `.xlsx` grid with formula bar (`fx`), range selection, copy/paste, Undo/Redo, live `Count / Avg / Sum` status bar, formulas (`SUM`, `AVERAGE`, `MIN`, `MAX`, `COUNT`, `IF`, `ROUND`, `ABS`, `UPPER`, `LOWER`, `LEN`, `CONCAT`), data validation dropdown lists, formatting, sorting, **Freeze** header row, **Find**, `.csv` export, and `.xlsx` export via `exceljs`.
  - Plain-text `.csv` editor with **Table** and **Raw** views, auto-detected delimiters (`,`, `;`, `\t`, `|`), and a theme-aware delimiter menu.
- **Excalidraw Whiteboards (`.excalidraw`)**
  - Built-in freehand whiteboard canvas with node/icon search, icon groups navigation, automatic theme support, and save flushing on close/update.
- **ArchFlow Database Schema Viewer (`.archflow`)**
  - Read-only offline viewer for ArchFlow SQL and NoSQL schemas built with `@xyflow/react` (pan, zoom, **Fit View**, **MiniMap**, fullscreen mode, light/dark theme support).
  - Renders tables/collections (`PK`, `FK`, `UQ`, `IX` indicators and nested fields), **Enum**, **Index**, **View**, and **Domain** nodes, plus relationship highlighting and inspector.
  - Supports **Edit in ArchFlow**, **Sync / Sync URL**, `.archflow` import, and **PNG / SVG** export.
- **Data & Config Editors (`.json`, `.yaml`/`.yml`, `.sql`, `.env`)**
  - Structured code/data editing, local SQLite query execution for `.sql`, and masked secret handling for `.env`.
- **Appearance & Themes**
  - Light, dark, system, and scheduled themes, plus customizable wallpaper (blur, brightness, opacity), glassmorphism, corner radius, UI density, font options, and an unsaved-changes notification bar in the Settings footer.

## Development

Use **Node.js 24** (the version used by the release workflow). On Windows PowerShell, use `npm.cmd` if script execution is restricted.

### Install

```bash
npm ci --legacy-peer-deps
```

### Run & Verify

```bash
npm run dev
npm test
npm run build
```

### Local Packaging (without publishing)

```bash
# Windows x64
npm run build:win -- --publish never

# Linux x64 (AppImage)
npm run build:linux -- AppImage --publish never

# macOS (build only)
npm run build:mac
```

## Releases & Automatic Updates

Installed Windows and Linux AppImage builds check [GitHub Releases](https://github.com/Sandeep-singh-99/noteVault_desktop/releases) on startup. You can also open **Settings → Updates → Check for updates**. Clicking **Restart to update** flushes pending vault and drawing saves before launching the installer.

1. Set the same release version in `package.json` and the root entries of `package-lock.json`. Commit and push the release commit.
2. Create and push the matching release tag (example for `1.6.2`):

   ```bash
   git tag -a v1.6.2 -m "NoteVault v1.6.2"
   git push origin refs/tags/v1.6.2
   ```

3. Watch **Release NoteVault** in the **Actions** tab. The workflow tests, builds, and packages Windows x64 and Linux x64 separately, then uploads all five assets to a draft and publishes the release.

| Platform    | Download                            | Automatic update files                                     |
| ----------- | ----------------------------------- | ---------------------------------------------------------- |
| Windows x64 | `notevault-desktop-X.Y.Z-setup.exe` | `latest.yml`, `notevault-desktop-X.Y.Z-setup.exe.blockmap` |
| Fedora x64  | `notevault-desktop-X.Y.Z.AppImage`  | `latest-linux.yml`                                         |

The current release workflow produces unsigned Windows installers (which may trigger SmartScreen reputation warnings until signed). A failed upload leaves a draft that another run can resume. To replace an already published build, use a new version and tag.

### Add the icon to a custom Fedora launcher

If you created your own `notevault.desktop` launcher, give it an icon path. The following commands update the per-user launcher while keeping its existing launch command.

```bash
icon="$HOME/.local/opt/NoteVault/icon.png"
launcher="${XDG_DATA_HOME:-$HOME/.local/share}/applications/notevault.desktop"
curl -fL 'https://raw.githubusercontent.com/Sandeep-singh-99/noteVault_desktop/main/resources/icon.png' -o "$icon" &&
  sed -i '/^\[Desktop Entry\]$/,/^\[/ { /^Icon=/d; /^StartupWMClass=/d; }' "$launcher" &&
  sed -i "/^\[Desktop Entry\]$/a Icon=$icon\nStartupWMClass=notevault-desktop" "$launcher"
```

If an AppImage fails to launch normally on Fedora, check the terminal error and test `--appimage-extract-and-run` with a versionless local filename (such as `~/.local/opt/NoteVault/NoteVault.AppImage`).
