# Canopy — Dev Vault

Canopy is a small, local-first space for keeping a visual history of project ideas. Branches are shown as paths, commits as leaves, and sticky notes stay attached to the commit they explain. It works without a GitHub account, sign-in, or a server.

## Run it

Open `index.html` in a recent browser. The app has no build step or package dependencies.

## Use it

- Create vaults, branches, and commits from the toolbar.
- Select any commit to review its title, summary, parent, and notes.
- Pin notes to a commit; they appear both in the inspector and on the branch canopy.
- Import and export a vault as JSON to make a portable backup or move it between browsers.

Vault data is stored in this browser's local storage. Clearing browser data removes local vaults, so export a JSON backup if you want a portable copy. The initial vault is sample content.

## Current scope

This MVP stores its own visual commit records; it does not inspect, change, or run Git repositories, and it does not sync vaults between devices. It is a private visual notebook for Git-shaped project history, not a replacement Git client.
