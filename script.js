// Game State
const gameState = {
    selectedAddends: new Set(),
    correctCount: 0,
    incorrectCount: 0,
    currentFact: null,
    currentOptions: null,
    answered: false,
    isDragging: false,
    dragMode: null, // 'check' or 'uncheck'
    dragPending: false,
    dragStartX: 0,
    dragStartY: 0,
    dragStartCheckbox: null,
    dragApplyFn: null
};

// DOM Elements
const selectorScreen = document.getElementById('selectorScreen');
const quizScreen = document.getElementById('quizScreen');
const gridContainer = document.getElementById('gridContainer');
const startGameBtn = document.getElementById('startGameBtn');
const backBtn = document.getElementById('backBtn');
const selectAllBtn = document.getElementById('selectAllBtn');
const clearAllBtn = document.getElementById('clearAllBtn');
const selectAllToggle = document.getElementById('selectAllToggle');
const selectionCount = document.getElementById('selectionCount');
const factDisplay = document.getElementById('factDisplay');
const optionsContainer = document.getElementById('optionsContainer');
const correctCountDisplay = document.getElementById('correctCount');
const incorrectCountDisplay = document.getElementById('incorrectCount');

// Create row and column selectors
function createRowColSelectors() {
    const rowSelectors = document.getElementById('rowSelectors');
    const colSelectors = document.getElementById('colSelectors');

    rowSelectors.innerHTML = '';
    colSelectors.innerHTML = '';
    
    // Row selectors (1-10 for first addend)
    for (let i = 1; i <= 10; i++) {
        const cell = document.createElement('div');
        cell.className = 'selector-cell';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'selector-toggle';
        checkbox.id = `row-toggle-${i}`;
        checkbox.dataset.row = String(i);
        checkbox.addEventListener('change', () => toggleRow(i));

        const label = document.createElement('label');
        label.className = 'selector-label selector-label--row';
        label.htmlFor = `row-toggle-${i}`;
        label.title = `Toggle row ${i}`;

        // Drag across row selectors to bulk apply multiple rows
        label.addEventListener('mousedown', (e) => startDragOnCell(e, checkbox, applyRowSelector, true));
        label.addEventListener('mouseenter', () => dragOverCell(checkbox));
        label.addEventListener('click', (e) => e.preventDefault());

        cell.appendChild(checkbox);
        cell.appendChild(label);
        rowSelectors.appendChild(cell);
    }
    
    // Column selectors (1-10 for second addend)
    for (let j = 1; j <= 10; j++) {
        const cell = document.createElement('div');
        cell.className = 'selector-cell';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'selector-toggle';
        checkbox.id = `col-toggle-${j}`;
        checkbox.dataset.col = String(j);
        checkbox.addEventListener('change', () => toggleCol(j));

        const label = document.createElement('label');
        label.className = 'selector-label selector-label--col';
        label.htmlFor = `col-toggle-${j}`;
        label.title = `Toggle column ${j}`;

        // Drag across column selectors to bulk apply multiple columns
        label.addEventListener('mousedown', (e) => startDragOnCell(e, checkbox, applyColSelector, true));
        label.addEventListener('mouseenter', () => dragOverCell(checkbox));
        label.addEventListener('click', (e) => e.preventDefault());

        cell.appendChild(checkbox);
        cell.appendChild(label);
        colSelectors.appendChild(cell);
    }
}

// Initialize the app
function init() {
    createRowColSelectors();
    createAddendGrid();
    attachEventListeners();
    updateSelectionCount();
}

// Create 10x10 checkbox grid
function createAddendGrid() {
    gridContainer.innerHTML = '';
    let cellId = 0;
    for (let i = 1; i <= 10; i++) {
        for (let j = 1; j <= 10; j++) {
            cellId++;
            const wrapper = document.createElement('div');
            wrapper.className = 'checkbox-wrapper';
            
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.id = `addend-${cellId}`;
            checkbox.dataset.addend1 = i;
            checkbox.dataset.addend2 = j;
            
            const label = document.createElement('label');
            label.htmlFor = `addend-${cellId}`;
            label.className = 'checkbox-label';
            label.textContent = `${i}+${j}`;
            
            checkbox.addEventListener('change', updateSelectionCount);

            // Drag-select must bind to the visible label (input is hidden)
            label.addEventListener('mousedown', (e) => startDragOnCell(e, checkbox, applyFactCell));
            label.addEventListener('mouseenter', () => dragOverCell(checkbox));
            label.addEventListener('click', (e) => {
                // We manage toggling manually; stop native label toggle.
                e.preventDefault();
            });
            
            wrapper.appendChild(checkbox);
            wrapper.appendChild(label);
            gridContainer.appendChild(wrapper);
        }
    }
}

