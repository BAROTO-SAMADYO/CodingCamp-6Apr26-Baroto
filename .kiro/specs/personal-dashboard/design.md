# Design Document

## Overview

The personal dashboard is a zero-dependency, single-page web application delivered as a static HTML file. It runs entirely in the browser with no server, no build step, and no external libraries. All state is persisted in Browser Local Storage. The application is composed of four self-contained widget modules coordinated by a thin application shell.

The design prioritises:
- **Simplicity** — one HTML file, one CSS file, one JS file.
- **Correctness** — each widget owns its data; the storage layer is the single source of truth.
- **Resilience** — corrupted or missing storage data never crashes the app.
- **Performance** — no network requests after initial load; theme is applied synchronously before first paint to eliminate flash.

---

## Architecture

The application follows a **module-per-widget** pattern inside a single JavaScript file. Each widget is an IIFE-style object with `init`, `render`, and (where applicable) `save` methods. A shared `Storage` utility wraps `localStorage` with JSON serialisation, error handling, and a fallback warning.

```
index.html
├── <head>
│   └── <script> (inline, synchronous) — reads theme from localStorage, sets data-theme attribute
├── <link rel="stylesheet" href="css/dashboard.css">
└── <body>
    ├── #app (grid container)
    │   ├── #widget-greeting
    │   ├── #widget-timer
    │   ├── #widget-todo
    │   └── #widget-links
    └── <script src="js/dashboard.js">
```

### Startup sequence

```
1. Inline <script> in <head>: read theme → set data-theme on <html> (prevents FODT)
2. CSS loads: variables resolve against data-theme
3. DOM ready: dashboard.js runs
   a. Storage.init() — detect availability, show warning if unavailable
   b. Greeting.init()
   c. Timer.init()
   d. Todo.init()
   e. Links.init()
```

### Data flow

```
User action → Widget handler → Storage.save(key, data) → Widget.render(data)
Page load   → Storage.load(key) → Widget.init(data)
```

---

## Components and Interfaces

### Storage module

```js
Storage = {
  available: Boolean,          // set during init
  init()                       // detect localStorage, show banner if unavailable
  save(key: string, value: any): void   // JSON.stringify → localStorage.setItem
  load(key: string): any|null  // localStorage.getItem → JSON.parse; null on missing/corrupt
}
```

Keys (constants):
```js
KEYS = {
  TASKS:  'pd_tasks',
  LINKS:  'pd_links',
  NAME:   'pd_username',
  THEME:  'pd_theme'
}
```

### Greeting widget

Responsibilities: display time (HH:MM), date (long format), time-of-day greeting, optional user name, inline name editor.

```js
Greeting = {
  init()                        // load name, render, start 60-second interval
  render()                      // update time, date, greeting text
  getGreeting(hour: number): string  // pure — maps hour → greeting string
  formatTime(date: Date): string     // pure — returns "HH:MM"
  formatDate(date: Date): string     // pure — returns "Weekday, Month D YYYY"
  saveName(name: string): void       // trim, persist, re-render
}
```

### Focus Timer widget

Responsibilities: 25-minute countdown, Start/Stop/Reset controls, button state management, end-of-session indication.

```js
Timer = {
  remaining: number,   // seconds remaining
  intervalId: number|null,
  init()
  render()             // update display + button states
  start()
  stop()
  reset()
  tick()               // called every 1000 ms; decrements remaining, checks for 0
  formatTime(seconds: number): string  // pure — returns "MM:SS"
}
```

### To-Do List widget

Responsibilities: add/edit/complete/delete tasks, validation, persistence, render list.

```js
Todo = {
  tasks: Task[],
  init()
  render()
  addTask(description: string): void
  toggleComplete(id: string): void
  beginEdit(id: string): void
  confirmEdit(id: string, description: string): void
  deleteTask(id: string): void
  save(): void          // serialise tasks → Storage
  load(): Task[]        // deserialise from Storage
  validate(text: string): boolean  // pure — true if non-whitespace-only
}
```

### Quick Links widget

Responsibilities: add/delete links, URL validation, open in new tab, persistence.

```js
Links = {
  links: Link[],
  init()
  render()
  addLink(label: string, url: string): void
  deleteLink(id: string): void
  validateUrl(url: string): boolean  // pure — true if starts with http:// or https://
  save(): void
  load(): Link[]
}
```

### Theme toggle

A single button in the page header. Handled by a small `Theme` module:

```js
Theme = {
  current: 'light'|'dark',
  init()    // read from Storage or default 'light'; apply to <html data-theme>
  toggle()  // flip current, apply, persist
  apply(theme: string): void  // sets document.documentElement.dataset.theme
}
```

The inline `<script>` in `<head>` is a minimal duplicate of `Theme.apply` — it runs before CSS is parsed to prevent flash of default theme (FODT):

```html
<script>
  (function(){
    var t = localStorage.getItem('pd_theme');
    document.documentElement.dataset.theme = (t === '"dark"' || t === 'dark') ? 'dark' : 'light';
  })();
</script>
```

---

