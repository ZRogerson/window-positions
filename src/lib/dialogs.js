// src/lib/dialogs.js
// Interactive dialog functions for choosing layouts

function chooseLayoutOrSave() {
	const app = Application.currentApplication();
	app.includeStandardAdditions = true;

	const layouts = listLayouts();

	if (layouts.length === 0) {
		// No layouts exist, prompt to save
		return promptForLayoutName();
	}

	// Format layout names for display
	const layoutNames = [];
	for (let i = 0; i < layouts.length; i++) {
		layoutNames.push(layouts[i].name);
	}

	// Show dialog to choose existing layout or save new one
	try {
		const result = app.chooseFromList(layoutNames, {
			withPrompt: "Which window layout?",
			defaultItems: [layoutNames[0]],
			cancelButtonName: "Save New",
		});

		// chooseFromList returns false if cancelled, or an array with selected items
		if (result === false || result === null || result === undefined) {
			// User clicked "Save New" or Cancel
			return promptForLayoutName();
		}

		// User selected an existing layout
		// result is an array, get the first item
		const selectedLayout = Array.isArray(result) ? result[0] : result;
		return { action: "apply", layoutName: selectedLayout };
	} catch (e) {
		// Dialog was cancelled - user wants to save new
		return promptForLayoutName();
	}
}

function promptForLayoutName() {
	const app = Application.currentApplication();
	app.includeStandardAdditions = true;

	try {
		const result = app.displayDialog("Save current window layout as:", {
			defaultAnswer: "My Layout",
			withTitle: "Save Window Layout",
		});

		const layoutName = result.textReturned.trim();
		if (layoutName) {
			return { action: "save", layoutName: layoutName };
		}
		return null;
	} catch (e) {
		// User cancelled
		return null;
	}
}
