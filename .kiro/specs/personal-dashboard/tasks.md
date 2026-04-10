# Implementation Plan: Personal Dashboard

## Overview

Implement a zero-dependency, single-page personal productivity dashboard using HTML, CSS, and Vanilla JavaScript. All state is persisted in Browser Local Storage. The implementation proceeds module by module, wiring everything together in the final step.

## Tasks

- [x] 1. Project scaffold — create the three core files
  - Create `index.html` with the full page structure: `<html data-theme>`, `<head>` with inline theme script, `<link>` to `css/dashboard.css`, `<body>` with `#app` grid container holding `#widget-greeting`, `#widget-timer`, `#widget-todo`, and `#widget-links`, and `<script src="js/dashboard.js">` at the bottom of `<body>`
  - Create `css/dashboard.css` as an empty file (populated in later tasks)
  - Create `js/dashboard.js` as an empty file with a top-level `DOMContentLoaded` listener (populated in later tasks)
  - _Requirements: 6.1, 6.2, 6.3, 7.2_

- [x] 2. Storage module
  - [x] 2.1 Implement the `Storage` module in `js/dashboard.js`
    - Define the `KEYS` constants object: `TASKS: 'pd_tasks'`, `LINKS: 'pd_links'`, `NAME: 'pd_username'`, `THEME: 'pd_theme'`
    - Implement `Storage.init()`: wrap a `localStorage` availability probe in try/catch; set `Storage.available`; if unavailable, inject a non-dismissible warning banner at the top of `<body>`
    - Implement `Storage.save(key, value)`: JSON.stringify and call `localStorage.setItem`; no-op if `Storage.available` is false
    - Implement `Storage.load(key)`: call `localStorage.getItem`, wrap `JSON.parse` in try/catch, return `null` on missing or malformed data
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8_

  - [ ]* 2.2 Write property test for Storage — malformed JSON handling (Property 15)
    - **Property 15: Storage gracefully handles malformed JSON**
    - **Validates: Requirements 5.8**
    - Use fast-check via `npx` or CDN; write `fc.assert(fc.property(fc.string(), ...))` confirming `Storage.load` returns `null` and does not throw for any non-JSON string written directly to the key

- [x] 3. Theme module
  - [x] 3.1 Implement the inline theme script in `<head>` of `index.html`
    - Write the minimal IIFE that reads `localStorage.getItem('pd_theme')` and sets `document.documentElement.dataset.theme` to `'dark'` or `'light'` before CSS is parsed
    - _Requirements: 9.5_

  - [x] 3.2 Implement the `Theme` module in `js/dashboard.js`
    - Implement `Theme.init()`: call `Storage.load(KEYS.THEME)`, default to `'light'` if null, call `Theme.apply()`
    - Implement `Theme.apply(theme)`: set `document.documentElement.dataset.theme`
    - Implement `Theme.toggle()`: flip `Theme.current`, call `Theme.apply()`, call `Storage.save(KEYS.THEME, Theme.current)`
    - Wire the Theme_Toggle button click event to `Theme.toggle()`
    - Add CSS custom properties in `css/dashboard.css` for `[data-theme="light"]` and `[data-theme="dark"]` covering background, text, and widget surface colours; ensure ≥4.5:1 contrast ratio in both themes
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_

  - [ ]* 3.3 Write property test for Theme toggle involution (Property 18)
    - **Property 18: Theme toggle is an involution (toggling twice restores original theme)**
    - **Validates: Requirements 9.2**

  - [ ]* 3.4 Write property test for Theme persistence round-trip (Property 19)
    - **Property 19: Theme persistence round-trip preserves the selected theme**
    - **Validates: Requirements 9.4**