// Update selection count display
function updateSelectionCount() {
    const checkboxes = document.querySelectorAll('#gridContainer input[type="checkbox"]:checked');
    gameState.selectedAddends = new Set();
    
    checkboxes.forEach(cb => {
        const pair = `${cb.dataset.addend1},${cb.dataset.addend2}`;
        gameState.selectedAddends.add(pair);
    });
    
    selectionCount.textContent = `Selected: ${gameState.selectedAddends.size}`;
    startGameBtn.disabled = gameState.selectedAddends.size === 0;
    updateRowColCheckboxes();
    updateSelectAllBox();
}

// Select all addends
function selectAll() {
    document.querySelectorAll('#gridContainer input[type="checkbox"]').forEach(cb => {
        cb.checked = true;
    });
    updateSelectionCount();
}

// Clear all addends
function clearAll() {
    document.querySelectorAll('#gridContainer input[type="checkbox"]').forEach(cb => {
        cb.checked = false;
    });
    updateSelectionCount();
}

// Attach event listeners
function attachEventListeners() {
    startGameBtn.addEventListener('click', startGame);
    backBtn.addEventListener('click', backToSelector);
    selectAllBtn.addEventListener('click', selectAll);
    clearAllBtn.addEventListener('click', clearAll);
    selectAllToggle.addEventListener('change', toggleSelectAll);
    document.addEventListener('mouseup', endDrag);
    document.addEventListener('mousemove', maybeStartDragFromMove);

    // Let the corner (select-all) participate in drag like other selector cells
    const selectAllLabel = document.querySelector('label[for="selectAllToggle"]');
    if (selectAllLabel) {
        selectAllLabel.addEventListener('mousedown', (e) => startDragOnCell(e, selectAllToggle, applySelectAll, true));
        selectAllLabel.addEventListener('click', (e) => e.preventDefault());
    }
}

// Start the game
function startGame() {
    gameState.correctCount = 0;
    gameState.incorrectCount = 0;
    updateScoreDisplay();
    showScreen('quiz');
    generateNewFact();
}

// Generate a new fact
function generateNewFact() {
    gameState.answered = false;
    
    const pairs = Array.from(gameState.selectedAddends);
    const randomPair = pairs[Math.floor(Math.random() * pairs.length)];
    const [addend1, addend2] = randomPair.split(',').map(Number);
    
    gameState.currentFact = {
        addend1,
        addend2,
        answer: addend1 + addend2
    };
    
    generateOptions();
    displayFact();
    displayOptions();
}

// Generate answer options (1 correct + 5 wrong)
function generateOptions() {
    const desiredCount = 6;
    const correctAnswer = gameState.currentFact.answer;

    // Candidate wrong answers
    const candidateSet = new Set();

    // Start with sums from the selected addend pairs
    const pairs = Array.from(gameState.selectedAddends);
    pairs.forEach(pair => {
        const [a, b] = pair.split(',').map(Number);
        const sum = a + b;
        if (sum !== correctAnswer) candidateSet.add(sum);
    });

    // Add all other possible sums (2-20) to widen the pool
    for (let n = 2; n <= 20; n++) {
        if (n !== correctAnswer) candidateSet.add(n);
    }

    // Shuffle candidates and take the first needed wrong answers
    const candidates = Array.from(candidateSet).sort(() => Math.random() - 0.5);
    const wrongAnswers = candidates.slice(0, Math.max(0, desiredCount - 1));

    // If somehow short, generate random unique fillers
    while (wrongAnswers.length < desiredCount - 1) {
        const candidate = Math.floor(Math.random() * 19) + 2; // 2-20 inclusive
        if (candidate !== correctAnswer && !wrongAnswers.includes(candidate)) {
            wrongAnswers.push(candidate);
        }
    }

    const options = [correctAnswer, ...wrongAnswers.slice(0, desiredCount - 1)];

    // Final shuffle
    gameState.currentOptions = options.sort(() => Math.random() - 0.5);
}

// Display the fact
function displayFact() {
    const { addend1, addend2 } = gameState.currentFact;
    factDisplay.textContent = `${addend1} + ${addend2} = ?`;
}