## Data Models

### Task

```js
{
  id:          string,   // crypto.randomUUID() or Date.now().toString()
  description: string,   // non-empty, trimmed
  completed:   boolean,
  createdAt:   number    // Unix timestamp ms
}
```

### Link

```js
{
  id:    string,   // crypto.randomUUID() or Date.now().toString()
  label: string,   // non-empty, trimmed
  url:   string    // must start with http:// or https://
}
```

### Storage schema

| Key | Type | Default |
|---|---|---|
| `pd_tasks` | `Task[]` | `[]` |
| `pd_links` | `Link[]` | `[]` |
| `pd_username` | `string` | `""` |
| `pd_theme` | `"light"\|"dark"` | `"light"` |

All values are stored as JSON strings. Each key is independent; a corrupt value in one key does not affect others.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Greeting maps every hour to a valid greeting string

*For any* integer hour in [0, 23], `getGreeting(hour)` SHALL return exactly one of "Good morning", "Good afternoon", "Good evening", or "Good night", and the returned value SHALL match the correct time-of-day band for that hour.

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 2: Time formatting always produces valid HH:MM output

*For any* `Date` object, `Greeting.formatTime(date)` SHALL return a string matching the pattern `HH:MM` where HH is in [00, 23] and MM is in [00, 59].

**Validates: Requirements 1.1**

---

### Property 3: Timer formatting always produces valid MM:SS output

*For any* integer number of seconds in [0, 1500], `Timer.formatTime(seconds)` SHALL return a string matching the pattern `MM:SS` where MM is in [00, 25] and SS is in [00, 59].

**Validates: Requirements 2.3**

---

### Property 4: Timer reset always restores to 1500 seconds

*For any* timer state (any value of `remaining` in [0, 1500], running or paused), calling `reset()` SHALL set `remaining` to 1500 and stop any active interval.

**Validates: Requirements 2.5**

---

### Property 5: Timer button states are consistent with running status

*For any* timer state, the derived button states SHALL satisfy: if the timer is running then Start is disabled and Stop is enabled; if the timer is paused or stopped then Start is enabled and Stop is disabled. Reset is always enabled.

**Validates: Requirements 2.7, 2.8**

---

### Property 6: Task validation rejects all whitespace-only strings

*For any* string composed entirely of whitespace characters (spaces, tabs, newlines), `Todo.validate(text)` SHALL return `false`, and no task SHALL be added or updated with such a description.

**Validates: Requirements 3.2, 3.6**

---

### Property 7: Adding a valid task grows the list by exactly one

*For any* task list and any non-empty, non-whitespace-only description string, calling `addTask(description)` SHALL increase the task list length by exactly 1 and the new task SHALL appear in the list with the given description.

**Validates: Requirements 3.1**

---

### Property 8: Toggling task completion twice restores original state

*For any* task with any completion state, calling `toggleComplete` twice SHALL return the task to its original `completed` value.

**Validates: Requirements 3.3**

---

### Property 9: Deleting a task removes it from the list

*For any* task list containing at least one task, calling `deleteTask(id)` with a valid task id SHALL result in a list that contains no task with that id, and all other tasks SHALL remain unchanged.

**Validates: Requirements 3.7**

---

### Property 10: Task collection storage round-trip preserves data

*For any* array of Task objects, calling `Todo.save()` followed by `Todo.load()` SHALL return an array that is deeply equivalent to the original (same ids, descriptions, completion states, and order).

**Validates: Requirements 3.8, 3.9, 5.6, 5.7**

---

### Property 11: URL validation rejects strings not starting with http:// or https://

*For any* string that does not begin with `http://` or `https://`, `Links.validateUrl(url)` SHALL return `false`.

**Validates: Requirements 4.3**

---

### Property 12: Adding a valid link grows the list by exactly one

*For any* links list and any valid label and URL (starting with `http://` or `https://`), calling `addLink(label, url)` SHALL increase the links list length by exactly 1 and the new link SHALL appear in the list with the given label and URL.

**Validates: Requirements 4.1**

---

### Property 13: Deleting a link removes it from the list

*For any* links list containing at least one link, calling `deleteLink(id)` with a valid link id SHALL result in a list that contains no link with that id, and all other links SHALL remain unchanged.

**Validates: Requirements 4.5**

---

### Property 14: Link collection storage round-trip preserves data

*For any* array of Link objects, calling `Links.save()` followed by `Links.load()` SHALL return an array that is deeply equivalent to the original (same ids, labels, URLs, and order).

**Validates: Requirements 4.6, 4.7, 5.6, 5.7**

---

### Property 15: Storage gracefully handles malformed JSON

*For any* string that is not valid JSON, writing it directly to the storage key and then calling `Storage.load(key)` SHALL return `null` without throwing an exception.

**Validates: Requirements 5.8**

---

### Property 16: Greeting composition correctly includes or omits the user name

*For any* integer hour in [0, 23] and any name string: if the name is non-empty after trimming, `buildGreeting(hour, name)` SHALL return a string containing the trimmed name; if the name is empty or whitespace-only, `buildGreeting(hour, name)` SHALL return only the time-based greeting with no name suffix.

