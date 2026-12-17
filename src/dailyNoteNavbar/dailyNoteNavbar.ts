import { ButtonComponent, MarkdownView, Notice, Menu, moment, Keymap, TFile } from "obsidian";
import { getAllDailyNotes, getDailyNote } from "obsidian-daily-notes-interface";
import { getDatesInWeekByDate, getDateFromDailyNote } from "../utils"; 
import { FileOpenType } from "../types"; 
import { FILE_OPEN_TYPES_MAPPING, FILE_OPEN_TYPES_TO_PANE_TYPE } from "./consts";
import { getDailyNoteFile, getDailyNotePath } from "../utils";
import { confirm } from "../confirmModal";
import CalendarPopup from "../calendarPopup";
import DailyNoteNavbarPlugin from "../main";

export default class DailyNoteNavbar {
	id: string;
	date: moment.Moment;
	pageOffset = 0;
	plugin: DailyNoteNavbarPlugin;
	containerEl: HTMLElement;
	parentEl: HTMLElement;
	view: MarkdownView;
	calendar: CalendarPopup | null = null;
	calendarButtonEl: HTMLElement;

	constructor(plugin: DailyNoteNavbarPlugin, id: string, view: MarkdownView, parentEl: HTMLElement, date: moment.Moment) {
		this.id = id;
		this.date = date;
		this.pageOffset = 0;
		this.plugin = plugin;
		this.view = view;

		this.containerEl = createDiv();
		this.containerEl.addClass("daybar");
		this.containerEl.setAttribute("daybar-id", this.id);
		this.parentEl = parentEl;
		this.parentEl.appendChild(this.containerEl);

		this.calendarButtonEl = this.view.addAction("calendar", "Calendar", () => {
			if (this.calendar) {
				this.closeCalendar();
			} else {
				this.calendar = new CalendarPopup(this, this.calendarButtonEl);
			}
		});

		// Remove navbar when view unloads
		this.view.register(() => this.plugin.removeNavbar(this.id));

		this.rerender();
	}

	rerender() {
		// Update date from view if it has changed
		const activeFile = this.view.file;
		const fileDate = activeFile ? getDateFromDailyNote(activeFile) : null;
		if (fileDate?.isValid() && fileDate.format("YYYY-MM-DD") !== this.date.format("YYYY-MM-DD")) {
			this.date = fileDate;
			this.pageOffset = 0;
		}
		this.containerEl.replaceChildren();
		this.calendar?.render();

		const currentDate = moment();
		const allDailyNotes = getAllDailyNotes();
		const isCalendarWeek = this.plugin.settings.navbarMode === "Calendar week";
		const { dates, canGoBack, canGoForward } = isCalendarWeek
			? this.getCalendarWeekDates()
			: this.getExistingNoteDates(allDailyNotes);

		// Previous page button
		new ButtonComponent(this.containerEl)
			.setClass("daybar__change-week")
			.setIcon("left-arrow")
			.setTooltip(isCalendarWeek ? "Previous week" : "Earlier notes")
			.setDisabled(!canGoBack)
			.onClick(() => {
				this.pageOffset--;
				this.rerender();
			});

		// Daily note buttons
		for (const date of dates) {
			const dateString = date.format("YYYY-MM-DD");
			const isActive = this.date.format("YYYY-MM-DD") === dateString;
			const isCurrent = currentDate.format("YYYY-MM-DD") === dateString;
			const exists = getDailyNote(date, allDailyNotes);
			const stateClass = isActive ? "daybar__active" : exists ? "daybar__default" : "daybar__not-exists"; 

			const button = new ButtonComponent(this.containerEl)
				.setClass("daybar__date")
				.setClass(stateClass)
				.setTooltip(`${date.format(this.plugin.settings.tooltipDateFormat)}`);
			if (this.plugin.settings.showWeekdays) {
				button.buttonEl.createSpan({ cls: "daybar__weekday", text: date.format("ddd") });
			} else {
				button.setClass("daybar__date--number-only");
			}
			button.buttonEl.createSpan({ text: `${date.date()}` });
			if (isCurrent) {
				button.setClass("daybar__current");
			}
			if (this.plugin.isHighlighted(exists)) {
				button.setClass("daybar__highlighted");
			}

			button.buttonEl.onClickEvent((event: MouseEvent) => this.onDateClick(event, date));
		}

		// Next page button
		new ButtonComponent(this.containerEl)
			.setClass("daybar__change-week")
			.setIcon("right-arrow")
			.setTooltip(isCalendarWeek ? "Next week" : "Later notes")
			.setDisabled(!canGoForward)
			.onClick(() => {
				this.pageOffset++;
				this.rerender();
			});
	}

