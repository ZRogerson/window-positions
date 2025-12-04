// build.js
// Simple bundler that concatenates all source files into a single JXA script

const fs = require("fs");
const path = require("path");

const srcDir = path.join(__dirname, "src");
const distDir = path.join(__dirname, "dist");

// Ensure dist directory exists
if (!fs.existsSync(distDir)) {
	fs.mkdirSync(distDir, { recursive: true });
}

// Order of files to bundle (dependencies first)
const files = [
	"lib/storage.js",
	"lib/chrome.js",
	"lib/systemEvents.js",
	"lib/dialogs.js",
	"layouts.js",
	"runner.js",
];

let bundle = "";

// Add JXA header/imports
bundle += `// Window Layout Manager - Compiled JXA Script
// Generated: ${new Date().toISOString()}
// Usage: osascript -l JavaScript dist/automator.jxa save <layoutName>
//        osascript -l JavaScript dist/automator.jxa apply <layoutName>

ObjC.import("Foundation");
ObjC.import("AppKit");

`;

// Bundle all files
files.forEach((file) => {
	const filePath = path.join(srcDir, file);
	if (fs.existsSync(filePath)) {
		const content = fs.readFileSync(filePath, "utf8");
		bundle += `\n// ===== ${file} =====\n`;
		bundle += content;
		bundle += "\n";
	} else {
		console.warn(`Warning: File not found: ${filePath}`);
	}
});

// Write bundled file
const outputPath = path.join(distDir, "automator.jxa");
fs.writeFileSync(outputPath, bundle, "utf8");

console.log(`✓ Built: ${outputPath}`);
console.log(`  Size: ${(bundle.length / 1024).toFixed(2)} KB`);
