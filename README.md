# Spinorama Filter and Sort Chrome Extension

A Chrome extension that enhances the [Spinorama.org](https://www.spinorama.org/scores.html) speaker scores page with advanced filtering and sorting capabilities.

## Features

- **Advanced Filtering**: Filter speakers by multiple criteria simultaneously:
  - Price ($)
  - CP (Cost Performance: Tone / Price * 100)
  - -3dB (Hz)
  - Flatness
  - Tone Score
  - w/sub, w/eq, w/both scores
- **Sorting**: Sort any column (including the new CP column) in ascending or descending order by clicking the header arrows (▲/▼).
- **Cost Performance (CP) Column**: Automatically calculates and displays a "CP" score for each speaker, helping you find the best value for money.
- **Floating UI**: A draggable, always-visible control panel for easy access to filters.
- **Dynamic Content Handling**: Automatically detects and processes new content as you scroll or interact with the page.

## Installation

1.  **Download or Clone** this repository to your local machine.
2.  Open Google Chrome and navigate to `chrome://extensions`.
3.  Enable **Developer mode** by toggling the switch in the top-right corner.
4.  Click the **Load unpacked** button in the top-left corner.
5.  Select the directory containing this extension (the folder with `manifest.json`).
6.  The extension should now appear in your list of installed extensions.

## Usage

1.  Visit the [Spinorama Speaker Scores page](https://www.spinorama.org/scores.html).
2.  The **Spinorama Filters** panel will appear automatically (defaulting to the top-right).
3.  **Filtering**:
    - Enter minimum and/or maximum values in the input fields for any category.
    - Click **Apply** to filter the list.
    - Click **Reset** to clear all filters and show all speakers.
4.  **Sorting**:
    - Click the **▲** or **▼** arrows next to any column header to sort the table.
5.  **Moving the UI**:
    - Click and drag the header of the filter panel ("Spinorama Filters") to move it anywhere on the screen.

## Development

- **`manifest.json`**: Extension configuration.
- **`content.js`**: Main logic for UI injection, DOM manipulation, filtering, and sorting.

## License

[MIT License](LICENSE)
