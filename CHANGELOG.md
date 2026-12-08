# Changelog

All notable changes to this project are documented here. Versions
follow [semantic versioning](https://semver.org/) — see
[ARCHITECTURE.md](ARCHITECTURE.md#versioning) for the project's policy.

## [Unreleased]

### Added

- Merged upstream 1.3.0 and 1.3.1 (see those entries below): fading usage
  weights, per-folder ranking reset (⤓ button or Shift+Delete), and the
  toolbar button label `Move and Jump (folder)`, shortened in the middle and
  restored at startup. Multi-word search stays behind the *Fuzzy search*
  option.
- `/rename-folder <name>` renames the folder displayed in the mail tab and keeps
  its recents and ranking. Adds the `accountsFolders` permission. See
  [docs/COMMANDS.md](docs/COMMANDS.md#renaming-the-current-folder).
- `/pane` sets or adjusts the message-list width in Thunderbird's vertical
  layout. The `pane-grow` and `pane-shrink` keyboard commands step by 10% and
  have no default key. See [docs/COMMANDS.md](docs/COMMANDS.md#setting-the-message-list-width-with-pane).
- `/delete-empty-todos` asks Manage ToDo Folders to remove empty numbered ToDo
  folders and reports the result in the popup. A keyboard shortcut with no
  default key opens the command ready to run. See
  [docs/COMMANDS.md](docs/COMMANDS.md#deleting-empty-todo-folders).
- The popup now shows “Running /<command>…” while slow commands such as
  `/save-attachments` and `/delete-empty-todos` work.
- `/filter` understands `tag:<name>` terms (e.g. `/filter tag:todo invoice`) and
  suggests the profile's tags while one is typed. Adds the `messagesTagsList`
  permission. See
  [docs/FILTER_EMAILS.md](docs/FILTER_EMAILS.md#tags-tag).
- New `open-attachments` keyboard command and `/open-attachments` palette
  command: open a lone attachment directly, or filter and choose one from a
  keyboard-operated list when the message has several.
- New `/from [text]` slash command in compose windows: list sender identities,
  filter by name/email/label, and switch the From identity from the keyboard.
- Sender-aware move suggestions: remember up to three recent destinations per
  sender, put them first in the move popup and preselect the latest one. The
  options page can turn the feature off. See
  [docs/settings/SENDER_SUGGESTIONS.md](docs/settings/SENDER_SUGGESTIONS.md).
- Sender move history is forgotten after a year without a move from that sender.
- Slash commands match fuzzily when no name starts with what you typed: `/top`
  finds `/navigate-top`. See [docs/COMMANDS.md](docs/COMMANDS.md).

### Fixed

- Closing the last mail window no longer leaves Thunderbird running in the background because of the minimized search window.

## [1.5.1] - 2026-10-20

### Added

- **Actions on the displayed message**, as five new commands with no default
  key (bind them on the options page, single keys included):
  *Copy sender name*, *Copy sender email*, *Copy subject*, *Write to sender*
  and *Open link*.
- **Message slash commands**: `/copy-name`, `/copy-email`, `/copy-subject`,
  `/save-attachments`, `/write`,
  `/reply`, `/reply-all`, acting on the displayed message.
- **`/navigate-top`** (and a `navigate-top` command, no default key): go to
  the top of the message list, or of the compose body in a compose window.
- **`/links` slash command**: lists the displayed message's links; Enter opens
  the selected one in the default browser. *Open link* opens the popup on it.
- **Save attachments** command / `/save-attachments`: saves every attachment
  of the displayed message straight into the Downloads folder (duplicate names
  get a number).
- New permissions: `compose` (for *Write to sender*), `clipboardWrite` (the
  copy commands run without a popup) and `downloads` (*Save attachments*). Thunderbird asks to approve them on
  update.

## [1.5.0] - 2026-09-07

### Added

- **Single-key shortcuts.** Every command can now also be bound to a bare
  key — plain `s`, `g`, `Shift+G` — the way Nostalgy did it, set on the
  options page in a new *Single key* column. This is a second, independent
  binding: it sits alongside the normal shortcut rather than replacing it.
  Thunderbird's `commands` API rejects any shortcut whose only modifier is
  Shift or that has none at all, so this is backed by a new **WebExtension
  Experiment** (`experiments/keys/`), which listens for the keystroke in the
  mail window itself.

  A single key stays quiet while you are typing in a text field (including
  the quick filter), and takes precedence over Thunderbird's own binding for
  the same letter — the options page warns which one it is shadowing, since
  several plain letters are already taken (`s` is *mark as flagged*). It does
  not fire while the focus is inside a displayed message's text, and, like
  any Experiment, it depends on Thunderbird internals: if a future release
  breaks it the column reads *unavailable* and the modifier shortcuts carry
  on unaffected. See
  [ARCHITECTURE.md](ARCHITECTURE.md#single-key-shortcuts) for why the
  obvious XUL `<key>` implementation had to be abandoned.

- New `/go [account]` slash command: jump straight to an account's inbox.
  `/go` on its own lists the accounts; typing narrows them by name.
  See [docs/COMMANDS.md](docs/COMMANDS.md).

- New **Recreate the search window each time** option: the search window is
  destroyed on dismissal and built fresh on the next trigger, instead of being
  kept alive and minimized between uses, so it leaves no lingering taskbar
  entry. Default off. See
  [docs/settings/RECREATE_WINDOW.md](docs/settings/RECREATE_WINDOW.md).

- New `/columns [name]` slash command: show or hide the columns of the message
  list (Date, Sender, Size, …) from the popup. `/columns` lists every column
  with its ON/OFF state; Enter toggles one and the popup stays open, so several
  can be flipped in a row. Thunderbird's stable WebExtension API has no column
  control, so this one command is backed by a **WebExtension Experiment**
  (`experiments/columns/`); the state is persisted by Thunderbird itself.
  See [docs/COMMANDS.md](docs/COMMANDS.md#toggling-columns).

- New `/filter <query>` slash command: filters the **message list** of the
  folder already displayed in the mail tab, live as you type, instead of
  searching folders. It drives Thunderbird's own Quick Filter, so terms are
  ANDed and each matches the sender (display name included) or the subject.
  `/body` and `/recipients` toggle two more fields into the search — or
  **Ctrl+B** / **Ctrl+R** while typing a query, which keeps the query and
  re-filters at once. A bare `/filter` clears it. See [docs/FILTER_EMAILS.md](docs/FILTER_EMAILS.md).

- Clearing the message filter (a bare `/filter`) now also hides Thunderbird's
  Quick Filter bar, instead of leaving an emptied bar occupying a row of the
  mail tab. The bar stays visible while a query is active.

- While the popup is in `/filter` mode it now strips down to just the input and
  the field-hint row — heading, buttons and the command row hidden, narrower and
  much shorter window — and moves to the **bottom-right corner of the Thunderbird window**,
  so the message list it is filtering stays visible as you type. It
  returns to the centered, full-height layout when the input leaves filter
  mode. Requires *Center on parent window*.

### Fixed

- Fit-to-content measured the window height with `<html>` still at
  `height: 100%`, so `documentElement.scrollHeight` never fell below the
  current viewport — the window could only ever grow, never shrink. Both
  `<html>` and `<body>` are now unclamped while measuring, which is what lets
  the `/filter` corner window shrink to its two rows.

- The options page rewrote the whole options object from its own six
  controls, which would have discarded settings it has no checkbox for
  (`/body`, `/recipients`). It now merges over what is stored.

- Pressing a search shortcut while the search window was already open
  could open a **second** window instead of focusing the existing one.
  The window is tracked in memory, but the background is a
  non-persistent MV3 event page that Gecko suspends after a short idle,
  wiping that state while the window stayed open — the next shortcut
  then created a duplicate. The background now recovers the open window
  by scanning live windows for it before deciding to create a new one.

## [1.3.1] - 2026-11-05

### Changed

- The toolbar button now reads "Move and Jump (folder)" instead of
  "Move and Jump — Last: folder", and long folder paths are shortened
  in the middle (e.g. `science/…/2026/2026-10 DGfN Leipzig`) so that
  the folder's own name stays visible instead of being cut off at the
  end of the button.

### Fixed

- The toolbar button shows the last-used folder again right after
  Thunderbird starts or the add-on is updated, instead of only after
  the first move or jump.

- The "move to last folder" and "jump to last folder" shortcuts
  (<kbd>Ctrl</kbd><kbd>Alt</kbd><kbd>N</kbd> /
  <kbd>Ctrl</kbd><kbd>Alt</kbd><kbd>H</kbd>) could open the search box
  instead of acting on the last folder when the add-on's background
  script had been idle and was just being woken up.

## [1.3.0] - 2026-10-20

### Added

- Search queries can have several words, separated by spaces, in any
  order: a folder matches only if every word matches it, so each word
  narrows the list (e.g. `f lei` finds "2026-10 DGfN Leipzig" but not
  "2026-12 DTG Leipzig"). Words can also match a parent folder or the
  account name; folders whose own name contains all the words are
  listed first. Every word is highlighted in the results.

- A folder's search ranking can now be reset: highlight it in the
  search results and click the ⤓ icon at the end of the row, or press
  Shift+Delete. This forgets how often the folder has been used, so a
  once-busy folder (e.g. a past event's) stops outranking a newer one
  that matches the same search text.

### Changed

- Usage history now fades over time: a use counts half as much
  after 30 days, a quarter after 60, and so on, so folders you no
  longer use gradually stop outranking the ones you use now. Existing
  history is kept and treated as dating from when it was first
  recorded (1.1.0, August 2026).

## [1.2.0] - 2026-08-06

### Added

- Search ranking now also considers *what you typed*, not just
  overall usage: a folder you've previously picked after typing
  similar text now ranks ahead of your other folders for that same
  text, even if another folder is more-used overall. Falls back to
  overall usage frequency, then alphabetical, when there's no
  query-specific history yet.
- The options page now explains how search results are ranked.

## [1.1.0] - 2026-08-01

### Added

- Search results now sort by usage frequency: each time a folder is
  used for a move or jump, its weight goes up by 1, and the next
  time a search matches it, that weight is now the primary sort key
  (ties broken alphabetically) — frequently-used folders bubble to
  the top. Applies to typed-search results only; the empty-query
  recent-folders list is unchanged (still recency-based).
- The part of each result matching the typed search term is now
  highlighted (bold, accent-colored) in the results list.

## [1.0.0] - 2026-07-29

First stable release. No functional changes from 0.2.4 — the add-on
has been used in production, exercised through a real debugging cycle
(see the entries below), and reviewed; this release just adds a
public home for the project.

### Added

- `homepage_url` in the manifest, linking to
  [github.com/bovender/move-and-jump](https://github.com/bovender/move-and-jump)
  (now public), shown in Thunderbird's Add-ons Manager detail view.

## [0.2.4] - 2026-07-28

### Fixed

- The search window's fixed height could clip the recent-folders list
  (e.g. showing only 9 of 10 entries), and by how much depended on the
  viewer's font size, DPI, and OS text-scale settings, since the old
  height was a hardcoded pixel guess. The window now measures its own
  rendered content once after the initial view loads and resizes to
  fit, which works the same way regardless of environment because it's
  based on actual measurements rather than an assumed number.

## [0.2.3] - 2026-07-28

### Fixed

- Folder names with non-ASCII characters (e.g. umlauts) on IMAP
  accounts displayed as garbled text like `M&APw-nchen` instead of
  `München` — Thunderbird's `folders` API returns raw, undecoded IMAP
  "modified UTF-7" for such names. Added a decoder (`lib/imapUtf7.js`)
  applied wherever folder names are displayed or searched.

## [0.2.2] - 2026-07-28

### Fixed

- Move/jump failures are no longer silent: `background.js` now
  reports success/failure back to the search window, which shows an
  inline error message and stays open on failure instead of closing
  regardless of outcome.
- A rejected `mailTabs.get(tabId)` call (e.g. if the target tab closed
  at just the wrong moment) no longer takes down the whole popup
  initialization — it now falls back to unscoped folder search.
- The search window's title was the only hardcoded-English string in
  the UI; now routed through i18n like everything else.
- Typo fix in README.md ("developement" → "development").

## [0.2.1] - 2026-07-28

### Changed

- Search window widened from 420×420 to 560×440 to show more of
  nested folder paths, especially with the new account-name prefix.
- The options page now follows the system/Thunderbird dark theme
  instead of always rendering black-on-white.

## [0.2.0] - 2026-07-28

### Added

- Folders whose name exists in more than one account are now prefixed
  with the account name (e.g. `Work: Inbox`) wherever that's
  ambiguous, and the account name is also searchable.
- The search window always shows explicit **Move**, **Jump**, and
  **Cancel** buttons, regardless of which mode it was opened in — the
  one matching the window's mode is the default (what Enter does);
  the other lets you act differently on the highlighted folder.
- The options page now opens with a short explanation of the add-on
  and a live table of the current keyboard shortcuts (reflecting any
  rebinding you've done, not just the shipped defaults).

## [0.1.6] - 2026-07-28

### Fixed

- Keyboard shortcuts opened the search window but couldn't actually
  move or jump: `commands.onCommand` hands the active tab directly to
  its listener, same as `action.onClicked` (fixed in 0.1.3) — the
  keyboard path just hadn't been fixed the same way yet.

## [0.1.5] - 2026-07-28

### Changed

- Default shortcuts changed after real-world conflicts: `Ctrl+Shift+S`
  collided with something outside Thunderbird, and `Ctrl+Shift+G` is
  already a built-in Thunderbird shortcut.
  `move-search`/`move-last`/`jump-search`/`jump-last` are now
  `Ctrl+Shift+N` / `Ctrl+Alt+N` / `Ctrl+Shift+H` / `Ctrl+Alt+H`.

## [0.1.4] - 2026-07-28

### Fixed

- Selecting a folder with Enter (default top MRU entry, or after
  arrow-key navigation) silently did nothing: the window's own
  dismiss-on-blur handler was racing the in-flight move/jump message
  and closing the window before it completed.

## [0.1.3] - 2026-07-28

### Fixed

- Opening the search window via the toolbar button and picking a
  folder didn't move the message: `action.onClicked`'s listener wasn't
  using the tab it's handed directly, and fell back to a tab lookup
  that didn't reliably resolve from that callback.

## [0.1.2] - 2026-07-28

### Changed

- Replaced the toolbar action-popup panel with a real top-level popup
  window (`windows.create`). The panel wasn't reliably taking keyboard
  focus on Linux — the input would show a blinking caret but not
  actually receive keystrokes, which fell through to Thunderbird's own
  single-letter shortcuts underneath.

## [0.1.1] - 2026-07-28

### Fixed

- Keyboard shortcuts did nothing at all: opening the action popup
  awaited a storage write first, which drops the "user gesture" status
  `action.openPopup()` requires when invoked from a command shortcut.

## [0.1.0] - 2026-07-28

### Added

- Initial release: type-ahead search to move the selected email to a
  folder, or jump to a folder, as a lean Manifest V3 MailExtension
  with no runtime dependencies.
- Modifier-based keyboard shortcuts and a toolbar button, an options
  page (case-sensitive search, search all accounts), a shared
  most-recently-used folder list, unit tests for the pure logic in
  `lib/`, a GitHub Actions CI workflow, and localization into English,
  French, German, Spanish, and Simplified Chinese.
- Licensed under PolyForm Noncommercial 1.0.0.
