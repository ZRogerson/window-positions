# Window Positions Project - Agent Documentation

## Project Overview

This project generates a single compiled JXA (JavaScript for Automation) script that macOS Automator can run. The script saves and recalls window layouts for macOS applications.

## Project Structure

```
window-positions/
├── src/                    # Source code (modular)
│   ├── lib/
│   │   ├── chrome.js      # Chrome window enumeration and URL/title matching
│   │   ├── systemEvents.js # Window bounds operations via System Events
│   │   └── storage.js     # JSON file read/write operations
│   ├── layouts.js         # Save/load layout logic
│   └── runner.js          # Argument parsing and command dispatch
├── dist/                   # Build output
│   └── automator.jxa      # Single-file JXA script (generated)
├── build.js               # Build script (concatenates source files)
├── package.json           # Node.js project config
└── AGENT.md               # This file

```

## Core Requirements

### JXA Compatibility

- **NO Node.js APIs**: The bundled output must not use `require`, `module.exports`, `fs`, or any Node-specific APIs
- **Pure JXA**: Only JXA-compatible APIs like `Application()`, `ObjC.import()`, `$.NSFileManager`, etc.
- **Single File**: The build output (`dist/automator.jxa`) must be self-contained

### Commands Supported

**Interactive Mode** (no arguments - matches MacMost article behavior):

- Shows a dialog listing all saved layouts
- User can choose a layout to apply, or click "Save New" to save current layout
- If no layouts exist, automatically prompts to save

**Command-Line Mode**:

- `save <layoutName>` - Save current window layout to disk
- `apply <layoutName>` - Restore a saved window layout

### Layout Storage

- **Location**: `layouts/<name>.json` (in project root directory)
- **Format**: JSON with window metadata:
  - App name
  - Window title
  - Bounds (x, y, width, height)
  - URL (for Chrome windows)

### Window Matching Strategy

1. **Chrome windows**: Match by URL first, fallback to title
2. **Other apps**: Match by app name + window title

## Building the Project

```bash
npm run build
```

This runs `build.js`, which:

1. Reads all source files from `src/` in dependency order
2. Concatenates them into a single file
3. Outputs `dist/automator.jxa`

## Usage

### Command Line (osascript)

**Interactive Mode** (recommended for Automator):

```bash
# Shows dialog to choose layout or save new one
osascript -l JavaScript dist/automator.jxa
```

**Command-Line Mode**:

```bash
# Save current layout
osascript -l JavaScript dist/automator.jxa save dev

# Apply saved layout
osascript -l JavaScript dist/automator.jxa apply dev
```

### Automator Integration

**Recommended: Interactive Mode** (matches MacMost article):

1. **Create an Automator Quick Action**:
   - Open Automator → New Document → Quick Action
   - Set "Workflow receives" to "No Input"
   - Set "in" to "Any Application"
   - Add "Run Shell Script" action
   - Set shell to `/bin/bash`
   - Use command:
     ```bash
     osascript -l JavaScript /path/to/window-positions/dist/automator.jxa
     ```
   - Save as "Set Window Positions" (or any name)
   - The script will show a dialog to choose layouts or save new ones

2. **Alternative: Command-Line Mode**:
   - Use specific commands:
     ```bash
     osascript -l JavaScript /path/to/window-positions/dist/automator.jxa save dev
     ```
     ```bash
     osascript -l JavaScript /path/to/window-positions/dist/automator.jxa apply dev
     ```

3. **Alternative: Use "Run JavaScript" action**:
   - Copy contents of `dist/automator.jxa` into the action
   - For interactive mode, just run it: `run(getArguments())`
   - For specific commands: `run(["save", "dev"])` or `run(["apply", "dev"])`

4. **Bind to Keyboard Shortcut**:
   - Save workflow as "Application" or "Service"
   - Assign keyboard shortcut in System Preferences > Keyboard > Shortcuts

## Source Code Modules

### `src/lib/chrome.js`

