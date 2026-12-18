<div align="center">
<img src="https://github.com/arc2898/canopy/vault.png" alt="FT-music App Icon" wi="128" height="128" />

# Canopy


### A local-first visual vault for Git-shaped work

![Platform](https://img.shields.io/badge/Platform-Browser-7EA66A)
![Storage](https://img.shields.io/badge/Storage-Local--first-567A55)
![Account](https://img.shields.io/badge/Account-Not%20required-8A9B70)

Branches grow like paths. Commits become leaves. Sticky notes keep the context close.

</div>

## Overview

Canopy is a small, private workspace for keeping a visual history of project ideas. Organize work into vaults, explore branches as a canopy, and pin notes to the commits they explain.

No GitHub account, sign-in, or Canopy server is required. Vault data stays in your browser and can be exported as a JSON file.

> **Scope:** Canopy currently stores its own visual commit records. It does not read, create, or modify Git repositories, and it does not sync data between devices. It is a visual project notebook, not a replacement Git client.

## Key features

1. **Private vaults**
   - Create separate spaces for projects, experiments, or ideas.
   - Keep vaults on this device without creating an account.

2. **Visual branch canopy**
   - Explore branch history as connected paths.
   - See commits as leaves and identify each branch's latest commit.
   - Select a commit to inspect its title, summary, parent, and date.

3. **Sticky notes**
   - Attach a note to the commit it describes.
   - See pinned notes in the commit inspector and on the branch view.

4. **Portable vault files**
   - Export a vault to JSON for backup or transfer.
   - Import an exported vault into another browser.

## Project information

| Property | Details |
| --- | --- |
| Project | Canopy — Dev Vault |
| Application type | Static browser app |
| Authentication | Not required |
| Storage | Browser local storage |
| Build system | None |
| Dependencies | None |
| Git integration | Not included in this MVP |

## How Canopy works

### Vaults

A vault is a named space containing branches and visual commit records. Create one for a project or a separate line of thought.

### Branches and commits

Each branch points to its latest commit. New commits extend that branch's latest leaf; a new branch can start from the selected commit. Shared history appears on each branch that descends from it.

### Sticky notes

Notes belong to individual commits, so a reminder or bit of context stays beside the moment it refers to.

## Run from source

Canopy has no build step or package dependencies. From a recent browser, open `index.html`.

Alternatively, start a local static server from the project directory:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Use it

1. Create a vault from the sidebar.
2. Add a branch or record a commit from the toolbar.
3. Select a commit in the canopy to review it or pin a sticky note.
4. Use the import and export buttons to move or back up a vault.

The initial vault is sample content to demonstrate branches, commits, and notes.

## Privacy and data

Vaults are saved in the current browser's local storage. Canopy does not send vault data to a server. Browser storage is tied to the browser and device; clearing that data can remove your vaults. Export a JSON backup if you want to keep a portable copy.

An exported vault contains the visual records and notes you created. Treat the JSON file as private if its contents are sensitive.

## Project files

| File | Purpose |
| --- | --- |
| `index.html` | Application structure and dialogs |
| `styles.css` | Responsive visual design |
| `app.js` | Vault storage and interactions |
| `README.md` | Project overview and usage |
