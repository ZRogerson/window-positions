// src/lib/storage.js
// Functions for reading/writing layout JSON files

function getLayoutsDirectory() {
	const fileManager = $.NSFileManager.defaultManager;
	
	// Get the directory where the script is located
	// When run via osascript, the script path is in arguments
	const args = $.NSProcessInfo.processInfo.arguments;
	let scriptPath = "";
	
	// Find the .jxa file in arguments (osascript -l JavaScript script.jxa ...)
	for (let i = 0; i < args.count; i++) {
		const arg = args.objectAtIndex(i).js;
		if (arg && arg.endsWith(".jxa")) {
			scriptPath = arg;
			break;
		}
	}
	
	if (scriptPath) {
		try {
			// Resolve relative paths to absolute
			let absoluteScriptPath = scriptPath;
			if (!scriptPath.startsWith("/")) {
				// Relative path - resolve against current working directory
				const currentDir = fileManager.currentDirectoryPath.js;
				absoluteScriptPath = currentDir + "/" + scriptPath;
			}
			
			// Get the directory containing the script (dist/)
			const scriptURL = $.NSURL.fileURLWithPath(absoluteScriptPath);
			const scriptDir = scriptURL.URLByDeletingLastPathComponent.path.js;
			// Go up one level to project root, then use layouts/
			const projectRootURL = scriptURL.URLByDeletingLastPathComponent.URLByDeletingLastPathComponent;
			const resolvedPath = projectRootURL.path.js;
			const layoutsPath = resolvedPath + "/layouts";
			
			// Verify the path exists or can be created
			if (fileManager.fileExistsAtPath(resolvedPath)) {
				return layoutsPath;
			}
		} catch (e) {
			console.log("Error resolving script path: " + e);
			// Fall through to fallback
		}
	}
	
	// Fallback: use current working directory + layouts
	// This works when run from the project directory
	const currentDir = fileManager.currentDirectoryPath.js;
	const fallbackPath = currentDir + "/layouts";
	
	// If current dir is dist/, go up one level
	if (currentDir.endsWith("/dist")) {
		const projectRoot = currentDir.substring(0, currentDir.length - 5);
		return projectRoot + "/layouts";
	}
	
	return fallbackPath;
}

function ensureLayoutsDirectory() {
	const dir = getLayoutsDirectory();
	const fileManager = $.NSFileManager.defaultManager;
	const dirURL = $.NSURL.fileURLWithPath(dir);

	// Check if directory already exists
	if (fileManager.fileExistsAtPath(dir)) {
		return true;
	}
	
	// Create directory - use MutablePointer for error parameter
	const error = $.NSMutablePointer.alloc.init;
	const success = fileManager.createDirectoryAtURLWithIntermediateDirectoriesAttributesError(
		dirURL,
		true,
		null,
		error
	);
	
	if (!success) {
		console.log("Failed to create directory: " + dir);
		if (error.value) {
			console.log("Error: " + error.value.localizedDescription.js);
		}
	}
	
	return success;
}

function getLayoutPath(layoutName) {
	return getLayoutsDirectory() + "/" + layoutName + ".json";
}

function layoutExists(layoutName) {
	const path = getLayoutPath(layoutName);
	const fileManager = $.NSFileManager.defaultManager;
	return fileManager.fileExistsAtPath(path);
}

function saveLayout(layoutName, layoutData) {
	try {
		ensureLayoutsDirectory();
		
		const path = getLayoutPath(layoutName);
		
		// Data from getAllChromeWindowData() and getAllWindows() is already clean
		// (plain JavaScript objects with strings and numbers)
		// No need for additional cleaning - JSON.stringify handles it
		const jsonStartTime = Date.now();
		const cleanData = {
			name: layoutData.name || "",
			savedAt: layoutData.savedAt || new Date().toISOString(),
			windows: layoutData.windows || [],
		};
		
		const jsonString = JSON.stringify(cleanData, null, 2);
		const jsonTime = Date.now() - jsonStartTime;
		if (jsonTime > 1) {
			console.log(`    - JSON stringify: ${jsonTime}ms`);
		}

		const data = $.NSString.alloc
			.initWithUTF8String(jsonString)
			.dataUsingEncoding($.NSUTF8StringEncoding);

		const writeResult = data.writeToFileAtomically(path, true);

		return writeResult;
	} catch (e) {
		console.log("Error in saveLayout: " + e);
		return false;
	}
}

function loadLayout(layoutName) {
	try {
		const path = getLayoutPath(layoutName);
		const fileManager = $.NSFileManager.defaultManager;

		if (!fileManager.fileExistsAtPath(path)) {
			return null;
		}

		const data = fileManager.contentsAtPath(path);
		const jsonString = $.NSString.alloc.initWithDataEncoding(
			data,
			$.NSUTF8StringEncoding
		).js;

		return JSON.parse(jsonString);
	} catch (e) {
		return null;
	}
}

function listLayouts() {
	try {
		const dir = getLayoutsDirectory();
		const fileManager = $.NSFileManager.defaultManager;

		ensureLayoutsDirectory();

		// contentsOfDirectoryAtPathError - error parameter can be null
		const files = fileManager.contentsOfDirectoryAtPathError(dir, null);
		if (!files) {
			return [];
		}

		const layouts = [];
		// JXA collections use .count, not .length
		const fileCount = files.count || 0;
		for (let i = 0; i < fileCount; i++) {
			const fileName = files.objectAtIndex(i).js;
			if (fileName && fileName.endsWith(".json")) {
				const layoutName = fileName.replace(".json", "");
				// Load layout to get metadata
				const layoutData = loadLayout(layoutName);
				if (layoutData) {
					layouts.push({
						name: layoutName,
						savedAt: layoutData.savedAt || "",
					});
				} else {
					// Fallback if we can't load metadata
					layouts.push({
						name: layoutName,
						savedAt: "",
					});
				}
			}
		}

		return layouts;
	} catch (e) {
		console.log("Error listing layouts: " + e);
		return [];
	}
}