- `getChromeWindows()` - Enumerate all Chrome windows with bounds and tab info
- `getAllChromeWindowData()` - Get Chrome windows in layout format
- `findChromeWindowByUrl(urlPattern)` - Find Chrome window by URL pattern
- `findChromeWindowByTitle(titlePattern)` - Find Chrome window by title pattern

### `src/lib/systemEvents.js`

- `getAllWindows()` - Get all windows from all processes
- `getWindowBounds(processName, windowTitle)` - Get bounds of a specific window
- `setWindowBounds(processName, windowTitle, bounds)` - Set window position and size
- `findWindowByAppAndTitle(appName, windowTitle)` - Find window object
- `findChromeWindowByUrlForApply(urlPattern)` - Find Chrome window for applying bounds
- `applyBoundsToChromeWindow(window, bounds)` - Apply bounds to Chrome window object

### `src/lib/storage.js`

- `getLayoutsDirectory()` - Get path to layouts directory
- `ensureLayoutsDirectory()` - Create layouts directory if missing
- `saveLayout(layoutName, layoutData)` - Save layout JSON to disk
- `loadLayout(layoutName)` - Load layout JSON from disk
- `listLayouts()` - List all saved layout names

### `src/lib/dialogs.js`

- `chooseLayoutOrSave()` - Show dialog to choose existing layout or save new one
- `promptForLayoutName()` - Prompt user for layout name when saving

### `src/layouts.js`

- `saveCurrentLayout(layoutName)` - Capture current windows and save to disk
- `applyLayout(layoutName)` - Load layout and restore window positions

### `src/runner.js`

- `getArguments()` - Parse command-line arguments from JXA
- `executeCommand(command, layoutName)` - Execute save or apply command
- `run(argv)` - Main entry point, supports both interactive and command-line modes

## Development Notes

### Adding New Features

1. **New module**: Add file to `src/lib/` or `src/`
2. **Update build.js**: Add file to the `files` array in dependency order
3. **Rebuild**: Run `npm run build`
4. **Test**: Test with `osascript -l JavaScript dist/automator.jxa <command>`

### JXA Limitations

- No ES6 modules (`import`/`export`)
- No Node.js APIs (`require`, `fs`, `path`, etc.)
- Use `ObjC.import()` for Foundation/AppKit APIs
- Use `Application()` for scripting bridge apps
- Use `$.NSFileManager` for file operations
- Arguments come from `$.NSProcessInfo.processInfo.arguments`

### Window Matching Challenges

- Window titles can change (e.g., Chrome tabs)
- URLs are more stable identifiers for Chrome windows
- Some windows may not be accessible via System Events
- Window matching may fail if:
  - Window was closed
  - Title changed
  - App name changed
  - Multiple windows with same title

### Testing

Test the built script:

```bash
# Save a layout
osascript -l JavaScript dist/automator.jxa save test

# Check the saved file
cat layouts/test.json

# Apply the layout
osascript -l JavaScript dist/automator.jxa apply test
```

## Future Enhancements

Potential improvements:

- [ ] Support for multiple displays/displays metadata
- [ ] Window state (minimized/maximized)
- [ ] Window ordering/z-index
- [ ] Layout validation/verification
- [ ] List available layouts command
- [ ] Delete layout command
- [ ] Partial matching for window titles
- [ ] Support for more browsers (Safari, Firefox, etc.)

## Project State

**Last Updated**: [Update this when making changes]

**Current Status**:

- ✅ Modular source code structure
- ✅ Build system (simple concatenation)
- ✅ Save/load functionality
- ✅ Chrome window URL matching
- ✅ System Events window operations
- ✅ JSON storage

**Known Issues**: None currently

**Recent Changes**:

- Initial project setup
- Created modular source structure
- Implemented save/apply commands
- Set up build system
- Added interactive dialog mode (matches MacMost article behavior)
- Added Prettier and ESLint integration

---

**Note for Future Agents**: When making changes to this project, update the "Project State" section above with:

- What was changed
- Any new features added
- Any issues discovered or fixed
- Update the "Last Updated" timestamp