**Validates: Requirements 8.2, 8.3**

---

### Property 17: User name is capped at 50 characters

*For any* string of length greater than 50, the stored User_Name after calling `saveName(name)` SHALL have a length of at most 50 characters.

**Validates: Requirements 8.1**

---

### Property 18: Theme toggle is an involution (toggling twice restores original theme)

*For any* initial theme value ("light" or "dark"), calling `Theme.toggle()` twice SHALL result in the theme returning to its original value.

**Validates: Requirements 9.2**

---

### Property 19: Theme persistence round-trip preserves the selected theme

*For any* theme value ("light" or "dark"), calling `Theme.toggle()` and then `Storage.load(KEYS.THEME)` SHALL return the new theme value that was applied.

**Validates: Requirements 9.4**

---

## Error Handling

### Storage unavailability

`Storage.init()` wraps the `localStorage` availability check in a try/catch. If `localStorage` throws (e.g., in a sandboxed iframe or with cookies disabled), a non-dismissible warning banner is injected at the top of the page. All `save()` calls become no-ops; all `load()` calls return `null`. The app continues to function for the current session.

### Malformed JSON in storage

`Storage.load(key)` wraps `JSON.parse` in a try/catch. On any parse error it returns `null`. Each widget treats a `null` load result as "no saved data" and initialises with an empty default state. The corrupt key is overwritten on the next save.

### Invalid task/link input

Client-side validation runs before any state mutation. `validate(text)` returns `false` for empty or whitespace-only strings. On rejection, an inline `<span class="validation-error">` is shown adjacent to the input field and cleared on the next valid submission or input change.

### URL validation

`validateUrl(url)` checks `url.startsWith('http://') || url.startsWith('https://')`. Invalid URLs show an inline error; no Link object is created.

### Timer edge cases

- If `remaining` somehow reaches a negative value (e.g., due to a suspended tab catching up), `tick()` clamps it to 0 and fires the end-of-session handler.
- `reset()` always calls `clearInterval` before setting state, preventing double-interval bugs.

### Name length enforcement

`saveName(name)` trims whitespace and slices to 50 characters before persisting. The HTML `<input maxlength="50">` attribute provides a first line of defence.

---

## Testing Strategy

### Approach

Because this project has no build tooling, tests are written as plain JavaScript files that can be run in Node.js (for pure-function unit/property tests) or in a browser (for DOM integration tests). No test framework installation is required — a minimal hand-rolled `assert` helper suffices for unit tests. For property-based tests, [fast-check](https://github.com/dubzzz/fast-check) is used via a CDN `<script>` tag in a test HTML file, or via `npx` in Node.

**Property-based testing library: [fast-check](https://github.com/dubzzz/fast-check)**
- Each property test runs a minimum of 100 iterations.
- Each test is tagged with a comment: `// Feature: personal-dashboard, Property N: <property text>`

### Unit tests (example-based)

Cover specific examples, edge cases, and error conditions that are not universal properties:

- Timer initialises to 1500 seconds (Req 2.1)
- Start/Stop state transitions with fake timers (Req 2.2, 2.4)
- Countdown reaches 00:00 and stops (Req 2.6)
- `beginEdit` pre-populates the edit field (Req 3.4)
- `addLink` rejects missing label or URL (Req 4.2)
- `window.open` called with correct URL and `_blank` (Req 4.4)
- All storage keys are distinct constants (Req 5.1–5.4)
- `Storage.init()` shows warning when localStorage unavailable (Req 5.5)
- `Theme.apply('dark')` sets `document.documentElement.dataset.theme` (Req 9.3)
- `Theme.init()` defaults to 'light' when no preference saved (Req 9.6)
- `buildGreeting(hour, null)` returns greeting without name suffix (Req 8.6)

### Property-based tests

One property-based test per correctness property (Properties 1–19 above). Each test:
- Uses `fc.assert(fc.property(...))` with at least 100 runs
- Targets only pure functions (no DOM, no real localStorage)
- Uses a mock storage object for persistence round-trip properties

Example structure:
```js
// Feature: personal-dashboard, Property 1: Greeting maps every hour to a valid greeting string
fc.assert(fc.property(fc.integer({min: 0, max: 23}), (hour) => {
  const result = getGreeting(hour);
  const valid = ['Good morning', 'Good afternoon', 'Good evening', 'Good night'];
  return valid.includes(result) && result === expectedGreeting(hour);
}), { numRuns: 100 });
```

### Integration / smoke tests

Manual verification for:
- Responsive layout at 768px breakpoint (Req 6.4, 6.5)
- Single CSS file, single JS file (Req 6.2, 6.3)
- Works on file:// protocol in Chrome, Firefox, Edge, Safari (Req 7.1, 7.2)
- Theme applied before first render (no flash) (Req 9.5)
- Colour contrast ≥ 4.5:1 in both themes (Req 6.7, 9.7)
- Theme toggle visible on all viewport sizes (Req 9.1)
