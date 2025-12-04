# Window Positions

Save and restore macOS window layouts using JXA (JavaScript for Automation) and Automator. Vibe coded without review.

## Quick Start

1. **Build the script**:

   ```bash
   npm run build
   ```

2. **Interactive mode** (recommended for Automator):

   ```bash
   osascript -l JavaScript dist/automator.jxa
   ```

   Shows a dialog to choose existing layouts or save a new one.

3. **Command-line mode**:

   ```bash
   # Save a layout
   osascript -l JavaScript dist/automator.jxa save dev

   # Apply a layout
   osascript -l JavaScript dist/automator.jxa apply dev
   ```

## Installation

```bash
npm install
```

## Usage

### Interactive Mode (Recommended)

Run without arguments to show a dialog:

```bash
osascript -l JavaScript dist/automator.jxa
```

This matches the behavior described in the [MacMost article](https://macmost.com/saving-and-recalling-window-positions-with-automator.html) - shows a list of saved layouts to choose from, or allows saving a new layout.

### Command Line Mode

```bash
# Save current window layout
osascript -l JavaScript dist/automator.jxa save <layoutName>

# Restore a saved layout
osascript -l JavaScript dist/automator.jxa apply <layoutName>
```

### Automator Integration

#### Interactive Mode (Choose or Save Layouts)

1. Open Automator → New Document → Quick Action
2. Set "Workflow receives" to "No Input" and "in" to "Any Application"
3. Add a "Run Shell Script" action
4. Enter:
   ```bash
   osascript -l JavaScript /path/to/window-positions/dist/automator.jxa
   ```
5. Save as "Window Positions" (or any name)
6. Assign a keyboard shortcut in System Preferences > Keyboard > Shortcuts > Services

#### Keyboard Shortcuts for Specific Layouts

To assign a keyboard shortcut to a specific layout:

1. Open Automator → New Document → Quick Action
2. Set "Workflow receives" to "No Input" and "in" to "Any Application"
3. Add a "Run Shell Script" action
4. Enter (replace `dev` with your layout name):
   ```bash
   osascript -l JavaScript /path/to/window-positions/dist/automator.jxa apply dev
   ```
5. Save as "Apply Dev Layout" (or any descriptive name)
6. Assign a keyboard shortcut in System Preferences > Keyboard > Shortcuts > Services

You can create multiple Quick Actions, each applying a different layout, and assign different keyboard shortcuts to each one.

#### Saving/Overwriting Layouts

**Via CLI** (overwrites existing layouts):
```bash
osascript -l JavaScript dist/automator.jxa save <layoutName>
```

**Via Interactive Mode** (no arguments):
```bash
osascript -l JavaScript dist/automator.jxa
```
Shows a dialog to choose existing layouts or save a new one.

## How It Works

- **Saving**: Captures all open windows (including Chrome tabs with URLs) and saves their positions to `layouts/<name>.json` in the project directory
- **Applying**: Matches windows by app name + title (or URL for Chrome) and restores their saved positions

## Layout Storage

Layouts are stored as JSON files in:

```
layouts/
```

This folder is located in the project root directory and is ignored by git.

Each layout file contains:

- Window app names
- Window titles
- Window bounds (x, y, width, height)
- URLs for Chrome windows (for reliable matching)

## Development

See `AGENT.md` for detailed development documentation.

## License

ISC
