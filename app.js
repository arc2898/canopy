(function () {
  "use strict";

  const STORAGE_KEY = "canopy.dev-vaults.v1";
  const branchColors = ["#b6e388", "#9fd3c7", "#d9a8e8", "#e7bb78", "#83b4e8"];
  const noteColors = ["#28271d", "#29241c", "#22291f", "#24232a"];
  const state = loadState();
  let toastTimer;

  const vaultList = document.querySelector("#vault-list");
  const vaultName = document.querySelector("#active-vault-name");
  const branchTree = document.querySelector("#branch-tree");
  const inspector = document.querySelector("#inspector");
  const branchCount = document.querySelector("#branch-count");
  const importFile = document.querySelector("#import-file");
  const toast = document.querySelector("#toast");
  const vaultDialog = document.querySelector("#vault-dialog");
  const branchDialog = document.querySelector("#branch-dialog");
  const commitDialog = document.querySelector("#commit-dialog");

  function makeId() {
    return typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  function dateOffset(days) {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString();
  }

  function createStarterVault() {
    const mainId = makeId();
    const featureId = makeId();
    const experimentId = makeId();
    const commits = [
      { id: makeId(), branchId: mainId, title: "Lay the first stone", summary: "A new space for this project. Every idea starts somewhere.", author: "You", date: dateOffset(9), parentId: null, notes: [] },
      { id: makeId(), branchId: mainId, title: "Sketch the canopy", summary: "Thinking about how branches should feel: clear, connected, and easy to explore.", author: "You", date: dateOffset(7), parentId: null, notes: [] },
      { id: makeId(), branchId: mainId, title: "Give commits a home", summary: "A little context belongs beside the work, not lost in another tab.", author: "You", date: dateOffset(5), parentId: null, notes: [] },
      { id: makeId(), branchId: featureId, title: "Try a softer path", summary: "Exploring a gentler way to show where an idea came from.", author: "You", date: dateOffset(3), parentId: null, notes: [] },
      { id: makeId(), branchId: featureId, title: "Keep it portable", summary: "The vault should travel as a small file and never need an account.", author: "You", date: dateOffset(1), parentId: null, notes: [] },
      { id: makeId(), branchId: experimentId, title: "A note in the margin", summary: "Testing notes that stay attached to the exact moment they explain.", author: "You", date: dateOffset(2), parentId: null, notes: [] }
    ];
    commits[1].parentId = commits[0].id;
    commits[2].parentId = commits[1].id;
    commits[3].parentId = commits[1].id;
    commits[4].parentId = commits[3].id;
    commits[5].parentId = commits[2].id;
    commits[2].notes.push({ id: makeId(), text: "Remember to revisit the little details before calling this done.", color: 0, date: dateOffset(4) });
    commits[4].notes.push({ id: makeId(), text: "A vault should be as easy to carry as a notebook. JSON export keeps it yours.", color: 1, date: dateOffset(1) });

    return {
      id: makeId(),
      name: "field-notes",
      branches: [
        { id: mainId, name: "main", color: branchColors[0], headId: commits[2].id },
        { id: featureId, name: "sticky-notes", color: branchColors[1], headId: commits[4].id },
        { id: experimentId, name: "quiet-ideas", color: branchColors[2], headId: commits[5].id }
      ],
      commits
    };
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (isValidState(parsed)) return parsed;
      }
    } catch (error) {
      console.error("Could not load the saved vault:", error);
    }

    const vault = createStarterVault();
    return {
      activeVaultId: vault.id,
      selectedBranchId: vault.branches[0].id,
      selectedCommitId: vault.branches[0].headId,
      vaults: [vault]
    };
  }

  function isValidState(value) {
    return value && Array.isArray(value.vaults) && value.vaults.every((vault) =>
      vault && typeof vault.id === "string" && typeof vault.name === "string" &&
      Array.isArray(vault.branches) && Array.isArray(vault.commits)
    );
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error("Could not save the vault:", error);
      showToast("Couldn't save locally. Export a copy or free up browser storage.", true);
      return false;
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function activeVault() {
    return state.vaults.find((vault) => vault.id === state.activeVaultId) || null;
  }

  function getCommit(vault, id) {
    return vault.commits.find((commit) => commit.id === id) || null;
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Unknown date";
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(date);
  }

  function relativeDate(value) {
    const then = new Date(value).getTime();
    if (!Number.isFinite(then)) return "unknown";
    const days = Math.max(0, Math.floor((Date.now() - then) / 86400000));
    if (days === 0) return "today";
    if (days === 1) return "1d ago";
    if (days < 7) return `${days}d ago`;
    return formatDate(value);
  }

  function shortId(id) {
    return id.replace(/[^a-z0-9]/gi, "").slice(0, 7).toLowerCase();
  }

  function branchPath(vault, headId) {
    const path = [];
    const seen = new Set();
    let commit = getCommit(vault, headId);
    while (commit && !seen.has(commit.id)) {
      seen.add(commit.id);
      path.push(commit);
      commit = getCommit(vault, commit.parentId);
    }
    return path.reverse();
  }

  function render() {
    const vault = activeVault();
    renderVaults();
    if (!vault) {
      vaultName.textContent = "No vault";
      branchCount.textContent = "0";
      branchTree.innerHTML = '<div class="lane-empty">Create a vault to start planting ideas.</div>';
      inspector.innerHTML = '<div class="inspector-empty"><span>✳</span><strong>Your next idea starts here.</strong><p>Create a vault to give your work a place to grow.</p></div>';
      return;
    }

    vaultName.textContent = vault.name;
    branchCount.textContent = vault.branches.length;
    renderTree(vault);
    renderInspector(vault);
  }

  function renderVaults() {
    vaultList.innerHTML = state.vaults.map((vault) => `
      <button class="vault-link ${vault.id === state.activeVaultId ? "active" : ""}" type="button" data-action="select-vault" data-id="${escapeHtml(vault.id)}" ${vault.id === state.activeVaultId ? 'aria-current="page"' : ""}>
        <span class="vault-icon" aria-hidden="true">▱</span><span class="vault-name">${escapeHtml(vault.name)}</span>
      </button>
    `).join("");
  }

  function renderTree(vault) {
    if (!vault.branches.length) {
      branchTree.innerHTML = '<div class="lane-empty">No branches yet. Create one to start growing your history.</div>';
      return;
    }

    branchTree.innerHTML = vault.branches.map((branch, branchIndex) => {
      const path = branchPath(vault, branch.headId);
      const active = branch.id === state.selectedBranchId;
      const color = branchColors[branchIndex % branchColors.length];
      if (!path.length) {
        return `<div class="branch-lane" style="--branch-color:${color}"><div class="lane-name">${escapeHtml(branch.name)}</div><div class="lane-commits"><span class="lane-empty">No commits yet</span></div></div>`;
      }

      const nodes = path.map((commit, index) => {
        const isHead = index === path.length - 1;
        const selected = commit.id === state.selectedCommitId;
        const pins = commit.notes.slice(0, 3).map(() => '<span class="note-pin" aria-label="Has a sticky note">▰</span>').join("");
        return `
          <div class="commit-cell">
            <button class="commit-node ${isHead ? "head" : ""} ${selected ? "selected" : ""}" type="button" data-action="select-commit" data-id="${escapeHtml(commit.id)}" data-branch-id="${escapeHtml(branch.id)}" aria-label="Select commit: ${escapeHtml(commit.title)}" title="${escapeHtml(commit.title)}">
              ${isHead ? '<span class="leaf-label">leaf</span>' : ""}
            </button>
            ${pins}
            <span class="commit-title">${escapeHtml(commit.title)}</span>
            <span class="commit-hash">${escapeHtml(shortId(commit.id))}</span>
            <span class="commit-date">${escapeHtml(relativeDate(commit.date))}</span>
          </div>`;
      }).join("");

      return `
        <div class="branch-lane ${active ? "active" : ""}" style="--branch-color:${color}">
          <div class="lane-name"><span>${escapeHtml(branch.name)}</span>${active ? '<span class="lane-current">HERE</span>' : ""}</div>
          <div class="lane-commits" style="--commit-count:${path.length}">${nodes}</div>
        </div>`;
    }).join("");
  }

  function renderInspector(vault) {
    const commit = getCommit(vault, state.selectedCommitId);
    if (!commit) {
      inspector.innerHTML = '<div class="inspector-empty"><span>✳</span><strong>Pick a leaf.</strong><p>Select a commit in the canopy to see its details and leave a note.</p></div>';
      return;
    }

    const branch = vault.branches.find((item) => item.id === state.selectedBranchId) ||
      vault.branches.find((item) => item.headId === commit.id) || vault.branches[0];
    const colorIndex = Math.max(0, vault.branches.indexOf(branch));
    const notes = commit.notes.map((note) => `
      <article class="sticky-note" style="--note-color:${noteColors[note.color % noteColors.length]}">
        ${escapeHtml(note.text)}
        <time class="note-time">${escapeHtml(formatDate(note.date))}</time>
      </article>
    `).join("");

    inspector.innerHTML = `
      <div class="inspector-heading"><span>COMMIT DETAILS</span><i aria-hidden="true"></i></div>
      <section class="commit-detail">
        <div class="detail-branch" style="color:${branchColors[colorIndex % branchColors.length]}"><span class="detail-branch-dot"></span>${escapeHtml(branch ? branch.name : "detached")}</div>
        <h2>${escapeHtml(commit.title)}</h2>
        ${commit.summary ? `<p class="detail-summary">${escapeHtml(commit.summary)}</p>` : ""}
        <div class="commit-meta">
          <div class="meta-row"><span>Short id</span><strong>${escapeHtml(shortId(commit.id))}</strong></div>
          <div class="meta-row"><span>Author</span><strong>${escapeHtml(commit.author || "You")}</strong></div>
          <div class="meta-row"><span>Recorded</span><strong>${escapeHtml(formatDate(commit.date))}</strong></div>
          <div class="meta-row"><span>Parent</span><strong>${commit.parentId ? escapeHtml(shortId(commit.parentId)) : "root"}</strong></div>
        </div>
      </section>
      <section class="note-section">
        <div class="note-heading"><h3>Sticky notes</h3><span class="note-count">${commit.notes.length} ${commit.notes.length === 1 ? "note" : "notes"}</span></div>
        <div class="note-list">${notes || '<div class="empty-notes">Nothing pinned here yet. Leave a thought for the next time you visit.</div>'}</div>
        <form id="note-form" class="note-form">
          <textarea name="note" maxlength="280" placeholder="Pin a thought to this commit…" aria-label="Sticky note text" required></textarea>
          <button class="button button-secondary" type="submit">＋ Pin note</button>
        </form>
      </section>`;
  }

  function showToast(message, isError) {
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.toggle("error", Boolean(isError));
    toast.classList.add("visible");
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 3000);
  }

  function openVaultDialog() {
    document.querySelector("#vault-name").value = "";
    vaultDialog.showModal();
    document.querySelector("#vault-name").focus();
  }

  function createVault(name) {
    const id = makeId();
    const branchId = makeId();
    const initialCommit = {
      id: makeId(), branchId, title: "Start here", summary: "The first step in this vault.", author: "You",
      date: new Date().toISOString(), parentId: null, notes: []
    };
    const vault = {
      id, name, branches: [{ id: branchId, name: "main", color: branchColors[0], headId: initialCommit.id }],
      commits: [initialCommit]
    };
    state.vaults.push(vault);
    state.activeVaultId = id;
    state.selectedBranchId = branchId;
    state.selectedCommitId = initialCommit.id;
    if (saveState()) {
      render();
      showToast(`“${name}” is ready to grow.`);
    }
  }

  function openBranchDialog() {
    const vault = activeVault();
    if (!vault) return showToast("Create a vault before adding a branch.", true);
    const source = getCommit(vault, state.selectedCommitId);
    document.querySelector("#branch-dialog-copy").textContent = source
      ? `Branch from “${source.title}” on ${vault.branches.find((item) => item.id === state.selectedBranchId)?.name || "the current path"}.`
      : "Start a new branch from the current vault.";
    document.querySelector("#branch-name").value = "";
    branchDialog.showModal();
    document.querySelector("#branch-name").focus();
  }

  function createBranch(name) {
    const vault = activeVault();
    if (!vault) return;
    if (vault.branches.some((branch) => branch.name.toLowerCase() === name.toLowerCase())) {
      return showToast("That branch name is already in this vault.", true);
    }
    const branch = {
      id: makeId(),
      name,
      color: branchColors[vault.branches.length % branchColors.length],
      headId: getCommit(vault, state.selectedCommitId)?.id || null
    };
    vault.branches.push(branch);
    state.selectedBranchId = branch.id;
    if (saveState()) {
      render();
      showToast(`Branch “${name}” has taken root.`);
    }
  }

  function openCommitDialog() {
    const vault = activeVault();
    if (!vault) return showToast("Create a vault before recording a commit.", true);
    const branch = vault.branches.find((item) => item.id === state.selectedBranchId) || vault.branches[0];
    if (branch) state.selectedBranchId = branch.id;
    document.querySelector("#commit-dialog-copy").textContent = branch
      ? `Adding a commit to “${branch.name}”. It will extend the branch's latest leaf.`
      : "Create a branch before recording a commit.";
    document.querySelector("#commit-title").value = "";
    document.querySelector("#commit-summary").value = "";
    commitDialog.showModal();
    document.querySelector("#commit-title").focus();
  }

  function createCommit(title, summary) {
    const vault = activeVault();
    if (!vault) return;
    let branch = vault.branches.find((item) => item.id === state.selectedBranchId);
    if (!branch) {
      branch = { id: makeId(), name: "main", color: branchColors[0], headId: null };
      vault.branches.push(branch);
    }
    const parent = getCommit(vault, state.selectedCommitId);
    const commit = {
      id: makeId(), branchId: branch.id, title, summary, author: "You",
      date: new Date().toISOString(), parentId: branch.headId || parent?.id || null, notes: []
    };
    vault.commits.push(commit);
    branch.headId = commit.id;
    state.selectedBranchId = branch.id;
    state.selectedCommitId = commit.id;
    if (saveState()) {
      render();
      showToast("Commit recorded. A new leaf is growing.");
    }
  }

  function exportVault() {
    const vault = activeVault();
    if (!vault) return showToast("There is no vault to export.", true);
    const file = new Blob([JSON.stringify({ version: 1, vault }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${vault.name.replace(/[^a-z0-9-_]+/gi, "-").replace(/^-|-$/g, "") || "vault"}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Exported “${vault.name}” as a JSON file.`);
  }

  function importVault(file) {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      try {
        const payload = JSON.parse(String(reader.result));
        const vault = payload?.vault;
        if (!vault || typeof vault.id !== "string" || typeof vault.name !== "string" ||
            !Array.isArray(vault.branches) || !Array.isArray(vault.commits) ||
            !vault.branches.every((branch) => typeof branch.id === "string" && typeof branch.name === "string" && (branch.headId === null || typeof branch.headId === "string")) ||
            !vault.commits.every((commit) => typeof commit.id === "string" && typeof commit.title === "string" && Array.isArray(commit.notes))) {
          throw new Error("This file is not a valid Canopy vault export.");
        }
        const imported = structuredClone(vault);
        if (state.vaults.some((item) => item.id === imported.id)) imported.id = makeId();
        let name = imported.name;
        let suffix = 2;
        while (state.vaults.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
          name = `${imported.name} ${suffix++}`;
        }
        imported.name = name;
        state.vaults.push(imported);
        state.activeVaultId = imported.id;
        state.selectedBranchId = imported.branches[0]?.id || null;
        state.selectedCommitId = imported.branches[0]?.headId || imported.commits[0]?.id || null;
        if (saveState()) {
          render();
          showToast(`Imported “${name}” into this device.`);
        }
      } catch (error) {
        console.error("Could not import vault:", error);
        showToast(error.message || "Couldn't read that vault file.", true);
      } finally {
        importFile.value = "";
      }
    });
    reader.addEventListener("error", () => {
      importFile.value = "";
      showToast("Couldn't read that file.", true);
    });
    reader.readAsText(file);
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;

    if (action === "new-vault") openVaultDialog();
    if (action === "new-branch") openBranchDialog();
    if (action === "new-commit") openCommitDialog();
    if (action === "export") exportVault();
    if (action === "import") importFile.click();
    if (action === "close-dialog") document.querySelector(`#${button.dataset.dialog}`)?.close();
    if (action === "select-vault") {
      const vault = state.vaults.find((item) => item.id === button.dataset.id);
      if (!vault) return;
      state.activeVaultId = vault.id;
      state.selectedBranchId = vault.branches[0]?.id || null;
      state.selectedCommitId = vault.branches[0]?.headId || vault.commits[0]?.id || null;
      saveState();
      render();
    }
    if (action === "select-commit") {
      state.selectedCommitId = button.dataset.id;
      state.selectedBranchId = button.dataset.branchId;
      render();
    }
  });

  document.querySelector("#vault-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const name = new FormData(form).get("name").trim();
    if (state.vaults.some((vault) => vault.name.toLowerCase() === name.toLowerCase())) {
      return showToast("A vault with that name already exists.", true);
    }
    vaultDialog.close();
    createVault(name);
  });

  document.querySelector("#branch-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const name = new FormData(form).get("name").trim();
    if (!name) return;
    branchDialog.close();
    createBranch(name);
  });

  document.querySelector("#commit-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const values = new FormData(form);
    const title = values.get("title").trim();
    if (!title) return;
    commitDialog.close();
    createCommit(title, values.get("summary").trim());
  });

  inspector.addEventListener("submit", (event) => {
    if (event.target.id !== "note-form") return;
    event.preventDefault();
    const vault = activeVault();
    const commit = vault && getCommit(vault, state.selectedCommitId);
    const text = new FormData(event.target).get("note").trim();
    if (!commit || !text) return;
    commit.notes.push({ id: makeId(), text, color: commit.notes.length % noteColors.length, date: new Date().toISOString() });
    if (saveState()) {
      render();
      showToast("Sticky note pinned to this commit.");
      inspector.querySelector("textarea")?.focus();
    }
  });

  importFile.addEventListener("change", () => {
    const file = importFile.files?.[0];
    if (file) importVault(file);
  });

  render();
})();
