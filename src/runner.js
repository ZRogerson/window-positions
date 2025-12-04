// src/runner.js
// Main entry point - parses arguments and calls save/apply

// Flag to prevent dialog from showing multiple times
let commandExecuted = false;

function getArguments() {
	// Get arguments from process info
	// osascript passes: osascript, -l, JavaScript, script.jxa, arg1, arg2, ...
	const args = $.NSProcessInfo.processInfo.arguments;
	const jsArgs = [];
	for (let i = 0; i < args.count; i++) {
		jsArgs.push(args.objectAtIndex(i).js);
	}
	// Skip: osascript, -l, JavaScript, script.jxa
	return jsArgs.slice(4);
}

function executeCommand(command, layoutName) {
	// Prevent multiple executions
	if (commandExecuted) {
		return;
	}
	commandExecuted = true;

	if (command === "save") {
		// Now do the actual save (this takes time)
		// This will overwrite if layout exists
		const result = saveCurrentLayout(layoutName);
		
		if (result.success) {
			console.log(
				`Layout "${layoutName}" saved successfully (${result.windowCount} windows)`
			);
		} else {
			console.log(`Error saving layout: ${result.error}`);
		}
		// Script will exit naturally after this
		return;
	} else if (command === "apply") {
		const result = applyLayout(layoutName);
		if (result.success) {
			console.log(
				`Layout "${layoutName}" applied: ${result.applied}/${result.total} windows positioned`
			);
			if (result.failed > 0) {
				console.log(
					`Warning: ${result.failed} windows could not be found or positioned`
				);
			}
		} else {
			console.log(`Error applying layout: ${result.error}`);
		}
		// Script will exit naturally after this
		return;
	} else {
		console.log(`Unknown command: ${command}`);
		console.log("Usage: save <layoutName> | apply <layoutName>");
	}
}

function run(argv) {
	// Prevent multiple executions
	if (commandExecuted) {
		return;
	}

	// If no arguments provided, use interactive mode (like MacMost article)
	if (argv.length === 0) {
		const choice = chooseLayoutOrSave();
		if (choice) {
			executeCommand(choice.action, choice.layoutName);
			// executeCommand will exit, but just in case:
			return;
		}
		// User cancelled - script will exit naturally
		return;
	}

	// Command-line mode: parse arguments
	const command = argv[0];
	const layoutName = argv[1];

	if (!command) {
		console.log("Usage: save <layoutName> | apply <layoutName>");
		console.log("Or run without arguments for interactive mode");
		return;
	}

	if (!layoutName) {
		console.log("Error: Layout name required");
		console.log("Usage: save <layoutName> | apply <layoutName>");
		return;
	}

	executeCommand(command, layoutName);
}

// Entry point for JXA
run(getArguments());
