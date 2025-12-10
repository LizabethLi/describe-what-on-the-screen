# AI Web Reader (Chrome Extension)

This project is a Manifest V3 Chrome extension that helps users understand web pages through page-level and selection-based analysis. It supports three tasks: summarize, chart interpretation, and translation. The extension calls an HTTP API with `BASE_URL` and `BASE_TOKEN` to execute LLM-powered understanding.

## Features
- **Two modes:**
  - **Selection mode:** drag to capture an on-page region for screenshot-based analysis.
  - **Page mode:** collect structured DOM text from the current tab.
- **Three tasks:** summarize, chart interpretation, translation (with target language input).
- **Side panel output:** real-time status, results, and copy support.

## Project Structure
- `manifest.json`: Extension entry configuration.
- `src/background/`: Service worker handling user requests, screenshot capture, and API calls.
- `src/content/`: Content script for selection overlay, DOM extraction, and screenshot cropping.
- `src/popup/`: Popup UI for choosing mode and task.
- `src/sidepanel/`: Side panel that displays AI responses and statuses.
- `src/styles/`: Shared styling for popup and side panel.

## Configuration
Set your model endpoint credentials in `src/background/config.js`:
```js
export const BASE_URL = 'https://api.example.com/v1/chat/completions';
export const BASE_TOKEN = 'REPLACE_WITH_BASE_TOKEN';
export const MODEL = 'gpt-4o';
```

## Load the extension
1. Run `npm install` only if you plan to add tooling; no build step is required for this static MVP.
2. Open **chrome://extensions** and enable **Developer mode**.
3. Click **Load unpacked** and select the repository folder.
4. Pin the extension and open the popup to pick mode/task. The side panel will show statuses and AI output.

## Notes
- The extension requires permissions for `activeTab`, `tabs`, `scripting`, and `sidePanel` to capture screenshots, inject scripts, and show results.
- Screenshot-based selection uses `chrome.tabs.captureVisibleTab`; ensure the active tab is visible when capturing.
