# NoteVault Desktop

A local-first desktop workspace built with **Electron**, **React**, **TypeScript**, and **Tailwind CSS** for organizing notes, MDX documents, PowerPoint presentations, Excel workbooks, and read-only ArchFlow database schemas on your drive.

## Features

- **Local Drive Vault & Custom Location**
  - Saves notes, folders, `.mdx`, `.pptx`, `.xlsx`, and `.archflow` files directly to your local drive (default: `Documents/NoteVault`, with OneDrive-safe directory handling).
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
- **ArchFlow Database Schema Viewer (`.archflow`)**
  - Read-only offline viewer for ArchFlow SQL and NoSQL schemas built with `@xyflow/react` (pan, zoom, **Fit View**, **MiniMap**, fullscreen mode, and automatic light/dark theme support).
  - Renders SQL tables and NoSQL collections (`PK`, `FK`, `UQ`, `IX` indicators and nested fields), **Enum** nodes, **Index** nodes, **Virtual / Materialized View** nodes, **Domain** containers, and color-coded orthogonal crow's-foot (`1:N`, `1:1`, `M:N`), `TYPE`, `INDEX`, and `VIEW` relationship edges.
  - Click any table or node to highlight connected relationships and open the read-only column/relationship inspector.
  - **Edit in ArchFlow** opens the project's `studioUrl` in your browser while keeping schema edits in ArchFlow; **Sync** / **Sync URL** fetches updates from `shareUrl` into your local `.archflow` vault file, alongside **Import** (`.archflow`) and **PNG / SVG** export.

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

### Release Windows and Fedora downloads

Installed Windows and Linux AppImage builds check the repository’s public GitHub Releases on startup. Users can also open **Settings → Updates → Check for updates**. A downloaded update waits for **Restart to update**, which saves the active vault and waits for pending file writes before starting the installer.

1. Set the same release version in `package.json` and `package-lock.json`. Commit and push the release changes.
2. Create and push the matching stable tag from that commit. For a first release at version `1.0.0`, run:

   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

3. Watch **Release NoteVault** in the repository’s **Actions** tab. The workflow tests and builds Windows x64 and Linux x64 separately. After both succeed, it uploads the five required files to a draft and publishes it.

| Platform    | Download for users                  | Automatic update files                                     |
| ----------- | ----------------------------------- | ---------------------------------------------------------- |
| Windows x64 | `notevault-desktop-1.0.0-setup.exe` | `latest.yml`, `notevault-desktop-1.0.0-setup.exe.blockmap` |
| Fedora x64  | `notevault-desktop-1.0.0.AppImage`  | `latest-linux.yml`                                         |

The workflow uses the repository’s built-in token to publish the release. The public release feed is configured in `electron-builder.yml`. A failed upload leaves a draft that another run can finish. To replace an already published build, use a new version and tag.

Sign production Windows installers before distribution. The workflow does not configure a signing certificate. Test upgrading an older installation with a sample vault, an unsaved note, and a custom vault location. macOS updates require a signed build with ZIP update assets.

### Add the icon to a custom Fedora launcher

If you created your own `notevault.desktop` launcher, give it an icon path. The following commands update the per-user launcher while keeping its existing launch command.

```bash
icon="$HOME/.local/opt/NoteVault/icon.png"
launcher="${XDG_DATA_HOME:-$HOME/.local/share}/applications/notevault.desktop"
curl -fL 'https://raw.githubusercontent.com/Sandeep-singh-99/noteVault_desktop/main/resources/icon.png' -o "$icon" &&
  sed -i '/^\[Desktop Entry\]$/,/^\[/ { /^Icon=/d; /^StartupWMClass=/d; }' "$launcher" &&
  sed -i "/^\[Desktop Entry\]$/a Icon=$icon\nStartupWMClass=notevault-desktop" "$launcher"
```
