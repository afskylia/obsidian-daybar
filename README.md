# Daybar

An Obsidian plugin to add a navigation bar to the header of your daily notes.

Daybar is a fork of the plugin [Daily Note Navbar](https://github.com/karstenpedersen/obsidian-daily-note-navbar) by Karsten Finderup Pedersen with some added functionality, including:

- **Navbar modes**: choose between showing the _calendar week_ or showing days with _existing daily notes_.
- **Calendar navigation**: navigate between daily notes through a calendar popup.
- **Compact view**: automatically hide weekday names when the window is too narrow.
- **Highlighted notes**: optionally highlight notes based on the value of a property in the note.
    - I use this myself to make sure I don't forget important scribbles from a past day's note: I check a property `checked` after I've gone through the note (e.g. moving stuff to a different note, or creating new notes).

## Screenshots

![Daybar in a daily note's header, with the calendar popup open](images/calendar.png)

### Existing notes

![Daybar showing only days with existing notes](images/existing-notes.png)

### Calendar week

![Daybar showing the calendar week](images/calendar-week.png)

## Requirements

- The **Daily Notes** core plugin must be enabled, or alternatively **Periodic Notes**.
- Daybar will conflict with Daily Note Navbar (or any other plugin which occupies the header in a daily note).

## Styling

You can restyle Daybar with CSS snippets using these classes:

| Class | Element |
|---|---|
| `daybar` | The bar |
| `daybar__date` | A day button in the bar |
| `daybar__weekday` | The weekday name inside a day button |
| `daybar__change-week` | The previous and next buttons |
| `daybar__calendar` | The calendar popup |
| `daybar__calendar-header`, `daybar__calendar-title` | The calendar's month header |
| `daybar__calendar-weekday` | A weekday name in the calendar |
| `daybar__calendar-day` | A day in the calendar |
| `daybar__active` | The open note |
| `daybar__current` | Today |
| `daybar__default` | A day with a note |
| `daybar__not-exists` | A day without a note |
| `daybar__unchecked` | A day whose note is unchecked |
