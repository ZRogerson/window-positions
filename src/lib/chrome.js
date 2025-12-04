// src/lib/chrome.js
// Functions for enumerating Chrome windows and reading titles/URLs

function extractDomain(url) {
	if (!url) return "";
	try {
		// Remove protocol (http://, https://, etc.)
		let domain = url.replace(/^https?:\/\//, "");
		// Remove www. prefix if present
		domain = domain.replace(/^www\./, "");
		// Get just the domain (everything before the first /)
		domain = domain.split("/")[0];
		// Remove port if present
		domain = domain.split(":")[0];
		return domain;
	} catch (e) {
		return "";
	}
}

function getChromeWindows() {
	try {
		const chrome = Application("Google Chrome");
		chrome.includeStandardAdditions = true;
		const windows = chrome.windows();

		// Use for...in to iterate Chrome windows (more reliable than count/index)
		const result = [];
		
		for (const winKey in windows) {
			try {
				const w = windows[winKey];
				if (!w) continue;
				
				// Filter: Skip minimized windows
				try {
					const minimized = w.minimized();
					if (minimized === true) {
						continue;
					}
				} catch (e) {
					// Property doesn't exist or can't be accessed - continue anyway
				}
				
				// Get bounds
				let bounds;
				try {
					bounds = w.bounds();
				} catch (e) {
					// Can't get bounds, skip
					continue;
				}
				
				// Get first tab (not active tab) and extract domain
				let domain = "";
				let title = w.name();
				try {
					const tabs = w.tabs();
					// Get first tab
					for (const tabKey in tabs) {
						const tab = tabs[tabKey];
						if (tab) {
							try {
								const url = tab.url();
								domain = extractDomain(url);
								title = tab.title() || title;
								break; // Only get first tab
							} catch (e) {
								// Skip this tab
							}
						}
					}
				} catch (e) {
					// Can't get tabs, continue with empty domain
				}
				
				result.push({
					id: w.id(),
					title: title,
					url: domain, // Store domain instead of full URL
					bounds: {
						x: Number(bounds.x) || 0,
						y: Number(bounds.y) || 0,
						width: Number(bounds.width) || 0,
						height: Number(bounds.height) || 0,
					},
					window: w,
				});
			} catch (e) {
				// Skip windows we can't access
				continue;
			}
		}
		
		return result;
	} catch (e) {
		return [];
	}
}

function findChromeWindowByUrl(urlPattern) {
	const windows = getChromeWindows();
	return windows.find((w) => w.url && w.url.includes(urlPattern));
}

function findChromeWindowByTitle(titlePattern) {
	const windows = getChromeWindows();
	return windows.find((w) => w.title && w.title.includes(titlePattern));
}

function getAllChromeWindowData() {
	const chromeWindows = getChromeWindows();
	const result = [];
	
	for (let i = 0; i < chromeWindows.length; i++) {
		const w = chromeWindows[i];
		result.push({
			app: "Google Chrome",
			title: w.title,
			url: w.url,
			bounds: w.bounds,
		});
	}
	
	return result;
}