- [x] 4. Greeting widget
  - [x] 4.1 Implement pure helper functions for the Greeting widget
    - Implement `getGreeting(hour)`: return "Good morning" for 5–11, "Good afternoon" for 12–17, "Good evening" for 18–21, "Good night" for 22–23 and 0–4
    - Implement `Greeting.formatTime(date)`: return zero-padded `HH:MM` string
    - Implement `Greeting.formatDate(date)`: return long-format string e.g. "Monday, July 14 2025"
    - Implement `buildGreeting(hour, name)`: compose greeting + optional trimmed name suffix (max 50 chars)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 8.2, 8.3_

  - [ ]* 4.2 Write property test for greeting hour mapping (Property 1)
    - **Property 1: Greeting maps every hour to a valid greeting string**
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.6**

  - [ ]* 4.3 Write property test for time formatting (Property 2)
    - **Property 2: Time formatting always produces valid HH:MM output**
    - **Validates: Requirements 1.1**

  - [ ]* 4.4 Write property test for greeting composition with/without name (Property 16)
    - **Property 16: Greeting composition correctly includes or omits the user name**
    - **Validates: Requirements 8.2, 8.3**

  - [ ]* 4.5 Write property test for user name length cap (Property 17)
    - **Property 17: User name is capped at 50 characters**
    - **Validates: Requirements 8.1**

  - [x] 4.6 Implement `Greeting.init()`, `Greeting.render()`, and `Greeting.saveName()`
    - `Greeting.init()`: load name from `Storage.load(KEYS.NAME)`, call `render()`, start a `setInterval` of 60 000 ms that calls `render()`
    - `Greeting.render()`: update the time, date, and greeting text in the DOM using the pure helpers
    - `Greeting.saveName(name)`: trim, slice to 50 chars, persist via `Storage.save(KEYS.NAME, ...)`, call `render()`
    - Wire the inline name editor input/submit to `saveName()`; show inline validation error for empty/whitespace-only submission; clear error on next valid input
    - _Requirements: 1.1, 1.2, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

- [x] 5. Checkpoint — verify greeting and theme
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Focus Timer widget
  - [x] 6.1 Implement `Timer.formatTime(seconds)` pure function
    - Return zero-padded `MM:SS` string for any integer in [0, 1500]
    - _Requirements: 2.3_

  - [ ]* 6.2 Write property test for timer formatting (Property 3)
    - **Property 3: Timer formatting always produces valid MM:SS output**
    - **Validates: Requirements 2.3**

  - [x] 6.3 Implement `Timer.init()`, `Timer.render()`, `Timer.start()`, `Timer.stop()`, `Timer.reset()`, and `Timer.tick()`
    - `Timer.init()`: set `remaining = 1500`, `intervalId = null`, call `render()`
    - `Timer.render()`: update the display element with `formatTime(remaining)`; set button disabled/enabled states per the running/paused rules; apply a visual "session ended" class when `remaining === 0`
    - `Timer.start()`: call `setInterval(tick, 1000)`, store id, call `render()`
    - `Timer.stop()`: call `clearInterval`, set `intervalId = null`, call `render()`
    - `Timer.reset()`: call `clearInterval`, set `remaining = 1500`, `intervalId = null`, call `render()`
    - `Timer.tick()`: decrement `remaining`; clamp to 0; call `render()`; if `remaining === 0` call `stop()`
    - Wire Start, Stop, Reset button click events
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8_

  - [ ]* 6.4 Write property test for timer reset (Property 4)
    - **Property 4: Timer reset always restores to 1500 seconds**
    - **Validates: Requirements 2.5**

  - [ ]* 6.5 Write property test for timer button state consistency (Property 5)
    - **Property 5: Timer button states are consistent with running status**
    - **Validates: Requirements 2.7, 2.8**

- [x] 7. To-Do List widget
  - [x] 7.1 Implement `Todo.validate(text)` pure function
    - Return `false` for empty or whitespace-only strings, `true` otherwise
    - _Requirements: 3.2, 3.6_

  - [ ]* 7.2 Write property test for task validation (Property 6)
    - **Property 6: Task validation rejects all whitespace-only strings**
    - **Validates: Requirements 3.2, 3.6**

  - [x] 7.3 Implement `Todo.addTask()`, `Todo.toggleComplete()`, `Todo.deleteTask()`, and `Todo.save()`/`Todo.load()`
    - `Todo.addTask(description)`: validate; if invalid show inline error and return; create Task object with `id` (crypto.randomUUID or Date.now), trimmed description, `completed: false`, `createdAt`; push to `tasks`; call `save()` and `render()`
    - `Todo.toggleComplete(id)`: flip `completed` on matching task; call `save()` and `render()`
    - `Todo.deleteTask(id)`: filter out matching task; call `save()` and `render()`
    - `Todo.save()`: `Storage.save(KEYS.TASKS, tasks)`
    - `Todo.load()`: `Storage.load(KEYS.TASKS)` returning `[]` on null
    - _Requirements: 3.1, 3.2, 3.3, 3.7, 3.8, 3.9, 3.10, 5.1_

  - [ ]* 7.4 Write property test for addTask grows list by one (Property 7)
    - **Property 7: Adding a valid task grows the list by exactly one**
    - **Validates: Requirements 3.1**

  - [ ]* 7.5 Write property test for toggleComplete involution (Property 8)
    - **Property 8: Toggling task completion twice restores original state**
    - **Validates: Requirements 3.3**

  - [ ]* 7.6 Write property test for deleteTask removes only the target (Property 9)
    - **Property 9: Deleting a task removes it from the list**
    - **Validates: Requirements 3.7**

  - [ ]* 7.7 Write property test for task storage round-trip (Property 10)
    - **Property 10: Task collection storage round-trip preserves data**
    - **Validates: Requirements 3.8, 3.9, 5.6, 5.7**

  - [x] 7.8 Implement `Todo.beginEdit()`, `Todo.confirmEdit()`, and `Todo.render()`
    - `Todo.beginEdit(id)`: replace the task's display row with an editable input pre-populated with the current description
    - `Todo.confirmEdit(id, description)`: validate; if invalid retain original description and show inline error; otherwise update task, call `save()` and `render()`
    - `Todo.render()`: rebuild the task list DOM from `tasks`; wire complete/edit/delete controls per task row; show empty-state message when list is empty
    - `Todo.init()`: set `tasks = load()`, call `render()`
    - _Requirements: 3.3, 3.4, 3.5, 3.6, 3.9, 3.10_

