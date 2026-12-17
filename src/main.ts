import { App, Plugin, TFile, Notice, MarkdownView, WorkspaceLeaf } from 'obsidian';
import { DailyNoteNavbarSettings, DEFAULT_SETTINGS, DailyNoteNavbarSettingTab } from './settings';
import { FileOpenType } from './types';
import { getDateFromDailyNote, getDailyNoteFile, hideChildren, showChildren, selectNavbarFromView } from './utils';
import DailyNoteNavbar from './dailyNoteNavbar/dailyNoteNavbar';

/**
 * The parts of Obsidian's undocumented plugin internals that Daybar reads.
 */
type AppWithPluginInternals = App & {
	internalPlugins: {
		plugins: Record<string, { enabled: boolean } | undefined>;
	};
	plugins: {
		enabledPlugins: Set<string>;
		getPlugin(id: string): { settings?: { daily?: { enabled?: boolean } } } | null;
	};
};

/**
 * This class is the actual Obsidian plugin.
 */
export default class DailyNoteNavbarPlugin extends Plugin {
	settings: DailyNoteNavbarSettings = { ...DEFAULT_SETTINGS };
	navbars: Record<string, DailyNoteNavbar> = {};
	nextNavbarId = 0;
	dependencyNoticeShown = false;

	async onload() {
		await this.loadSettings();
		this.addSettingTab(new DailyNoteNavbarSettingTab(this.app, this));
		this.app.workspace.onLayoutReady(() => {
			this.warnIfOriginalNavbarEnabled();
			this.app.workspace.iterateAllLeaves(leaf => this.addDailyNoteNavbar(leaf));
		});
		this.registerEvent(this.app.workspace.on("active-leaf-change", leaf => {
			if (leaf) {
				this.addDailyNoteNavbar(leaf);
			}
		}));
		this.registerEvent(this.app.workspace.on("css-change", () => this.rerenderNavbars()));
		this.registerEvent(this.app.vault.on("create", () => this.rerenderNavbars()));
		this.registerEvent(this.app.vault.on("rename", () => this.rerenderNavbars()));
		this.registerEvent(this.app.vault.on("delete", () => this.rerenderNavbars()));
		this.registerEvent(this.app.metadataCache.on("changed", (file: TFile) => {
			if (this.settings.highlightDays && getDateFromDailyNote(file).isValid()) {
				this.rerenderNavbars();
			}
		}));
	}

	addDailyNoteNavbar(leaf: WorkspaceLeaf) {
		if (!this.hasDependencies()) {
			return;
		}

		// Check for markdown view and file
		const markdownLeaves = this.app.workspace.getLeavesOfType("markdown");
		if (!markdownLeaves.includes(leaf)) {
			return;
		}
		const view = leaf.view as MarkdownView;
		const activeFile = view.file;
		if (!activeFile) {
			return;
		}

		// Get view header title container
		const viewHeaderTitleContainers = view.containerEl.getElementsByClassName("view-header-title-container");
		if (viewHeaderTitleContainers.length !== 1) {
			return;
		}
		const titleContainerEl = viewHeaderTitleContainers[0] as HTMLElement;

		// Get navbar if one is attached to the view
		const navbarId = selectNavbarFromView(view);
		const navbar = navbarId ? this.getNavbar(navbarId) : null;

		// Check if file is a daily note file or a normal file
		const fileDate = getDateFromDailyNote(activeFile);
		if (!fileDate.isValid()) {
			if (navbar) {
				this.removeNavbar(navbar.id);
			}
			return;
		}
		
		if (navbar) {
			// Reuse navbar for new file
			navbar.rerender();
		} else {
			hideChildren(titleContainerEl);
			this.createNavbar(view, titleContainerEl, fileDate);
		}
	}

	createNavbar(view: MarkdownView, parentEl: HTMLElement, date: moment.Moment): DailyNoteNavbar {
		const navbarId = `${this.nextNavbarId++}`;
		const navbar = new DailyNoteNavbar(this, navbarId, view, parentEl, date);
		this.navbars[navbarId] = navbar;
		return navbar;
	}

	removeNavbar(id: string) {
		const navbar = this.navbars[id];
		if (!navbar) {
			return;
		}
		navbar.closeCalendar();
		navbar.calendarButtonEl.remove();
		navbar.parentEl.removeChild(navbar.containerEl);
		showChildren(navbar.parentEl);
		delete this.navbars[id];
	}

	onunload() {
		for (const id of Object.keys(this.navbars)) {
			this.removeNavbar(id);
		}
	}

	getNavbar(id: string): DailyNoteNavbar | undefined {
		return this.navbars[id];
	}

	rerenderNavbars() {
		for (const navbar of Object.values(this.navbars)) {
			navbar.rerender();
		}
	}

	async openDailyNote(date: moment.Moment, openType: FileOpenType) {
		const dailyNote = await getDailyNoteFile(date);
		await this.openFile(dailyNote, openType);
	}

	async openFile(file: TFile, openType: FileOpenType) {
		switch (openType) {
			case "New window":
				await this.app.workspace
					.getLeaf("window")
					.openFile(file, { active: this.settings.setActive });
				return;
			case "New tab":
				await this.app.workspace
					.getLeaf("tab")
					.openFile(file, { active: this.settings.setActive });
				return;
			case "Split right":
				await this.app.workspace
					.getLeaf("split", "vertical")
					.openFile(file, { active: this.settings.setActive });
				return;
			case "Split down":
				await this.app.workspace
					.getLeaf("split", "horizontal")
					.openFile(file, { active: this.settings.setActive });
				return;
			case "Active":
				await this.app.workspace
					.getLeaf()
					.openFile(file, { active: true });
				break;
		}
	}

	/**
	 * Whether the note's highlight property has the highlight value (true or false), when highlighting is enabled.
	 */
	isHighlighted(file: TFile | null): boolean {
		if (!this.settings.highlightDays || !file) {
			return false;
		}
		const frontmatter = this.app.metadataCache.getFileCache(file)?.frontmatter;
		return frontmatter?.[this.settings.highlightProperty] === this.settings.highlightValue;
	}

	hasDependencies() {
		const app = this.app as AppWithPluginInternals;
		const dailyNotesPlugin = app.internalPlugins.plugins["daily-notes"];
		const periodicNotes = app.plugins.getPlugin("periodic-notes");

		if (!dailyNotesPlugin && !periodicNotes) {
			this.showDependencyNotice("Daybar: Install Periodic Notes or Daily Notes");
			return false;
		}

		if (dailyNotesPlugin && dailyNotesPlugin.enabled) {
			return true;
		} else if (periodicNotes && periodicNotes.settings?.daily?.enabled) {
			return true;
		}

		this.showDependencyNotice("Daybar: Enable Periodic Notes or Daily Notes");
		return false;
	}

	/**
	 * Daybar is a fork of the Daily Note Navbar plugin. Both put a navbar in the same spot in the note header.
	 */
	warnIfOriginalNavbarEnabled() {
		const app = this.app as AppWithPluginInternals;
		if (app.plugins.enabledPlugins.has("daily-note-navbar")) {
			new Notice("Daybar: The Daily Note Navbar plugin is also enabled. Both add a navbar to the note header, so disable one of them.", 10000);
		}
	}

	/**
	 * Shows the missing dependency notice only once per session, as it would otherwise pop up on every tab switch.
	 */
	showDependencyNotice(message: string) {
		if (!this.dependencyNoticeShown) {
			new Notice(message);
			this.dependencyNoticeShown = true;
		}
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData() as Partial<DailyNoteNavbarSettings>);
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}

