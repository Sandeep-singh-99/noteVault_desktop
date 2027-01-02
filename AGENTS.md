# NoteVault Desktop handoff

## Project and current release

NoteVault is a local-first desktop app built with Electron, Electron Vite, React, TypeScript, Tailwind CSS, and shadcn-style components. It organizes notes, folders, tags, favorites, and Trash in a vault on the user's drive. It also edits Markdown and MDX, Word documents, spreadsheets and CSV, presentations, Excalidraw boards, and text-based data files.

The public repository is [Sandeep-singh-99/noteVault_desktop](https://github.com/Sandeep-singh-99/noteVault_desktop). The latest verified release at the time of this handoff was [v1.6.2](https://github.com/Sandeep-singh-99/noteVault_desktop/releases/tag/v1.6.2), built from commit `debbb7a`. Releases through v1.6.2 published Windows x64 and Fedora-compatible x64 downloads. Check the actual checkout, local and remote tags, and GitHub Releases before assuming which version is current.

## Where to work

| Area                                         | Files                                                                                                                                                                                          |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App startup, window sizing, file-open events | [src/main/index.ts](src/main/index.ts), [src/main/window-state.ts](src/main/window-state.ts), [src/main/crash-guard.ts](src/main/crash-guard.ts)                                               |
| Vault persistence and external files         | [src/main/vault-storage.ts](src/main/vault-storage.ts), [src/main/external-files.ts](src/main/external-files.ts)                                                                               |
| Main-to-renderer APIs                        | [src/preload/index.ts](src/preload/index.ts), [src/preload/index.d.ts](src/preload/index.d.ts)                                                                                                 |
| Dashboard, search, and note actions          | [Dashboard.tsx](src/renderer/src/pages/dashboard/Dashboard.tsx), [notes.ts](src/renderer/src/pages/dashboard/notes.ts), [error-boundary.tsx](src/renderer/src/components/error-boundary.tsx), [safe-parse.ts](src/renderer/src/lib/safe-parse.ts) |
| Sidebar, settings, and shared styles         | [app-sidebar.tsx](src/renderer/src/components/app-sidebar.tsx), [sidebar-prefs.ts](src/renderer/src/lib/sidebar-prefs.ts), [settings-dialog.tsx](src/renderer/src/components/settings-dialog.tsx), [workspace.css](src/renderer/src/assets/workspace.css) |
| Word import, export, and editor              | [docx-service.ts](src/main/docx-service.ts), [docx-metadata.ts](src/main/docx-metadata.ts), [docx-document.tsx](src/renderer/src/components/docx-editor/docx-document.tsx)                     |
| Automatic updates and release packaging      | [updates.ts](src/main/updates.ts), [electron-builder.yml](electron-builder.yml), [release.yml](.github/workflows/release.yml)                                                                  |

Prefer the smallest complete change. Trace the normal app entry point, reuse existing helpers, and add a focused regression test for data loss, parsing, or a lifecycle bug. For UI work, preserve the existing palette unless the user asks for a color change. Keep the dashboard actions compact, with search, tags, favorites, and Trash in the same toolbar. Reuse the [Skeleton component](src/renderer/src/components/ui/skeleton.tsx) when there is a genuine loading state.

## Preserve user data

- The vault index is `.notevault/vault.json` inside the selected vault. `vault-config.json` in Electron's user data stores the active location. Keep existing formats, paths, and the packaged app ID compatible across releases. Use a temporary or sample vault for verification.
- Use the existing queued saves and atomic file replacement. Test an upgrade or a vault move with a custom location and existing files when affected.
- External Word documents open as vault copies. **Replace original** requires explicit confirmation and checks the source revision before writing. Reopening refreshes a clean imported copy. When both the source and the vault copy have changed, preserve the edits in a separate copy and open the newer source. Keep external PowerPoint originals protected from the lossy export path.
- The DOCX editor preserves supported Word titles, code formatting and indentation, page setup, lists, table spans, and embedded or linked images. Web images keep their URLs unless explicitly embedded. Find and Replace edits visible text through editor transactions. Keep editor view access guarded during mounting, deletion, and file switching.
- **Restart to update** flushes pending drawing and vault saves, waits for external file writes, and keeps the app open when a save fails. Save pending vault settings before restarting.
- Window bounds, maximized state, active display, and detached document windows persist atomically in `window-state.json` (user data) with disconnected-monitor clamping back onto a visible display. Sidebar width and collapse state persist in `localStorage`.
- Tag views use the `tag:` view prefix (`tag:<normalized>`) so tags never collide with folder IDs or built-in views (`all`, `favorites`, `recent`, `trash`). All tag comparisons use `normalizeTag()` / `hasTag()` from `notes.ts`.
- Fault isolation uses `ErrorBoundary` around `<App />`, every editor tab (main and detached), and secondary panels, plus global renderer `error`/`unhandledrejection` handlers, main-process `crash-guard.ts` (`crash.log` + `safeHandle`), and JSON validation (`validateDocumentBody`) with a read-only raw preview so corrupt files are never overwritten.

## Verify locally

Use Node.js 24, the version used by the release workflow. On Windows PowerShell, use `npm.cmd` if the PowerShell script shim is blocked.

```sh
npm ci --legacy-peer-deps
npm test
npm run build
```

Use `npm run dev` for interactive checks. An app build, a packaged installer, and an installed-app upgrade are separate checks. Report which ones passed. The 143-test suite and production build were verified on the current checkout (release assets and update manifests were verified at v1.6.2). A live upgrade, multi-monitor disconnect test, and the appearance of an existing pinned Windows icon remain unverified.

## Commit and release

1. Inspect `git status --short --branch`, the relevant diff, and recent commits. Preserve the user's changes and stage only the files that belong in the commit. Check `git diff --cached --check` and review the staged diff.
2. Use a short commit subject that describes the change. A feature or fix branch is useful for organizing work. A normal push to `main` or a feature branch leaves the release workflow idle.
3. Follow the user's requested scope for commits, pushes, and publication. For an authorized release, set the same version in `package.json` and the root entries of `package-lock.json`. Use the next suitable version, such as a patch bump for a fix. Review the version diff, run the checks, commit, and push the release commit. Check the remote tag before creating it.
4. Push only the matching release tag. Pushing the tag starts **Release NoteVault** automatically and publishes after both platform jobs and asset checks succeed. For example, if the next release is 1.6.3:

   ```sh
   git tag -a v1.6.3 -m "NoteVault v1.6.3"
   git push origin refs/tags/v1.6.3
   ```

5. Follow the GitHub Actions run to completion. Verify the public release contains both installers, both manifests, and the Windows blockmap. Check that each manifest references the expected version, filename, and size. If an upload fails, the workflow can resume the draft. Use a new version for changes to an already published release.

Expected assets for a release version `X.Y.Z`:

- `notevault-desktop-X.Y.Z-setup.exe` and `notevault-desktop-X.Y.Z-setup.exe.blockmap`
- `notevault-desktop-X.Y.Z.AppImage`
- `latest.yml` and `latest-linux.yml`

For local packaging without uploading, use `npm run build:win -- --publish never` on Windows and `npm run build:linux -- AppImage --publish never` on Linux. GitHub Actions packages them separately and publishes them together. A restricted sandbox may need approval for Git metadata writes or GitHub network access. Use the configured Git remote and authenticated tooling when needed. Keep credentials out of repository files and tool output.

## Platform notes

- Windows taskbar grouping depends on the running app's AppUserModelID matching the NSIS shortcut identity. The current ID is `com.electron.app` to preserve upgrades for existing installations. Both Windows and Linux packaging use the NoteVault logo in `resources/icon.png`. Users may need to unpin and re-pin an old Windows shortcut to refresh its cached icon.
- Fedora users download the x64 AppImage. When normal launch fails and `--appimage-extract-and-run` works, ask for the terminal error before diagnosing FUSE. A custom `.desktop` entry can use that flag and an absolute `Icon=` path. Keep the local AppImage filename versionless when using a fixed launcher path, such as `~/.local/opt/NoteVault/NoteVault.AppImage`. The [README](README.md#add-the-icon-to-a-custom-fedora-launcher) has the icon command.
- Edge's “Not commonly downloaded” warning concerns SmartScreen reputation. The current release workflow produces unsigned Windows installers. A trusted, timestamped code signature can help build publisher reputation. Treat a warning that names a specific threat as a separate investigation.