- [x] 8. Checkpoint — verify timer and to-do list
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Quick Links widget
  - [x] 9.1 Implement `Links.validateUrl(url)` pure function
    - Return `true` only if `url` starts with `http://` or `https://`
    - _Requirements: 4.3_

  - [ ]* 9.2 Write property test for URL validation (Property 11)
    - **Property 11: URL validation rejects strings not starting with http:// or https://**
    - **Validates: Requirements 4.3**

  - [x] 9.3 Implement `Links.addLink()`, `Links.deleteLink()`, `Links.save()`/`Links.load()`, and `Links.render()`
    - `Links.addLink(label, url)`: validate label non-empty and `validateUrl(url)`; show inline errors on rejection; create Link object; push to `links`; call `save()` and `render()`
    - `Links.deleteLink(id)`: filter out matching link; call `save()` and `render()`
    - `Links.save()`: `Storage.save(KEYS.LINKS, links)`
    - `Links.load()`: `Storage.load(KEYS.LINKS)` returning `[]` on null
    - `Links.render()`: rebuild the links panel DOM; each link is a `<button>` that calls `window.open(url, '_blank')`; wire delete controls; show empty-state message when panel is empty
    - `Links.init()`: set `links = load()`, call `render()`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 5.2_

  - [ ]* 9.4 Write property test for addLink grows list by one (Property 12)
    - **Property 12: Adding a valid link grows the list by exactly one**
    - **Validates: Requirements 4.1**

  - [ ]* 9.5 Write property test for deleteLink removes only the target (Property 13)
    - **Property 13: Deleting a link removes it from the list**
    - **Validates: Requirements 4.5**

  - [ ]* 9.6 Write property test for link storage round-trip (Property 14)
    - **Property 14: Link collection storage round-trip preserves data**
    - **Validates: Requirements 4.6, 4.7, 5.6, 5.7**

- [x] 10. Responsive layout and visual polish
  - [x] 10.1 Implement the full CSS in `css/dashboard.css`
    - Define CSS custom properties for both themes under `[data-theme="light"]` and `[data-theme="dark"]`
    - Style the `#app` grid: `grid-template-columns: repeat(2, 1fr)` at ≥768px, single column below via `@media (max-width: 767px)`
    - Style each widget card, the header/theme toggle, the timer display, the task list rows (including completed-task strikethrough), the links panel, and all form inputs and buttons
    - Set `font-size: 1rem` (≥16px) as the base body font size
    - Add validation error styles for `.validation-error`
    - Add the "session ended" visual indicator class for the timer
    - _Requirements: 6.1, 6.2, 6.4, 6.5, 6.6, 6.7, 9.7_

  - [x] 10.2 Wire all modules in the `DOMContentLoaded` listener in `js/dashboard.js`
    - Call `Storage.init()`, `Theme.init()`, `Greeting.init()`, `Timer.init()`, `Todo.init()`, `Links.init()` in that order
    - _Requirements: 6.1, 6.3_

- [x] 11. Final checkpoint — end-to-end verification
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at logical boundaries
- Property tests target pure functions only (no DOM, no real localStorage); use a mock storage object for round-trip properties
- Property-based tests use [fast-check](https://github.com/dubzzz/fast-check) via `npx` or a CDN `<script>` tag — no install required
- The inline `<script>` in `<head>` (task 3.1) is intentionally minimal and duplicates just enough of `Theme.apply` to prevent flash of default theme before CSS loads
