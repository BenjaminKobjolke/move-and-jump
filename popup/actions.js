// Handles popup selection, command activation, and folder actions.
import { commandResult, error, input, state } from "./state.js";
import { clampZoom } from "../lib/options.js";
import { resizePane } from "../lib/pane.js";
import { ATTACHMENT_ACTION, attachmentAction } from "../lib/attachments.js";
import { deleteEmptyTodoFolders } from "../lib/todoFolders.js";
import { renamableFolder } from "../lib/renameFolder.js";
import { completeTagEntry, showInput } from "./completion.js";
import { render } from "./render.js";
import { applyFilter, toggleFilterField } from "./filter.js";
import { applyScope } from "./load.js";
import { highlight } from "./rows.js";
import { applyZoom, hide, updatePlacement } from "./window.js";

/** Handle the active entry: folders close after selection; commands stay open. */
export async function activate(entry) {
  if (!entry) return;
  if (entry.type === "column") {
    // Keep the filter and highlight on the toggled column for quick navigation.
    const keepIndex = state.activeIndex;
    state.columnState = await messenger.columns.toggle(state.tabId ?? -1, entry.id).catch(() => state.columnState);
    render(input.value);
    state.activeIndex = Math.min(keepIndex, Math.max(state.visible.length - 1, 0));
    highlight();
    updatePlacement();
    input.focus();
    return;
  }
  if (entry.type === "tag") {
    completeTagEntry(entry);
    return;
  }
  if (entry.type === "link") {
    try {
      await messenger.windows.openDefaultBrowser(entry.url);
    } catch (openError) {
      console.error("Move and Jump: opening link failed", openError);
      error.hidden = false;
      return;
    }
    hide();
    return;
  }
  if (entry.type === "attachment") {
    try {
      await messenger.messages.openAttachment(
        state.attachmentState.messageId,
        entry.partName,
        state.tabId,
      );
    } catch (openError) {
      console.error("Move and Jump: opening attachment failed", openError);
      error.hidden = false;
      return;
    }
    hide();
    return;
  }
  if (entry.type === "identity") {
    try {
      await messenger.compose.setComposeDetails(state.tabId, { identityId: entry.identityId });
    } catch {
      error.hidden = false;
      return;
    }
    hide();
    return;
  }
  if (entry.type === "account") {
    // Reuse folder selection so recents, weights, and errors stay consistent.
    // ponytail: a unified folder id gets recorded in recentFolders too, where
    // applyScope()'s lookup drops it — it costs one recents slot and renders
    // nothing. Plumb a skip-recording flag through background.js if that ever
    // becomes visible.
    await select("jump", entry.folder);
    if (entry.unread) {
      // After the jump: switching folders clears the quick filter bar, so
      // setting it first would lose it. `show` reveals the bar, so the filter
      // is visible and can be cleared Thunderbird's own way.
      messenger.mailTabs.setQuickFilter(state.tabId, { unread: true, show: true }).catch(() => {});
    }
    return;
  }
  if (entry.type === "command") {
    if (entry.enabled === false) return;
    // navigate-top uses the message-action background round-trip too.
    if (entry.command.messageAction || entry.command.name === "navigate-top") {
      runMessageAction(entry.command.name);
      return;
    }
    switch (entry.command.name) {
      case "zoom": {
        const valid = entry.arg !== "" && !Number.isNaN(Number(entry.arg));
        if (!valid) {
          // No value yet: prefill "/zoom <current>" and preselect the number
          // so the user can overtype and Enter through the valid path below.
          prefillArg("zoom", state.options.zoom || 100);
          return;
        }
        state.options.zoom = clampZoom(entry.arg);
        applyZoom();
        break;
      }
      case "filter":
        if (!entry.arg) {
          // No query yet ("/fil", "/filter"): clear any active filter and
          // complete the input so the next keystroke starts the query.
          // Hiding here would dismiss the popup mid-word.
          applyFilter("");
          showInput("/filter ");
          return;
        }
        // Already applied live while typing; re-apply for the click path, then
        // get out of the way so the filtered list is state.visible. The filter stays
        // on the tab (clear it with a bare "/filter", or Thunderbird's own bar).
        applyFilter(entry.arg);
        hide();
        return;
      case "body":
        await toggleFilterField("filterBody");
        break;
      case "recipients":
        await toggleFilterField("filterRecipients");
        break;
      case "fuzzy":
        state.options.fuzzySearch = !state.options.fuzzySearch;
        break;
      case "sensitive":
        state.options.caseSensitiveSearch = !state.options.caseSensitiveSearch;
        break;
      case "all":
        state.options.searchAllAccounts = !state.options.searchAllAccounts;
        applyScope();
        break;
      case "columns":
        // Complete the name; render() then lists the columns themselves.
        showInput("/columns ");
        return;
      case "go":
        // Complete the name; render() then lists the accounts themselves.
        showInput("/go ");
        return;
      case "links":
        showInput("/links ");
        return;
      case "open-attachments":
        if (attachmentAction(state.attachmentState.attachments.length) === ATTACHMENT_ACTION.OPEN) {
          await activate({
            type: "attachment",
            partName: state.attachmentState.attachments[0].partName,
          });
          return;
        }
        showInput("/open-attachments ");
        return;
      case "from":
        showInput("/from ");
        return;
      case "delete-empty-todos": {
        showRunning("delete-empty-todos");
        let result;
        try {
          result = await deleteEmptyTodoFolders(messenger.runtime);
        } finally {
          endRunning();
        }
        input.value = "";
        render("");
        commandResult.textContent = messenger.i18n.getMessage(
          result.messageKey,
          result.substitutions,
        );
        commandResult.hidden = false;
        return;
      }
      case "pane": {
        let ok = false;
        try {
          const paneApi = messenger.pane ?? null;
          ok = await resizePane(paneApi, state.tabId ?? -1, entry.arg);
        } catch (resizeError) {
          console.error("Move and Jump: resizing pane failed", resizeError);
        }
        if (ok) {
          hide();
        } else {
          input.value = "";
          commandResult.textContent = messenger.i18n.getMessage("commandPaneUnavailable");
          commandResult.hidden = false;
        }
        return;
      }
      case "rename-folder": {
        const folder = renamableFolder(state.activeTab);
        if (!folder) return;
        if (!entry.arg) {
          prefillArg("rename-folder", folder.name);
          return;
        }
        let failure = null;
        try {
          const response = await messenger.runtime.sendMessage({
            type: "rename-folder",
            folderId: folder.id,
            name: entry.arg,
            tabId: state.tabId,
          });
          if (response?.ok !== true) failure = response?.error ?? "";
        } catch (renameError) {
          console.error("Move and Jump: renaming folder failed", renameError);
          failure = String(renameError);
        }
        if (failure === null) {
          hide();
        } else {
          input.value = "";
          commandResult.textContent = messenger.i18n.getMessage("commandRenameFolderError", [failure]);
          commandResult.hidden = false;
        }
        return;
      }
    }
    await messenger.storage.local.set({ options: state.options });
    showInput("");
    return;
  }
  select(state.mode, entry.folder);
}

