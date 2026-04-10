# Requirements Document

## Introduction

A personal productivity dashboard delivered as a single-page web application (or browser extension) built with HTML, CSS, and Vanilla JavaScript. All data is stored client-side using the Browser Local Storage API. The dashboard provides four core widgets: a live Greeting with date/time, a Focus Timer, a To-Do List, and a Quick Links panel. The interface is clean, minimal, and fast-loading with no backend or build tooling required.

## Glossary

- **Dashboard**: The single-page web application that hosts all productivity widgets.
- **Greeting_Widget**: The UI component that displays the current time, date, and a time-based greeting message.
- **Focus_Timer**: The UI component that implements a 25-minute countdown timer.
- **Todo_List**: The UI component that manages a collection of user tasks.
- **Task**: A single to-do item with a text description and a completion state.
- **Quick_Links**: The UI component that displays a set of user-defined shortcut buttons to external URLs.
- **Link**: A single quick-link entry consisting of a label and a URL.
- **Local_Storage**: The Browser Local Storage API used to persist all user data client-side.
- **Dashboard_App**: The overall system encompassing all widgets and their interactions.
- **User_Name**: The user-supplied display name shown in the greeting message, persisted in Local_Storage.
- **Theme**: The active colour scheme of the Dashboard, either "light" or "dark", persisted in Local_Storage.
- **Theme_Toggle**: The UI control that switches the Dashboard between light and dark themes.

---

## Requirements

### Requirement 1: Live Greeting and Date/Time Display

**User Story:** As a user, I want to see the current time, date, and a contextual greeting when I open the dashboard, so that I am immediately oriented and welcomed.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current time in HH:MM format, updated every 60 seconds.
2. THE Greeting_Widget SHALL display the current date in a human-readable format (e.g., "Monday, July 14 2025").
3. WHEN the current local time is between 05:00 and 11:59, THE Greeting_Widget SHALL display the greeting "Good morning".
4. WHEN the current local time is between 12:00 and 17:59, THE Greeting_Widget SHALL display the greeting "Good afternoon".
5. WHEN the current local time is between 18:00 and 21:59, THE Greeting_Widget SHALL display the greeting "Good evening".
6. WHEN the current local time is between 22:00 and 04:59, THE Greeting_Widget SHALL display the greeting "Good night".

---

### Requirement 2: Focus Timer

**User Story:** As a user, I want a 25-minute countdown timer with Start, Stop, and Reset controls, so that I can time focused work sessions.

#### Acceptance Criteria

1. THE Focus_Timer SHALL initialise with a countdown value of 25 minutes (1500 seconds) on page load.
2. WHEN the user activates the Start control, THE Focus_Timer SHALL begin counting down in one-second intervals.
3. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL update the displayed time every second in MM:SS format.
4. WHEN the user activates the Stop control, THE Focus_Timer SHALL pause the countdown and retain the current remaining time.
5. WHEN the user activates the Reset control, THE Focus_Timer SHALL stop any active countdown and restore the displayed time to 25:00.
6. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL stop automatically and display a visual indication that the session has ended.
7. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL disable the Start control and enable the Stop and Reset controls.
8. WHILE the Focus_Timer is paused or stopped, THE Focus_Timer SHALL enable the Start control and disable the Stop control.

---

### Requirement 3: To-Do List

**User Story:** As a user, I want to add, edit, complete, and delete tasks that persist across browser sessions, so that I can track my work without losing progress.

#### Acceptance Criteria

1. WHEN the user submits a non-empty task description, THE Todo_List SHALL add a new Task to the list and display it immediately.
2. IF the user submits an empty or whitespace-only task description, THEN THE Todo_List SHALL reject the submission and display an inline validation message.
3. WHEN the user activates the complete control on a Task, THE Todo_List SHALL toggle the Task's completion state and apply a visual distinction to completed Tasks.
4. WHEN the user activates the edit control on a Task, THE Todo_List SHALL present the Task's description in an editable field pre-populated with the current text.
5. WHEN the user confirms an edit with a non-empty description, THE Todo_List SHALL update the Task's description and exit edit mode.
6. IF the user confirms an edit with an empty or whitespace-only description, THEN THE Todo_List SHALL reject the update and retain the original Task description.
7. WHEN the user activates the delete control on a Task, THE Todo_List SHALL remove the Task from the list permanently.
8. WHEN any Task is added, updated, or deleted, THE Todo_List SHALL persist the full Task collection to Local_Storage.
9. WHEN the Dashboard loads, THE Todo_List SHALL retrieve and render all previously saved Tasks from Local_Storage.
10. IF Local_Storage contains no saved Tasks, THEN THE Todo_List SHALL render an empty list with no errors.

---

### Requirement 4: Quick Links

**User Story:** As a user, I want to save and manage shortcut buttons to my favourite websites, so that I can navigate to them quickly from the dashboard.

#### Acceptance Criteria

