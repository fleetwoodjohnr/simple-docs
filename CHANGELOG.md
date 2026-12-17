# Changelog

## 0.4.2 — 2026-12-16

### Added
- Open Home → Line spacing → Line Spacing Options… to set a line spacing multiple, an exact point value, or a minimum point value. Exact and minimum spacing are preserved in DOCX and ODT and carried through to PDF export.

### Fixed
- Spacing fields let you finish typing a value before applying it. Repeated spacing changes keep the text selected, so Delete and Backspace remove the intended text.

## 0.3.1 — 2026-12-13

### Changed
- The README documents Save a Copy to Simple Vault. The app itself is unchanged.

## 0.3.0 — 2026-12-11

### Added
- File → Save a Copy to Simple Vault: saves the document, then hands it to Simple Vault, which adds it to a vault (unlocking it first if it is locked). The file on disk stays where it is.

## 0.2.1 — 2026-11-06

### Fixed
- Closing edited documents now shows the save prompt instead of leaving a blank window. Save, Don't save and Cancel work for multiple documents.
- Closing the last window fully quits Simple Docs on Windows, macOS and Linux.
- Bold, italic and bold-italic text use the correct installed font faces, including Windows fonts, with bundled offline fallbacks.
- Repeated close requests and save clicks no longer start overlapping close operations.

### Installer verification
- Added visible bold/italic/underline and normal shutdown regression checks, plus Windows NSIS installation and upgrade checks from 0.2.0.
- Release publication verifies updater file sizes and SHA-512 checksums before making downloads available.

**Updating:** Save your documents before choosing Install and Restart. If 0.2.0 already shows a blank window, end its process, reopen it and restore any offered recovery documents, then save them. You can also install this release from the [downloads page](https://github.com/fleetwoodjohnr/simple-docs/releases/latest). Version 0.1.0 and unsigned macOS installations require a manual install. Existing settings and documents are retained.

## 0.2.0 — 2026-10-28

Coming from 0.1.0? Download and install this version by hand once ([how](https://github.com/fleetwoodjohnr/simple-docs#download-and-install)). From now on, Simple Docs offers new versions itself.

- **File previews.** Saved DOCX and ODT files carry a picture of page 1, so the desktop, file managers, Finder and Word show the page instead of a generic icon.
- **Updates from GitHub.** Simple Docs checks once a day whether a newer version has been released (Settings → Updates turns this off; *Check now* works any time). Nothing downloads until you click Install; the download is checked against the release's checksum, and Restart installs it. On Linux the rpm or deb update asks for your admin password. On macOS the download page opens instead, because unsigned apps can't update themselves.
- **New application icon.** A white page with a text cursor on an indigo tile, drawn to Apple's icon grid on macOS. The title bar logo matches it.
- **Word charts and shapes.** Charts and shapes are saved to DOCX as native Word charts (with their data in an embedded workbook, so Word's *Edit Data* works) and native Word shapes, not pictures. Charts and plainly coloured shapes in Word and LibreOffice files open as editable drawings, and go back unchanged unless edited.
- **Mail merge.** The recipient list is saved with the document (DOCX) and can be removed from the ribbon.
- **PDF.**
  - Rotated pages get a text layer: select, highlight, underline, strike and edit text there. New text, signatures and OCR text are placed upright.
  - Form fields created in Simple Docs now show their values in other PDF viewers.
- **Packages and CI.**
  - deb and rpm packages, with every library they need declared (checked by installing into clean Ubuntu 22.04/24.04 and Fedora 44).
  - A GitHub Actions workflow builds and tests Windows, macOS and Linux installers and drafts releases, with the files the in-app updater reads. Installers are unsigned.
- **Fixes.**
  - Re-saving a DOCX written by Simple Docs produced duplicate relationship ids, which Word reports as a damaged file.
  - Replaced images and charts are no longer carried along on every save.
  - Markdown import kept SVG images as text.
  - ODT and Markdown exports turned charts into pictures without a warning.
  - CSV header detection miscounted delimiters inside quotes.
  - A menu item chosen very quickly after the menu opened could leave the menu stuck, swallowing the next key or click.
  - Update errors are short and readable, with a link to the download page, instead of the raw server response.

## 0.1.0 — 2026-10-27

The first complete build. What works, what is partial, and how it was tested: [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md). What each file format keeps: [COMPATIBILITY.md](COMPATIBILITY.md).

- **Editor.** Real pagination (the PDF has the same pages as the editor), Word-style formatting, styles, lists, tables, images, headers and footers, footnotes and endnotes, table of contents, find and replace, offline spelling, comments, tracked changes.
- **Formats.**
  - Own DOCX and ODT engines with passthrough of unsupported content.
  - Markdown, with a source view.
  - HTML and text.
  - RTF and DOC through an optional LibreOffice.
  - PDF export.
- **PDF workspace.**
  - Annotations and real editing of existing text.
  - True redaction.
  - Forms, page operations and OCR.
  - Password-protected files.
- **Professional features.**
  - Writing tools: citations and bibliography (APA, MLA, Chicago), equations (Word-compatible), charts and shapes, cover pages.
  - Review: compare documents, version history, restrict editing, accessibility checker.
  - Mail merge.
  - An optional AI writing assistant (off by default, consent per request).
- **Quality and safety.**
  - Atomic saves.
  - AutoSave and crash recovery, including after a renderer crash.
  - Strict Content-Security-Policy.
  - WCAG 2.2 AA checks (axe) on the main screens.
  - A compatibility regression corpus.
  - A Linux AppImage tested end to end.
