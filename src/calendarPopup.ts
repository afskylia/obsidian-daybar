import { ButtonComponent, moment } from "obsidian";
import { getAllDailyNotes, getDailyNote } from "obsidian-daily-notes-interface";
import { getDatesInWeekByDate } from "./utils";
import DailyNoteNavbar from "./dailyNoteNavbar/dailyNoteNavbar";

const MARGIN = 8;

/**
 * A month calendar that pops up below the navbar's calendar button.
 * Clicking a day behaves like clicking a day in the navbar.
 */
export default class CalendarPopup {
	navbar: DailyNoteNavbar;
	anchorEl: HTMLElement;
	containerEl: HTMLElement;
	month: moment.Moment;

	constructor(navbar: DailyNoteNavbar, anchorEl: HTMLElement) {
		this.navbar = navbar;
		this.anchorEl = anchorEl;
		this.month = navbar.date.clone().startOf("month");

		const doc = anchorEl.ownerDocument;
		this.containerEl = doc.body.createDiv("daily-note-navbar__calendar");
		doc.addEventListener("pointerdown", this.onPointerDown, true);
		doc.addEventListener("keydown", this.onKeyDown, true);

		this.render();
	}

	close() {
		const doc = this.anchorEl.ownerDocument;
		doc.removeEventListener("pointerdown", this.onPointerDown, true);
		doc.removeEventListener("keydown", this.onKeyDown, true);
		this.containerEl.remove();
	}

	onPointerDown = (event: PointerEvent) => {
		const target = event.target as HTMLElement;
		// The create-note prompt and the right-click menu belong to the popup, even though they live elsewhere in the DOM
		const isOwnModalOrMenu = target.closest(".modal-container, .menu") !== null;
		if (!this.containerEl.contains(target) && !this.anchorEl.contains(target) && !isOwnModalOrMenu) {
			this.navbar.closeCalendar();
		}
	};

	onKeyDown = (event: KeyboardEvent) => {
		if (event.key === "Escape") {
			event.stopPropagation();
			this.navbar.closeCalendar();
		}
	};

	showMonth(month: moment.Moment) {
		this.month = month.clone().startOf("month");
		this.render();
	}

	render() {
		this.containerEl.replaceChildren();
		const settings = this.navbar.plugin.settings;

		// Header
		const headerEl = this.containerEl.createDiv("daily-note-navbar__calendar-header");
		new ButtonComponent(headerEl)
			.setIcon("chevron-left")
			.setTooltip("Previous month")
			.onClick(() => this.showMonth(this.month.clone().subtract(1, "month")));
		headerEl.createSpan({ cls: "daily-note-navbar__calendar-title", text: this.month.format("MMMM YYYY") });
		new ButtonComponent(headerEl)
			.setIcon("chevron-right")
			.setTooltip("Next month")
			.onClick(() => this.showMonth(this.month.clone().add(1, "month")));

		// Grid
		const gridEl = this.containerEl.createDiv("daily-note-navbar__calendar-grid");
		const firstWeek = getDatesInWeekByDate(this.month, settings.firstDayOfWeek);
		for (const day of firstWeek) {
			gridEl.createDiv({ cls: "daily-note-navbar__calendar-weekday", text: day.format("dd") });
		}

		const allDailyNotes = getAllDailyNotes();
		const openDay = this.navbar.date.format("YYYY-MM-DD");
		const today = moment().format("YYYY-MM-DD");
		const weekCount = Math.ceil((firstWeek.findIndex(day => day.date() === 1) + this.month.daysInMonth()) / 7);

		for (let i = 0; i < weekCount * 7; i++) {
			const date = firstWeek[0].clone().add(i, "days");
			if (!date.isSame(this.month, "month")) {
				gridEl.createDiv();
				continue;
			}

			const day = date.format("YYYY-MM-DD");
			const exists = getDailyNote(date, allDailyNotes);
			const stateClass = day === openDay ? "daily-note-navbar__active" : exists ? "daily-note-navbar__default" : "daily-note-navbar__not-exists";
			const button = new ButtonComponent(gridEl)
				.setClass("daily-note-navbar__calendar-day")
				.setClass(stateClass)
				.setButtonText(`${date.date()}`)
				.setTooltip(date.format(settings.tooltipDateFormat));
			if (day === today) {
				button.setClass("daily-note-navbar__current");
			}
			if (this.navbar.plugin.isUnchecked(exists)) {
				button.setClass("daily-note-navbar__unchecked");
			}

			button.buttonEl.onClickEvent((event: MouseEvent) => {
				const isContextMenu = event.type === "auxclick" && event.button === 2;
				if (!isContextMenu && !settings.keepCalendarOpen) {
					this.navbar.closeCalendar();
				}
				this.navbar.onDateClick(event, date);
			});
		}

		this.position();
	}

	/**
	 * Places the popup below the calendar button, right-aligned with it, but always inside the window.
	 */
	position() {
		const win = this.anchorEl.ownerDocument.defaultView ?? window;
		const anchorRect = this.anchorEl.getBoundingClientRect();
		const width = this.containerEl.offsetWidth;
		const maxLeft = win.innerWidth - width - MARGIN;
		const left = Math.max(MARGIN, Math.min(anchorRect.right - width, maxLeft));
		this.containerEl.style.left = `${left}px`;
		this.containerEl.style.top = `${anchorRect.bottom + 4}px`;
	}
}
