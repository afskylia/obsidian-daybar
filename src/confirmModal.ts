import { App, Modal, Setting } from "obsidian";

/**
 * Asks the user a yes/no question in a modal. Resolves to true only if they confirm.
 */
export function confirm(app: App, title: string, message: string, confirmText: string): Promise<boolean> {
	return new Promise(resolve => {
		const modal = new Modal(app);
		let confirmed = false;

		modal.titleEl.setText(title);
		modal.contentEl.createEl("p", { text: message });
		new Setting(modal.contentEl)
			.addButton(button => button
				.setButtonText("Cancel")
				.onClick(() => modal.close()))
			.addButton(button => button
				.setButtonText(confirmText)
				.setCta()
				.onClick(() => {
					confirmed = true;
					modal.close();
				}));

		modal.onClose = () => resolve(confirmed);
		modal.open();
	});
}
