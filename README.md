# Math Fact Team Quiz

A lightweight, browser-based addition facts quiz. Pick which addend pairs (1-10 by 1-10) you want to practice, then solve timed multiple-choice questions with live scoring.

<img src="Math Facts Game Area.png" alt="Game Play Area" width="400"> <img src="Math Facts Selection Screen.png" alt="Game Play Area" width="400">

## Quick start

- Open `index.html` in a browser. No build or install steps required.
- Select rows/columns or individual facts, then click **Start Game**.
- Answer each fact from the six options; correct/incorrect counters update live.

## Features

- Selective practice: choose any subset of 1-10 addend pairs via grid, rows, columns, or select-all.
- Drag-to-select: paint across grid cells or selector headers to toggle many at once.
- Multiple-choice flow: one fact at a time with six shuffled options and instant feedback.
- Scorekeeping: running totals of correct and incorrect answers.
- Responsive layout: adapts down to small screens; touch-friendly buttons.

## Controls

- **Select All / Clear All**: quick bulk selection.
- **Row/Column arrows**: toggle entire rows or columns; draggable for multi-row/col selection.
- **Grid cells**: click or drag to toggle specific facts.
- **Back to Selector**: return to change the practice set and reset the score.

## File structure

- `index.html` – markup for selector and quiz screens.
- `style.css` – layout, grid styling, and button visuals.
- `script.js` – game logic, selection handling, option generation, and scoring.

## Customization

- Change the addend range: adjust the loops in `createRowColSelectors` and `createAddendGrid` in `script.js`.
- Tweak option count: modify `desiredCount` in `generateOptions` in `script.js` (currently 6).
- Styling tweaks: edit `.options-grid`, `.option-btn`, and `.fact` in `style.css` for layout and sizing.

## Notes

- Everything runs client-side; works offline once loaded.
- Tested in modern Chromium-based browsers. If you see layout issues, reduce browser zoom or tweak the option button sizing in CSS.
