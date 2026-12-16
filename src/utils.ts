import { View, moment, TFile, normalizePath } from "obsidian";
import { FirstDayOfWeek } from "./types";
import DailyNoteNavbar from "./dailyNoteNavbar/dailyNoteNavbar";
import { createDailyNote, getAllDailyNotes, getDailyNote, getDailyNoteSettings } from 'obsidian-daily-notes-interface';

/**
 * Gets the dates in the entire week that the date is in.
 *
 * @param {moment.Moment} date - The date to get dates for.
 * @returns {moment.Moment[]} Returns the dates in the week.
 */
export function getDatesInWeekByDate(date: moment.Moment, firstDayOfWeek: FirstDayOfWeek): moment.Moment[] {
	const firstDay = firstDayOfWeek === "Sunday" ? 0 : 1;
	const daysSinceStartOfWeek = (date.day() - firstDay + 7) % 7;
	const startOfWeek = date.clone().startOf("day").subtract(daysSinceStartOfWeek, "days");

	const daysInWeek = [];
	for (let i = 0; i < 7; i++) {
		daysInWeek.push(startOfWeek.clone().add(i, 'days'));
	}

	return daysInWeek;
}

/**
 * Gets the date of a daily note, using the date format from the Daily Notes or Periodic Notes plugin.
 * The format may contain folders (e.g. "YYYY/MM/YYYY-MM-DD"), so only its last part is matched against the file name.
 *
 * @param {TFile} file - The file to get the date for.
 * @returns {moment.Moment} Returns the date, which is invalid if the file is not a daily note.
 */
export function getDateFromDailyNote(file: TFile): moment.Moment {
	const format = getDailyNoteSettings().format ?? "YYYY-MM-DD";
	const fileNameFormat = format.split("/").pop();
	return moment(file.basename, fileNameFormat, true);
}

/**
 * Hides all children in element.
 *
 * @param {HTMLElement} el - The parent element which children to hide.
 */
export function hideChildren(el: HTMLElement) {
	for (let k = 0; k < el.children.length; k++) {
		el.children[k].addClass("daily-note-navbar__hidden");
	}
}

/**
 * Shows all children in element.
 *
 * @param {HTMLElement} el - The parent element which children to show.
 */
export function showChildren(el: HTMLElement) {
	for (let k = 0; k < el.children.length; k++) {
		el.children[k].removeClass("daily-note-navbar__hidden");
	}
}

/**
 * Converts array of strings into record.
 *
 * @param {string[]} arr - The array of strings to convert to record.
 * @return {Record<string, string>} Returns the created record.
 */
export function toRecord(arr: string[]): Record<string, string> {
	const recordObject: Record<string, string> = {};
	arr.forEach(item => recordObject[item] = item)
	return recordObject;
}

/**
 * Gets the path the daily note for the given date has, or would have if it doesn't exist yet.
 */
export function getDailyNotePath(date: moment.Moment): string {
	const { folder, format } = getDailyNoteSettings();
	return normalizePath(`${folder ?? ""}/${date.format(format ?? "YYYY-MM-DD")}.md`);
}

/**
 * Gets the daily note file for the given date.
 *
 * @note This creates the daily note if it doesn't aldready exist.
 * @param {moment.Moment} date - The date to get file for.
 * @return {TFile} Returns the daily note file.
 */
export async function getDailyNoteFile(date: moment.Moment): Promise<TFile> {
	return getDailyNote(date, getAllDailyNotes()) ?? await createDailyNote(date);
}

/**
 * Get navbar id from view if it exists.
 *
 * @param {MarkdownView} view - The view to select the navbar from.
 * @return {string | null} The navbar id or null.
 */
export function selectNavbarFromView(view: View): string | null {
	const navbars = view.containerEl.getElementsByClassName("daily-note-navbar");
	if (navbars.length > 0) {
		const navbarEl = navbars[0];
		return navbarEl.getAttribute("daily-note-navbar-id");
	}
	return null;
}