1. WHEN the user submits a valid label and a valid URL, THE Quick_Links SHALL add a new Link and display it as a clickable button.
2. IF the user submits a missing label or a missing URL, THEN THE Quick_Links SHALL reject the submission and display an inline validation message.
3. IF the user submits a URL that does not begin with "http://" or "https://", THEN THE Quick_Links SHALL reject the submission and display an inline validation message.
4. WHEN the user activates a Link button, THE Quick_Links SHALL open the associated URL in a new browser tab.
5. WHEN the user activates the delete control on a Link, THE Quick_Links SHALL remove the Link from the panel permanently.
6. WHEN any Link is added or deleted, THE Quick_Links SHALL persist the full Link collection to Local_Storage.
7. WHEN the Dashboard loads, THE Quick_Links SHALL retrieve and render all previously saved Links from Local_Storage.
8. IF Local_Storage contains no saved Links, THEN THE Quick_Links SHALL render an empty panel with no errors.

---

### Requirement 5: Data Persistence and Storage

**User Story:** As a user, I want all my tasks and quick links to survive page refreshes and browser restarts, so that I never lose my data.

#### Acceptance Criteria

1. THE Dashboard_App SHALL store all Task data under a dedicated Local_Storage key separate from Link data.
2. THE Dashboard_App SHALL store all Link data under a dedicated Local_Storage key separate from Task data.
3. THE Dashboard_App SHALL store the User_Name under a dedicated Local_Storage key separate from Task and Link data.
4. THE Dashboard_App SHALL store the Theme preference under a dedicated Local_Storage key separate from Task and Link data.
5. IF Local_Storage is unavailable in the current browser context, THEN THE Dashboard_App SHALL display a warning message indicating that data will not be persisted.
6. WHEN data is written to Local_Storage, THE Dashboard_App SHALL serialise the data as valid JSON.
7. WHEN data is read from Local_Storage, THE Dashboard_App SHALL deserialise the JSON and restore the application state without errors.
8. IF the data read from Local_Storage is malformed or unparseable, THEN THE Dashboard_App SHALL discard the corrupted data, initialise with an empty state, and continue operating normally.

---

### Requirement 6: Layout and Visual Design

**User Story:** As a user, I want a clean, readable, and responsive interface, so that the dashboard is comfortable to use on any screen size.

#### Acceptance Criteria

1. THE Dashboard_App SHALL render all four widgets (Greeting_Widget, Focus_Timer, Todo_List, Quick_Links) within a single HTML page.
2. THE Dashboard_App SHALL apply styles exclusively from a single CSS file located at css/[filename].css.
3. THE Dashboard_App SHALL execute behaviour exclusively from a single JavaScript file located at js/[filename].js.
4. WHEN the viewport width is 768px or wider, THE Dashboard_App SHALL display widgets in a multi-column grid layout.
5. WHEN the viewport width is below 768px, THE Dashboard_App SHALL display widgets in a single-column stacked layout.
6. THE Dashboard_App SHALL use a font size of at least 16px for all body text to ensure readability.
7. THE Dashboard_App SHALL maintain a colour contrast ratio of at least 4.5:1 between text and its background for all primary text elements.

---

### Requirement 7: Browser Compatibility

**User Story:** As a user, I want the dashboard to work reliably in any modern browser, so that I am not restricted to a specific browser.

#### Acceptance Criteria

1. THE Dashboard_App SHALL function correctly in the current stable release of Chrome, Firefox, Edge, and Safari without polyfills or transpilation.
2. THE Dashboard_App SHALL operate as a standalone web app opened directly from the file system (file:// protocol) without requiring a local server.

---

### Requirement 8: Custom Name in Greeting

**User Story:** As a user, I want to enter my name so that the greeting addresses me personally (e.g., "Good morning, Alex"), so that the dashboard feels tailored to me.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display an inline editable field that allows the user to enter a User_Name of up to 50 characters.
2. WHEN the user submits a non-empty User_Name, THE Greeting_Widget SHALL append the User_Name to the time-based greeting (e.g., "Good morning, Alex").
3. IF the user submits an empty or whitespace-only User_Name, THEN THE Greeting_Widget SHALL display the time-based greeting without a name suffix.
4. WHEN the user submits a User_Name, THE Greeting_Widget SHALL persist the User_Name to Local_Storage under the dedicated User_Name key.
5. WHEN the Dashboard loads, THE Greeting_Widget SHALL retrieve the User_Name from Local_Storage and display the personalised greeting immediately if a User_Name is present.
6. IF Local_Storage contains no saved User_Name, THEN THE Greeting_Widget SHALL display the time-based greeting without a name suffix and render the name field empty.

---

### Requirement 9: Light/Dark Mode Toggle

**User Story:** As a user, I want to switch between a light and a dark colour scheme, so that I can use the dashboard comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE Dashboard_App SHALL provide a Theme_Toggle control that is visible and accessible on all viewport sizes.
2. WHEN the user activates the Theme_Toggle, THE Dashboard_App SHALL switch the active Theme between "light" and "dark".
3. WHEN the Theme changes, THE Dashboard_App SHALL apply the corresponding colour scheme to all widgets and the page background without a full page reload.
4. WHEN the user activates the Theme_Toggle, THE Dashboard_App SHALL persist the selected Theme to Local_Storage under the dedicated Theme key.
5. WHEN the Dashboard loads, THE Dashboard_App SHALL retrieve the Theme preference from Local_Storage and apply it before the first render to prevent a flash of the default theme.
6. IF Local_Storage contains no saved Theme preference, THEN THE Dashboard_App SHALL apply the "light" theme as the default.
7. THE Dashboard_App SHALL maintain a colour contrast ratio of at least 4.5:1 between text and its background for all primary text elements in both the light and dark themes.