// Display options
function displayOptions() {
    if (!gameState.currentOptions || gameState.currentOptions.length === 0) {
        optionsContainer.innerHTML = '';
        return;
    }

    optionsContainer.innerHTML = '';
    
    gameState.currentOptions.forEach(option => {
        const button = document.createElement('button');
        button.className = 'option-btn';
        button.textContent = option;
        button.addEventListener('click', () => handleAnswer(option, button));
        optionsContainer.appendChild(button);
    });
}

// Handle answer selection
function handleAnswer(selectedOption, button) {
    if (gameState.answered) return;
    
    gameState.answered = true;
    const isCorrect = selectedOption === gameState.currentFact.answer;
    
    // Disable all buttons
    document.querySelectorAll('.option-btn').forEach(btn => {
        btn.disabled = true;
    });
    
    if (isCorrect) {
        gameState.correctCount++;
        button.classList.add('correct');
    } else {
        gameState.incorrectCount++;
        button.classList.add('incorrect');
        
        // Highlight correct answer
        document.querySelectorAll('.option-btn').forEach(btn => {
            if (parseInt(btn.textContent) === gameState.currentFact.answer) {
                btn.classList.add('correct');
            }
        });
    }
    
    updateScoreDisplay();
    
    // Generate next fact after delay
    setTimeout(() => {
        generateNewFact();
    }, 1000);
}

// Update score display
function updateScoreDisplay() {
    correctCountDisplay.textContent = gameState.correctCount;
    incorrectCountDisplay.textContent = gameState.incorrectCount;
}

// Show a screen
function showScreen(screenName) {
    selectorScreen.classList.remove('active');
    quizScreen.classList.remove('active');
    
    if (screenName === 'selector') {
        selectorScreen.classList.add('active');
    } else if (screenName === 'quiz') {
        quizScreen.classList.add('active');
    }
}

// Back to selector
function backToSelector() {
    showScreen('selector');
    gameState.correctCount = 0;
    gameState.incorrectCount = 0;
    updateScoreDisplay();
}

// Toggle entire row
function toggleRow(row) {
    const rowToggle = document.querySelector(`#rowSelectors input[data-row=\"${row}\"]`);
    const shouldCheck = !!rowToggle?.checked;

    for (let j = 1; j <= 10; j++) {
        const checkbox = document.querySelector(`input[data-addend1=\"${row}\"][data-addend2=\"${j}\"]`);
        if (checkbox) checkbox.checked = shouldCheck;
    }

    updateSelectionCount();
}

// Toggle entire column
function toggleCol(col) {
    const colToggle = document.querySelector(`#colSelectors input[data-col=\"${col}\"]`);
    const shouldCheck = !!colToggle?.checked;

    for (let i = 1; i <= 10; i++) {
        const checkbox = document.querySelector(`input[data-addend1=\"${i}\"][data-addend2=\"${col}\"]`);
        if (checkbox) checkbox.checked = shouldCheck;
    }

    updateSelectionCount();
}

function applyFactCell(checkbox, shouldCheck) {
    checkbox.checked = shouldCheck;
}

function applyRowSelector(rowToggleCheckbox, shouldCheck) {
    rowToggleCheckbox.checked = shouldCheck;
    const row = Number(rowToggleCheckbox.dataset.row);
    if (!Number.isFinite(row)) return;
    applyRow(row, shouldCheck);
}

function applyColSelector(colToggleCheckbox, shouldCheck) {
    colToggleCheckbox.checked = shouldCheck;
    const col = Number(colToggleCheckbox.dataset.col);
    if (!Number.isFinite(col)) return;
    applyCol(col, shouldCheck);
}

function applyRow(row, shouldCheck) {
    for (let j = 1; j <= 10; j++) {
        const checkbox = document.querySelector(`input[data-addend1=\"${row}\"][data-addend2=\"${j}\"]`);
        if (checkbox) checkbox.checked = shouldCheck;
    }
}

function applyCol(col, shouldCheck) {
    for (let i = 1; i <= 10; i++) {
        const checkbox = document.querySelector(`input[data-addend1=\"${i}\"][data-addend2=\"${col}\"]`);
        if (checkbox) checkbox.checked = shouldCheck;
    }
}

function applySelectAll(_checkbox, shouldCheck) {
    selectAllToggle.checked = shouldCheck;
    const allCheckboxes = document.querySelectorAll('#gridContainer input[type="checkbox"]');
    allCheckboxes.forEach(cb => {
        cb.checked = shouldCheck;
    });
}

