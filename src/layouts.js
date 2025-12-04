// src/layouts.js
// Save/load logic for window layouts

function saveCurrentLayout(layoutName) {
	try {
		// Get Chrome windows with URL info
		const chromeWindows = getAllChromeWindowData() || [];

		// Get all other windows (Chrome already filtered out in getAllWindows)
		const allWindows = getAllWindows() || [];
		
		// Combine arrays efficiently
		const windows = chromeWindows.concat(allWindows);
		
		const layoutData = {
			name: layoutName,
			savedAt: new Date().toISOString(),
			windows: windows,
		};

		const saveResult = saveLayout(layoutName, layoutData);
		
		if (saveResult) {
			return { success: true, windowCount: windows.length };
		} else {
			return { success: false, error: "Failed to save layout" };
		}
	} catch (e) {
		console.log("Error in saveCurrentLayout: " + e);
		return { success: false, error: "Exception: " + e };
	}
}

function applyLayout(layoutName) {
	const layoutData = loadLayout(layoutName);
	if (!layoutData || !layoutData.windows) {
		return { success: false, error: "Layout not found" };
	}

	let appliedCount = 0;
	let failedCount = 0;

	// Use regular for loop instead of forEach for better performance
	const windowCount = layoutData.windows.length;
	for (let i = 0; i < windowCount; i++) {
		const windowInfo = layoutData.windows[i];
		let success = false;

		if (windowInfo.app === "Google Chrome" && windowInfo.url) {
			// For Chrome windows, match by domain only (ignore title)
			const chromeWindow = findChromeWindowByUrlForApply(windowInfo.url);
			if (chromeWindow) {
				success = applyBoundsToChromeWindow(chromeWindow, windowInfo.bounds);
			}
			// No fallback - only match by domain
		} else {
			// For other apps, match by app name and window index (not title, which can change)
			const windowIndex = windowInfo.index !== undefined ? windowInfo.index : 0;
			success = setWindowBounds(
				windowInfo.app,
				windowIndex,
				windowInfo.bounds
			);
		}

		if (success) {
			appliedCount++;
		} else {
			failedCount++;
		}
	}

	return {
		success: true,
		applied: appliedCount,
		failed: failedCount,
		total: layoutData.windows.length,
	};
}
