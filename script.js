// Game State
const gameState = {
    selectedAddends: new Set(),
    correctCount: 0,
    incorrectCount: 0,
    currentFact: null,
    currentOptions: null,
    answered: false,
    isDragging: false,
    dragMode: null // 'check' or 'uncheck'
};

// DOM Elements
const selectorScreen = document.getElementById('selectorScreen');
const quizScreen = document.getElementById('quizScreen');
const gridContainer = document.getElementById('gridContainer');
const startGameBtn = document.getElementById('startGameBtn');
const backBtn = document.getElementById('backBtn');
const selectAllBtn = document.getElementById('selectAllBtn');
const clearAllBtn = document.getElementById('clearAllBtn');
const selectAllBox = document.getElementById('selectAllBox');
const selectionCount = document.getElementById('selectionCount');
const factDisplay = document.getElementById('factDisplay');
const optionsContainer = document.getElementById('optionsContainer');
const correctCountDisplay = document.getElementById('correctCount');
const incorrectCountDisplay = document.getElementById('incorrectCount');

// Create row and column selectors
function createRowColSelectors() {
    const rowSelectors = document.getElementById('rowSelectors');
    const colSelectors = document.getElementById('colSelectors');
    
    // Row selectors (1-10 for first addend)
    for (let i = 1; i <= 10; i++) {
        const label = document.createElement('label');
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.dataset.row = i;
        checkbox.addEventListener('change', () => toggleRow(i));
        label.appendChild(checkbox);
        rowSelectors.appendChild(label);
    }
    
    // Column selectors (1-10 for second addend)
    for (let j = 1; j <= 10; j++) {
        const label = document.createElement('label');
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.dataset.col = j;
        checkbox.addEventListener('change', () => toggleCol(j));
        label.appendChild(checkbox);
        colSelectors.appendChild(label);
    }
}

// Initialize the app
function init() {
    createRowColSelectors();
    createAddendGrid();
    attachEventListeners();
}

// Create 10x10 checkbox grid
function createAddendGrid() {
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
            checkbox.addEventListener('mousedown', startDrag);
            checkbox.addEventListener('mouseover', dragSelect);
            checkbox.addEventListener('mouseup', endDrag);
            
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
    selectAllBox.addEventListener('click', toggleSelectAll);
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
}

// Generate 5 answer options
function generateOptions() {
    const correctAnswer = gameState.currentFact.answer;
    const options = new Set([correctAnswer]);
    
    const pairs = Array.from(gameState.selectedAddends);
    
    // Generate plausible wrong answers from selected addend pairs
    while (options.size < 5) {
        const randomPair = pairs[Math.floor(Math.random() * pairs.length)];
        const [a, b] = randomPair.split(',').map(Number);
        const wrongAnswer = a + b;
        
        // Avoid duplicates and correct answer
        if (wrongAnswer !== correctAnswer) {
            options.add(wrongAnswer);
        }
    }
    
    // Shuffle options
    gameState.currentOptions = Array.from(options).sort(() => Math.random() - 0.5);
}

// Display the fact
function displayFact() {
    const { addend1, addend2 } = gameState.currentFact;
    factDisplay.textContent = `${addend1} + ${addend2} = ?`;
}

// Display options
function displayOptions() {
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
        displayOptions();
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
    for (let j = 1; j <= 10; j++) {
        const checkbox = document.querySelector(`input[data-addend1="${row}"][data-addend2="${j}"]`);
        if (checkbox) {
            checkbox.checked = !checkbox.checked;
        }
    }
    updateSelectionCount();
    updateRowColCheckboxes();
}

// Toggle entire column
function toggleCol(col) {
    for (let i = 1; i <= 10; i++) {
        const checkbox = document.querySelector(`input[data-addend1="${i}"][data-addend2="${col}"]`);
        if (checkbox) {
            checkbox.checked = !checkbox.checked;
        }
    }
    updateSelectionCount();
    updateRowColCheckboxes();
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
function startDrag(e) {
    if (e.button !== 0) return; // Only left mouse button
    gameState.isDragging = true;
    gameState.dragMode = !e.target.checked; // Check if unchecked to determine mode
}

function dragSelect(e) {
    if (!gameState.isDragging) return;
    if (e.target.type === 'checkbox') {
        e.target.checked = gameState.dragMode;
    }
}

function endDrag() {
    gameState.isDragging = false;
    updateSelectionCount();
}

// Toggle select all
function toggleSelectAll() {
    const allCheckboxes = document.querySelectorAll('#gridContainer input[type="checkbox"]');
    const allChecked = Array.from(allCheckboxes).every(cb => cb.checked);
    
    allCheckboxes.forEach(cb => {
        cb.checked = !allChecked;
    });
    updateSelectionCount();
}

// Update select all box appearance
function updateSelectAllBox() {
    const allCheckboxes = document.querySelectorAll('#gridContainer input[type="checkbox"]');
    const allChecked = Array.from(allCheckboxes).every(cb => cb.checked) && allCheckboxes.length > 0;
    
    if (allChecked) {
        selectAllBox.classList.add('all-selected');
    } else {
        selectAllBox.classList.remove('all-selected');
    }
}

// Initialize on page load
window.addEventListener('DOMContentLoaded', () => {
    init();
    displayOptions();
});