// Update row/col checkbox states based on grid
function updateRowColCheckboxes() {
    for (let i = 1; i <= 10; i++) {
        const rowCheckbox = document.querySelector(`input[data-row="${i}"]`);
        const rowCells = Array.from(document.querySelectorAll(`input[data-addend1="${i}"]`));
        const allRowChecked = rowCells.length > 0 && rowCells.every(cb => cb.checked);
        if (rowCheckbox) rowCheckbox.checked = allRowChecked;
    }
    
    for (let j = 1; j <= 10; j++) {
        const colCheckbox = document.querySelector(`input[data-col="${j}"]`);
        const colCells = Array.from(document.querySelectorAll(`input[data-addend2="${j}"]`));
        const allColChecked = colCells.length > 0 && colCells.every(cb => cb.checked);
        if (colCheckbox) colCheckbox.checked = allColChecked;
    }
}

// Drag selection functions
function startDragOnCell(e, checkbox, applyFn, immediate = false) {
    if (e.button !== 0) return;
    e.preventDefault();

    // Set pending drag and record start position; do NOT toggle yet
    gameState.dragPending = true;
    gameState.dragStartX = e.clientX;
    gameState.dragStartY = e.clientY;
    gameState.dragStartCheckbox = checkbox;
    gameState.dragApplyFn = applyFn;
    // Store desired mode based on initial cell state
    gameState.dragMode = !checkbox.checked;

    if (immediate) {
        gameState.dragPending = false;
        gameState.isDragging = true;
        if (gameState.dragApplyFn) {
            gameState.dragApplyFn(gameState.dragStartCheckbox, gameState.dragMode);
        } else {
            gameState.dragStartCheckbox.checked = gameState.dragMode;
        }
        document.body.style.userSelect = 'none';
    }
}

function dragOverCell(checkbox) {
    if (!gameState.isDragging) return;
    if (gameState.dragApplyFn) {
        // For fact cells, apply to the checkbox directly.
        gameState.dragApplyFn(checkbox, gameState.dragMode);
    } else {
        checkbox.checked = gameState.dragMode;
    }
}

function endDrag() {
    if (!gameState.isDragging && !gameState.dragPending) return;

    // If we never entered drag mode, treat as a normal click-toggle on the start cell.
    if (gameState.dragPending && gameState.dragStartCheckbox) {
        if (gameState.dragApplyFn) {
            gameState.dragApplyFn(gameState.dragStartCheckbox, gameState.dragMode);
        } else {
            gameState.dragStartCheckbox.checked = gameState.dragMode;
        }
    }

    gameState.isDragging = false;
    gameState.dragPending = false;
    gameState.dragStartCheckbox = null;
    gameState.dragApplyFn = null;
    updateSelectionCount();
    // Restore text selection
    document.body.style.userSelect = '';
}

// If mouse moved enough while dragPending, enter drag mode and apply to current cell under cursor
function maybeStartDragFromMove(e) {
    if (!gameState.dragPending) return;
    const dx = Math.abs(e.clientX - gameState.dragStartX);
    const dy = Math.abs(e.clientY - gameState.dragStartY);
    const threshold = 4; // pixels
    if (dx + dy >= threshold) {
        gameState.dragPending = false;
        gameState.isDragging = true;

        // Apply to the initial cell immediately so the first cell is included
        if (gameState.dragStartCheckbox) {
            if (gameState.dragApplyFn) {
                gameState.dragApplyFn(gameState.dragStartCheckbox, gameState.dragMode);
            } else {
                gameState.dragStartCheckbox.checked = gameState.dragMode;
            }
        }

        // Prevent text selection while dragging
        document.body.style.userSelect = 'none';
    }
}

// Toggle select all
function toggleSelectAll() {
    const allCheckboxes = document.querySelectorAll('#gridContainer input[type="checkbox"]');
    const shouldCheck = !!selectAllToggle.checked;

    allCheckboxes.forEach(cb => {
        cb.checked = shouldCheck;
    });
    updateSelectionCount();
}

// Update select-all toggle based on grid state
function updateSelectAllBox() {
    const allCheckboxes = document.querySelectorAll('#gridContainer input[type="checkbox"]');
    const allChecked = allCheckboxes.length > 0 && Array.from(allCheckboxes).every(cb => cb.checked);
    selectAllToggle.checked = allChecked;
}

// Initialize on page load
window.addEventListener('DOMContentLoaded', () => {
    init();
});