	closeCalendar() {
		this.calendar?.close();
		this.calendar = null;
	}

	/**
	 * Handles a click on a date button, both in the navbar and in the calendar.
	 * Left and middle clicks open the note (asking first if it doesn't exist), right clicks show the context menu.
	 */
	onDateClick(event: MouseEvent, date: moment.Moment) {
		const paneType = Keymap.isModEvent(event);
		if (paneType && paneType !== true) {
			void this.openDateWithConfirm(date, FILE_OPEN_TYPES_TO_PANE_TYPE[paneType]);
		} else if (event.type === "click") {
			const openType = event.ctrlKey ? "New tab" : this.plugin.settings.defaultOpenType;
			const isActive = this.date.format("YYYY-MM-DD") === date.format("YYYY-MM-DD");
			if (isActive && openType === "Active") {
				return;
			}
			void this.openDateWithConfirm(date, openType);
		} else if (event.type === "auxclick") {
			this.createContextMenu(event, date);
		}
	}

	async openDateWithConfirm(date: moment.Moment, openType: FileOpenType) {
		if (!getDailyNote(date, getAllDailyNotes())) {
			if (this.plugin.settings.confirmBeforeCreate) {
				const create = await confirm(
					this.plugin.app,
					"Create daily note?",
					`File "${getDailyNotePath(date)}" does not exist. Would you like to create it?`,
					"Create",
				);
				if (!create) {
					return;
				}
			}
			this.closeCalendar();
		}
		try {
			await this.plugin.openDailyNote(date, openType);
		} catch (error) {
			console.error("Daybar: Couldn't open daily note", error);
			new Notice(`Daybar: Couldn't open daily note. ${error instanceof Error ? error.message : String(error)}`);
		}
	}

	getCalendarWeekDates() {
		const dates = getDatesInWeekByDate(this.date.clone().add(this.pageOffset, "week"), this.plugin.settings.firstDayOfWeek);
		return { dates, canGoBack: true, canGoForward: true };
	}

	/**
	 * Gets a page of days that have a daily note, plus the open day and today.
	 * Page 0 is centered on the open day, but never runs past the first or last note.
	 */
	getExistingNoteDates(allDailyNotes: Record<string, TFile>) {
		const count = this.plugin.settings.noteCount;
		const noteDays = Object.values(allDailyNotes).map(file => getDateFromDailyNote(file).format("YYYY-MM-DD"));
		const openDay = this.date.format("YYYY-MM-DD");
		const today = moment().format("YYYY-MM-DD");
		const days = [...new Set([...noteDays, openDay, today])].sort();

		const lastStart = Math.max(0, days.length - count);
		const clampStart = (start: number) => Math.min(Math.max(start, 0), lastStart);
		const centeredStart = clampStart(days.indexOf(openDay) - Math.floor(count / 2));
		const start = clampStart(centeredStart + this.pageOffset * count);

		return {
			dates: days.slice(start, start + count).map(day => moment(day, "YYYY-MM-DD")),
			canGoBack: start > 0,
			canGoForward: start < lastStart,
		};
	}

	createContextMenu(event: MouseEvent, date: moment.Moment) {
		const menu = new Menu()

		for (const [openType, itemValues] of Object.entries(FILE_OPEN_TYPES_MAPPING)) {
			menu.addItem(item => item
				.setIcon(itemValues.icon)
				.setTitle(itemValues.title)
				.onClick(async () => {
					await this.plugin.openDailyNote(date, openType as FileOpenType);
				}))
		}

		menu.addSeparator();

		menu.addItem(item => item
			.setIcon("copy")
			.setTitle("Copy Obsidian URL")
			.onClick(async () => {
				const dailyNote = await getDailyNoteFile(date);
				const extensionLength = dailyNote.extension.length > 0 ? dailyNote.extension.length + 1 : 0;
				const fileName = encodeURIComponent(dailyNote.path.slice(0, -extensionLength));
				const vaultName = this.plugin.app.vault.getName();
				const url = `obsidian://open?vault=${vaultName}&file=${fileName}`;
				await navigator.clipboard.writeText(url);
				new Notice("URL copied to your clipboard");
			}));

		menu.showAtMouseEvent(event)
	}
}