/** Show which slow slash command is running and prevent another activation. */
function showRunning(name) {
  commandResult.textContent = messenger.i18n.getMessage("commandRunning", [name]);
  commandResult.hidden = false;
  input.disabled = true;
}

/** Restore the popup input after a command leaves the window open. */
function endRunning() {
  input.disabled = false;
  input.focus();
}

/** Put "/<name> <value>" in the input with the value selected, ready to overtype. */
function prefillArg(name, value) {
  input.value = `/${name} ${value}`;
  render(input.value);
  input.setSelectionRange(name.length + 2, input.value.length);
  input.focus();
}

/**
 * Run a message command (/copy-name, /reply, …) in background.js — the same
 * code the keyboard commands use — then hide, or show the error row.
 */
async function runMessageAction(action) {
  error.hidden = true;
  state.hiding = true;
  showRunning(action);
  try {
    const response = await messenger.runtime.sendMessage({ type: "message-action", action, tabId: state.tabId });
    if (response?.ok === false) throw new Error(response.error);
  } catch (actionError) {
    console.error("Move and Jump: message action failed", actionError);
    state.hiding = false;
    error.hidden = false;
    endRunning();
    commandResult.hidden = true;
    return;
  }
  hide();
}

export async function select(actionMode, folder) {
  if (!folder) {
    console.error("Move and Jump: select() called with no folder", {
      activeIndex: state.activeIndex,
      visibleCount: state.visible.length,
    });
    return;
  }
  error.hidden = true;
  state.hiding = true;
  try {
    const response = await messenger.runtime.sendMessage({
      type: "select",
      mode: actionMode,
      folderId: folder.id,
      tabId: state.tabId,
      query: input.value,
    });
    if (response?.ok === false) throw new Error(response.error);
  } catch (sendError) {
    console.error("Move and Jump: select failed", sendError);
    state.hiding = false;
    error.hidden = false;
    return;
  }
  hide();
}
