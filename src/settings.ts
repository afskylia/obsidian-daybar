import { App, PluginSettingTab, Setting } from "obsidian";
import { FirstDayOfWeek, FIRST_DAY_OF_WEEK, FileOpenType, FILE_OPEN_TYPES, NavbarMode, NAVBAR_MODES } from "./types";
import { toRecord } from "./utils";
import DailyNoteBarPlugin from "./main";

export interface DailyNoteNavbarSettings {
	dateFormat: string;
	tooltipDateFormat: string;
	firstDayOfWeek: FirstDayOfWeek;
	defaultOpenType: FileOpenType;
	setActive: boolean;
	navbarMode: NavbarMode;
	noteCount: number;
	keepCalendarOpen: boolean;
	highlightUnchecked: boolean;
	uncheckedProperty: string;
	confirmBeforeCreate: boolean;
}

/**
 * The plugins default settings.
 */
export const DEFAULT_SETTINGS: DailyNoteNavbarSettings = {
	dateFormat: "ddd",
	tooltipDateFormat: "YYYY-MM-DD",
	firstDayOfWeek: "Monday",
	defaultOpenType: "Active",
	setActive: true,
	navbarMode: "Calendar week",
	noteCount: 7,
	keepCalendarOpen: true,
	highlightUnchecked: false,
	uncheckedProperty: "checked",
	confirmBeforeCreate: true
}

/**
 * This class is the plugins settings tab.
 */
export class DailyNoteNavbarSettingTab extends PluginSettingTab {
	plugin: DailyNoteBarPlugin;

	constructor(app: App, plugin: DailyNoteBarPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display() {
		const { containerEl } = this;
		containerEl.empty();

		// Date format
		new Setting(containerEl)
			.setName('Date format')
			.setDesc('Date format for the daily note bar.')
			.addText(text => text
				.setPlaceholder(DEFAULT_SETTINGS.dateFormat)
				.setValue(this.plugin.settings.dateFormat)
				.onChange(async (value) => {
					if (value.trim() === "") {
						value = DEFAULT_SETTINGS.dateFormat;
					}
					this.plugin.settings.dateFormat = value;
					await this.plugin.saveSettings();
					this.plugin.rerenderNavbars();
				}));

		// Tooltip date format
		new Setting(containerEl)
			.setName('Tooltip date format')
			.setDesc('Date format for tooltips.')
			.addText(text => text
				.setPlaceholder(DEFAULT_SETTINGS.tooltipDateFormat)
				.setValue(this.plugin.settings.tooltipDateFormat)
				.onChange(async (value) => {
					if (value.trim() === "") {
						value = DEFAULT_SETTINGS.tooltipDateFormat;
					}
					this.plugin.settings.tooltipDateFormat = value;
					await this.plugin.saveSettings();
					this.plugin.rerenderNavbars();
				}));

		// First day of week
		new Setting(containerEl)
			.setName('First day of week')
			.setDesc('The first day in the daily note bar.')
			.addDropdown(dropdown => dropdown
				.addOptions(toRecord(FIRST_DAY_OF_WEEK.map((item) => item)))
				.setValue(this.plugin.settings.firstDayOfWeek)
				.onChange(async (value: FirstDayOfWeek) => {
					this.plugin.settings.firstDayOfWeek = value;
					await this.plugin.saveSettings();
					this.plugin.rerenderNavbars();
				}));

		// Navbar mode
		new Setting(containerEl)
			.setName('Navbar shows')
			.setDesc('Calendar week: the week of the open note, with missing days greyed out. Existing notes: only days that have a daily note (plus today), across weeks.')
			.addDropdown(dropdown => dropdown
				.addOptions(toRecord(NAVBAR_MODES.map((item) => item)))
				.setValue(this.plugin.settings.navbarMode)
				.onChange(async (value: NavbarMode) => {
					this.plugin.settings.navbarMode = value;
					await this.plugin.saveSettings();
					this.plugin.rerenderNavbars();
					this.display();
				}));

		if (this.plugin.settings.navbarMode === "Existing notes") {
			new Setting(containerEl)
				.setName('Number of notes')
				.setDesc('How many daily notes to show in the navbar.')
				.addSlider(slider => slider
					.setLimits(3, 15, 1)
					.setDynamicTooltip()
					.setValue(this.plugin.settings.noteCount)
					.onChange(async value => {
						this.plugin.settings.noteCount = value;
						await this.plugin.saveSettings();
						this.plugin.rerenderNavbars();
					}));
		}

		// Highlight unchecked notes
		new Setting(containerEl)
			.setName('Highlight unchecked notes')
			.setDesc('Mark days whose daily note has a property set to false.')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.highlightUnchecked)
				.onChange(async value => {
					this.plugin.settings.highlightUnchecked = value;
					await this.plugin.saveSettings();
					this.plugin.rerenderNavbars();
					this.display();
				}));

		if (this.plugin.settings.highlightUnchecked) {
			new Setting(containerEl)
				.setName('Property name')
				.setDesc('The property to look at. Days where it is false are marked.')
				.addText(text => text
					.setPlaceholder(DEFAULT_SETTINGS.uncheckedProperty)
					.setValue(this.plugin.settings.uncheckedProperty)
					.onChange(async (value) => {
						this.plugin.settings.uncheckedProperty = value.trim() || DEFAULT_SETTINGS.uncheckedProperty;
						await this.plugin.saveSettings();
						this.plugin.rerenderNavbars();
					}));
		}

		// Confirm before creating notes
		new Setting(containerEl)
			.setName('Confirm before creating a note')
			.setDesc('Ask before creating a daily note when you click a day that has none. The right-click menu never asks.')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.confirmBeforeCreate)
				.onChange(async value => {
					this.plugin.settings.confirmBeforeCreate = value;
					await this.plugin.saveSettings();
				}));

		// Keep calendar open
		new Setting(containerEl)
			.setName('Keep calendar open')
			.setDesc('Keep the calendar open after picking a day. It closes when you click outside it or press Esc.')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.keepCalendarOpen)
				.onChange(async value => {
					this.plugin.settings.keepCalendarOpen = value;
					await this.plugin.saveSettings();
				}));

		// Set active
		new Setting(containerEl)
			.setName('Open files as active')
			.setDesc('Make files active when they are opened.')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.setActive)
				.onChange(async value => {
					this.plugin.settings.setActive = value;
					await this.plugin.saveSettings();
				}));

		// File open type
		new Setting(containerEl)
			.setName('Open in')
			.setDesc('Where to open files.')
			.addDropdown(dropdown => dropdown
				.addOptions(toRecord(FILE_OPEN_TYPES.map((item) => item)))
				.setValue(this.plugin.settings.defaultOpenType)
				.onChange(async (value: FileOpenType) => {
					this.plugin.settings.defaultOpenType = value;
					await this.plugin.saveSettings();
					this.plugin.rerenderNavbars();
				}));
	}
}
