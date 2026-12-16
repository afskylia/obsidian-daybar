import { App, PluginSettingTab, Setting } from "obsidian";
import { FirstDayOfWeek, FIRST_DAY_OF_WEEK, FileOpenType, FILE_OPEN_TYPES, NavbarMode, NAVBAR_MODES } from "./types";
import { toRecord } from "./utils";
import DailyNoteBarPlugin from "./main";

export interface DailyNoteNavbarSettings {
	tooltipDateFormat: string;
	firstDayOfWeek: FirstDayOfWeek;
	defaultOpenType: FileOpenType;
	setActive: boolean;
	navbarMode: NavbarMode;
	noteCount: number;
	keepCalendarOpen: boolean;
	highlightDays: boolean;
	highlightProperty: string;
	highlightValue: boolean;
	confirmBeforeCreate: boolean;
	showWeekdays: boolean;
}

/**
 * The plugins default settings.
 */
export const DEFAULT_SETTINGS: DailyNoteNavbarSettings = {
	tooltipDateFormat: "D MMMM YYYY",
	firstDayOfWeek: "Monday",
	defaultOpenType: "Active",
	setActive: true,
	navbarMode: "Calendar week",
	noteCount: 7,
	keepCalendarOpen: true,
	highlightDays: false,
	highlightProperty: "checked",
	highlightValue: false,
	confirmBeforeCreate: true,
	showWeekdays: true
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

		// First day of week
		new Setting(containerEl)
			.setName('First day of week')
			.setDesc('The first day of the week in the navbar and calendar.')
			.addDropdown(dropdown => dropdown
				.addOptions(toRecord(FIRST_DAY_OF_WEEK.map((item) => item)))
				.setValue(this.plugin.settings.firstDayOfWeek)
				.onChange(async (value: FirstDayOfWeek) => {
					this.plugin.settings.firstDayOfWeek = value;
					await this.plugin.saveSettings();
					this.plugin.rerenderNavbars();
				}));

		// Tooltip date format
		new Setting(containerEl)
			.setName('Tooltip date format')
			.setDesc('Format of the date shown when hovering a day in the navbar or calendar.')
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

		new Setting(containerEl).setName('Navbar').setHeading();

		// Show weekdays
		new Setting(containerEl)
			.setName('Show weekday names')
			.setDesc('Show "Mon 14" instead of just "14". Weekday names are hidden anyway when the navbar is narrow.')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.showWeekdays)
				.onChange(async value => {
					this.plugin.settings.showWeekdays = value;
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

		// Number of notes
		new Setting(containerEl)
			.setName('Number of notes')
			.setDesc('How many daily notes to show in the navbar. Only used when the navbar shows existing notes.')
			.addSlider(slider => slider
				.setLimits(3, 15, 1)
				.setDynamicTooltip()
				.setValue(this.plugin.settings.noteCount)
				.onChange(async value => {
					this.plugin.settings.noteCount = value;
					await this.plugin.saveSettings();
					this.plugin.rerenderNavbars();
				}))
			.setDisabled(this.plugin.settings.navbarMode !== "Existing notes");

		new Setting(containerEl).setName('Calendar').setHeading();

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

		new Setting(containerEl).setName('Opening notes').setHeading();

		// File open type
		new Setting(containerEl)
			.setName('Open in')
			.setDesc('Where a note opens when you click a day. Ctrl/Cmd-click always opens a new tab.')
			.addDropdown(dropdown => dropdown
				.addOptions(toRecord(FILE_OPEN_TYPES.map((item) => item)))
				.setValue(this.plugin.settings.defaultOpenType)
				.onChange(async (value: FileOpenType) => {
					this.plugin.settings.defaultOpenType = value;
					await this.plugin.saveSettings();
				}));

		// Set active
		new Setting(containerEl)
			.setName('Open files as active')
			.setDesc('When a note opens in a new tab, split or window, switch to it.')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.setActive)
				.onChange(async value => {
					this.plugin.settings.setActive = value;
					await this.plugin.saveSettings();
				}));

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

		new Setting(containerEl).setName('Highlighted days').setHeading();

		// Highlight days
		new Setting(containerEl)
			.setName('Highlight days')
			.setDesc('Highlight days whose daily note has a checkbox property with a certain value.')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.highlightDays)
				.onChange(async value => {
					this.plugin.settings.highlightDays = value;
					await this.plugin.saveSettings();
					this.plugin.rerenderNavbars();
					this.display();
				}));

		// Property name
		new Setting(containerEl)
			.setName('Property name')
			.setDesc('The checkbox property to look at.')
			.addText(text => text
				.setPlaceholder(DEFAULT_SETTINGS.highlightProperty)
				.setValue(this.plugin.settings.highlightProperty)
				.onChange(async (value) => {
					this.plugin.settings.highlightProperty = value.trim() || DEFAULT_SETTINGS.highlightProperty;
					await this.plugin.saveSettings();
					this.plugin.rerenderNavbars();
				}))
			.setDisabled(!this.plugin.settings.highlightDays);

		// Property value
		new Setting(containerEl)
			.setName('Property value')
			.setDesc('Highlight a day when the property has this value. False means unchecked, true means checked.')
			.addDropdown(dropdown => dropdown
				.addOptions({ "false": "false", "true": "true" })
				.setValue(String(this.plugin.settings.highlightValue))
				.onChange(async (value) => {
					this.plugin.settings.highlightValue = value === "true";
					await this.plugin.saveSettings();
					this.plugin.rerenderNavbars();
				}))
			.setDisabled(!this.plugin.settings.highlightDays);
	}
}
