// src/lib/systemEvents.js
// Functions for window bounds operations using System Events

function getWindowBounds(processName, windowTitle) {
	try {
		const se = Application("System Events");
		const proc = se.applicationProcesses.byName(processName);
		if (!proc) return null;

		const windows = proc.windows();
		if (!windows) return null;

		// Use for...in to iterate windows
		for (const winKey in windows) {
			const window = windows[winKey];
			if (!window) continue;

			try {
				if (window.title() === windowTitle) {
					const position = window.position();
					const size = window.size();

					// position and size are arrays
					return {
						x: Number(position[0]) || 0,
						y: Number(position[1]) || 0,
						width: Number(size[0]) || 0,
						height: Number(size[1]) || 0,
					};
				}
			} catch (e) {
				continue;
			}
		}

		return null;
	} catch (e) {
		return null;
	}
}

function setWindowBounds(processName, windowIndex, bounds) {
	try {
		const se = Application("System Events");
		const proc = se.applicationProcesses.byName(processName);
		if (!proc) return false;

		const windows = proc.windows();
		if (!windows) return false;

		// Match by window index instead of title
		let currentIndex = 0;
		for (const winKey in windows) {
			const window = windows[winKey];
			if (!window) continue;

			try {
				// Skip minimized windows when counting
				const minimized = window.minimized();
				if (minimized === true) {
					continue;
				}
			} catch (e) {
				// Continue if we can't check minimized
			}

			if (currentIndex === windowIndex) {
				// Found the window at the matching index
				// position and size are set as arrays [x, y] and [width, height]
				window.position = [bounds.x, bounds.y];
				window.size = [bounds.width, bounds.height];
				return true;
			}
			currentIndex++;
		}

		return false;
	} catch (e) {
		return false;
	}
}

function getAllWindows() {
	const windows = [];
	const appWindowCounts = {}; // Track window count per app for indexing
	try {
		const se = Application("System Events");

		// Try accessing processes differently - use applicationProcesses property
		let allProcesses;
		try {
			allProcesses = se.applicationProcesses;
		} catch (e) {
			try {
				allProcesses = se.processes();
			} catch (e2) {
				console.log("Can't access processes: " + e2);
				return windows;
			}
		}

		// Try to iterate using for...in which works with JXA collections
		let visibleCount = 0;
		let processCount = 0;

		for (const procKey in allProcesses) {
			try {
				processCount++;
				const proc = allProcesses[procKey];
				if (!proc) continue;

				// Check if process is visible (on active space)
				let isVisible = true;
				try {
					const visible = proc.visible();
					isVisible = visible === true || visible === undefined;
				} catch (e) {
					// Can't check visibility - assume visible
					isVisible = true;
				}

				if (!isVisible) continue;
				visibleCount++;

				const appName = proc.name();
				if (!appName) continue;

				// Skip Chrome - we handle it separately with URL info
				if (appName === "Google Chrome") continue;

				const procWindows = proc.windows();
				if (!procWindows) continue;

				// Initialize window count for this app
				if (!appWindowCounts[appName]) {
					appWindowCounts[appName] = 0;
				}

				// Iterate windows using for...in (more reliable for JXA)
				for (const winKey in procWindows) {
					try {
						const win = procWindows[winKey];
						if (!win) continue;

						// Quick check - try to get title first (cheapest operation)
						let title;
						try {
							title = win.title();
						} catch (e) {
							continue; // Can't get title, skip
						}

						if (!title) continue; // Skip windows without titles

						// Filter: Skip minimized windows (not on active space)
						// Check minimized property carefully - it may not exist or may throw
						try {
							const minimized = win.minimized();
							if (minimized === true) {
								continue;
							}
						} catch (e) {
							// Property doesn't exist or can't be accessed - continue anyway
							// This is normal for some window types
						}

						// Get position and size
						// Note: position() and size() return arrays [x, y] and [width, height]
						let position, size;
						try {
							position = win.position();
							size = win.size();
						} catch (e) {
							// Can't get bounds, skip this window
							continue;
						}

						// Extract numeric values safely from arrays
						// position is [x, y], size is [width, height]
						const windowIndex = appWindowCounts[appName];
						appWindowCounts[appName]++;
						
						windows.push({
							app: appName,
							title: String(title),
							index: windowIndex, // Track window index within this app (0-based)
							bounds: {
								x: Number(position[0]) || 0,
								y: Number(position[1]) || 0,
								width: Number(size[0]) || 0,
								height: Number(size[1]) || 0,
							},
						});
					} catch (e) {
						// Skip windows we can't access - don't log to avoid spam
						continue;
					}
				}
			} catch (e) {
				// Skip processes we can't access - don't log to avoid spam
				continue;
			}
		}
	} catch (e) {
		// System Events error - log but don't fail completely
		// This might happen if System Events can't be accessed
		console.log("Error in getAllWindows: " + e);
	}

	return windows;
}

function findWindowByAppAndTitle(appName, windowTitle) {
	try {
		const se = Application("System Events");
		const proc = se.applicationProcesses.byName(appName);
		if (!proc) return null;

		const windows = proc.windows();
		if (!windows) return null;

		// Use for...in to iterate windows
		for (const winKey in windows) {
			const window = windows[winKey];
			if (!window) continue;

			try {
				if (window.title() === windowTitle) {
					return window;
				}
			} catch (e) {
				// Skip windows we can't access
				continue;
			}
		}

		return null;
	} catch (e) {
		return null;
	}
}

function findChromeWindowByUrlForApply(domainPattern) {
	try {
		const chrome = Application("Google Chrome");
		const windows = chrome.windows();

		// Use for...in to iterate Chrome windows
		for (const winKey in windows) {
			const w = windows[winKey];
			if (!w) continue;

			try {
				// Get the first tab and extract domain
				const tabs = w.tabs();
				if (!tabs) continue;

				// Get first tab from tabs collection
				let firstTab = null;
				for (const tabKey in tabs) {
					firstTab = tabs[tabKey];
					break; // Get first tab only
				}

				if (firstTab && firstTab.url()) {
					const url = firstTab.url();
					// Extract domain from URL
					let domain = url.replace(/^https?:\/\//, "");
					domain = domain.replace(/^www\./, "");
					domain = domain.split("/")[0];
					domain = domain.split(":")[0];
					
					// Match by domain (case-insensitive)
					if (domain && domain.toLowerCase() === domainPattern.toLowerCase()) {
						return w;
					}
				}
			} catch (e) {
				// Skip windows we can't access
				continue;
			}
		}
		return null;
	} catch (e) {
		return null;
	}
}

function applyBoundsToChromeWindow(window, bounds) {
	try {
		window.bounds = {
			x: bounds.x,
			y: bounds.y,
			width: bounds.width,
			height: bounds.height,
		};
		return true;
	} catch (e) {
		return false;
	}
}
