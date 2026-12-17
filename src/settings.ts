import { App, PluginSettingTab, SettingDefinitionItem } from "obsidian";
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

	getControlValue(key: keyof DailyNoteNavbarSettings): unknown {
		const value = this.plugin.settings[key];
		// The dropdown only works with strings
		return key === "highlightValue" ? String(value) : value;
	}

	async setControlValue(key: keyof DailyNoteNavbarSettings, value: unknown) {
		const settings: Record<keyof DailyNoteNavbarSettings, unknown> = this.plugin.settings;
		if (key === "highlightValue") {
			settings[key] = value === "true";
		} else if (typeof value === "string" && value.trim() === "") {
			settings[key] = DEFAULT_SETTINGS[key];
		} else {
			settings[key] = value;
		}
		await this.plugin.saveSettings();
		this.plugin.rerenderNavbars();
		this.refreshDomState();
	}

	getSettingDefinitions(): SettingDefinitionItem<keyof DailyNoteNavbarSettings>[] {
		const settings = this.plugin.settings;
		return [
			{
				name: "First day of week",
				desc: "The first day of the week in the navbar and calendar.",
				control: { type: "dropdown", key: "firstDayOfWeek", options: toRecord([...FIRST_DAY_OF_WEEK]) },
			},
			{
				name: "Tooltip date format",
				desc: "Format of the date shown when hovering a day in the navbar or calendar.",
				control: { type: "text", key: "tooltipDateFormat", placeholder: DEFAULT_SETTINGS.tooltipDateFormat },
			},
			{
				type: "group",
				heading: "Navbar",
				items: [
					{
						name: "Show weekday names",
						desc: 'Show "Mon 14" instead of just "14". Weekday names are hidden anyway when the navbar is narrow.',
						control: { type: "toggle", key: "showWeekdays" },
					},
					{
						name: "Navbar shows",
						desc: "Calendar week: the week of the open note, with missing days greyed out. Existing notes: only days that have a daily note (plus today), across weeks.",
						control: { type: "dropdown", key: "navbarMode", options: toRecord([...NAVBAR_MODES]) },
					},
					{
						name: "Number of notes",
						desc: "How many daily notes to show in the navbar. Only used when the navbar shows existing notes.",
						control: {
							type: "slider",
							key: "noteCount",
							min: 3,
							max: 15,
							step: 1,
							disabled: () => settings.navbarMode !== "Existing notes",
						},
					},
				],
			},
			{
				type: "group",
				heading: "Calendar",
				items: [
					{
						name: "Keep calendar open",
						desc: "Keep the calendar open after picking a day. It closes when you click outside it or press Esc.",
						control: { type: "toggle", key: "keepCalendarOpen" },
					},
				],
			},
			{
				type: "group",
				heading: "Opening notes",
				items: [
					{
						name: "Open in",
						desc: "Where a note opens when you click a day. Ctrl/Cmd-click always opens a new tab.",
						control: { type: "dropdown", key: "defaultOpenType", options: toRecord([...FILE_OPEN_TYPES]) },
					},
					{
						name: "Open files as active",
						desc: "When a note opens in a new tab, split or window, switch to it.",
						control: { type: "toggle", key: "setActive" },
					},
					{
						name: "Confirm before creating a note",
						desc: "Ask before creating a daily note when you click a day that has none. The right-click menu never asks.",
						control: { type: "toggle", key: "confirmBeforeCreate" },
					},
				],
			},
			{
				type: "group",
				heading: "Highlighted days",
				items: [
					{
						name: "Highlight days",
						desc: "Highlight days whose daily note has a checkbox property with a certain value.",
						control: { type: "toggle", key: "highlightDays" },
					},
					{
						name: "Property name",
						desc: "The checkbox property to look at.",
						control: {
							type: "text",
							key: "highlightProperty",
							placeholder: DEFAULT_SETTINGS.highlightProperty,
							disabled: () => !settings.highlightDays,
						},
					},
					{
						name: "Property value",
						desc: "Highlight a day when the property has this value. False means unchecked, true means checked.",
						control: {
							type: "dropdown",
							key: "highlightValue",
							options: { "false": "false", "true": "true" },
							disabled: () => !settings.highlightDays,
						},
					},
				],
			},
		];
	}
}
