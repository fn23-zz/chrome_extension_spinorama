// Spinorama Filter Extension - Content Script

let observer = null;
let isProcessing = false;
let cellsPerSpeaker = 9; // Initial assumption, will update after adding CP

// Configuration for columns to filter
const FILTER_CONFIG = [
    { id: 'price', label: 'Price ($)', index: 1 },
    { id: 'cp', label: 'CP (Tone/$)', index: 2 },
    { id: 'm3db', label: '-3dB (Hz)', index: 4 },
    { id: 'flat', label: 'Flat', index: 5 },
    { id: 'tone', label: 'Tone', index: 6 },
    { id: 'wsub', label: 'w/sub', index: 7 },
    { id: 'weq', label: 'w/eq', index: 8 },
    { id: 'wboth', label: 'w/both', index: 9 }
];

function injectUI() {
    if (document.getElementById('spinorama-filter-ui')) return;

    const uiContainer = document.createElement('div');
    uiContainer.id = 'spinorama-filter-ui';
    uiContainer.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: white;
        padding: 0;
        border: 1px solid #ccc;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        z-index: 10000;
        font-family: sans-serif;
        width: 220px;
        max-height: 80vh;
        display: flex;
        flex-direction: column;
    `;

    // Generate filter inputs HTML
    let filtersHtml = '';
    FILTER_CONFIG.forEach(config => {
        filtersHtml += `
            <div style="margin-bottom: 10px; border-bottom: 1px solid #eee; padding-bottom: 5px;">
                <label style="display: block; font-size: 12px; font-weight: bold; margin-bottom: 3px;">${config.label}</label>
                <div style="display: flex; gap: 5px;">
                    <input type="number" id="sp-min-${config.id}" placeholder="Min" style="width: 50%; padding: 4px; font-size: 11px; border: 1px solid #ddd; border-radius: 3px;">
                    <input type="number" id="sp-max-${config.id}" placeholder="Max" style="width: 50%; padding: 4px; font-size: 11px; border: 1px solid #ddd; border-radius: 3px;">
                </div>
            </div>
        `;
    });

    uiContainer.innerHTML = `
        <div id="sp-drag-handle" style="background: #f8f9fa; padding: 10px; cursor: move; border-bottom: 1px solid #ccc; border-radius: 8px 8px 0 0; display: flex; justify-content: space-between; align-items: center; flex-shrink: 0;">
            <h3 style="margin: 0; font-size: 14px; color: #333;">Spinorama Filters</h3>
            <span style="font-size: 10px; color: #888;">:::</span>
        </div>
        <div style="padding: 10px; overflow-y: auto; flex-grow: 1;">
            ${filtersHtml}
        </div>
        <div style="padding: 10px; border-top: 1px solid #ccc; background: #f8f9fa; border-radius: 0 0 8px 8px; flex-shrink: 0;">
            <div style="display: flex; gap: 5px;">
                <button id="sp-filter-btn" style="flex: 1; padding: 6px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: bold;">Apply</button>
                <button id="sp-reset-btn" style="flex: 1; padding: 6px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;">Reset</button>
            </div>
            <div id="sp-status" style="margin-top: 5px; font-size: 11px; color: #28a745; text-align: center; min-height: 15px;"></div>
        </div>
    `;

    document.body.appendChild(uiContainer);

    makeDraggable(uiContainer, document.getElementById('sp-drag-handle'));

    document.getElementById('sp-filter-btn').addEventListener('click', () => {
        applyFilters();
    });

    document.getElementById('sp-reset-btn').addEventListener('click', () => {
        FILTER_CONFIG.forEach(config => {
            document.getElementById(`sp-min-${config.id}`).value = '';
            document.getElementById(`sp-max-${config.id}`).value = '';
        });
        applyFilters();
    });
}

function applyFilters() {
    // Collect all active filters
    const activeFilters = [];
    FILTER_CONFIG.forEach(config => {
        const minInput = document.getElementById(`sp-min-${config.id}`);
        const maxInput = document.getElementById(`sp-max-${config.id}`);

        if (!minInput || !maxInput) return;

        const minVal = parseFloat(minInput.value);
        const maxVal = parseFloat(maxInput.value);

        if (!isNaN(minVal) || !isNaN(maxVal)) {
            activeFilters.push({
                index: config.index,
                min: isNaN(minVal) ? -Infinity : minVal,
                max: isNaN(maxVal) ? Infinity : maxVal
            });
        }
    });

    const count = filterGrid(activeFilters);
    const statusEl = document.getElementById('sp-status');
    if (statusEl) {
        statusEl.textContent = `Showing ${count} speakers`;
        setTimeout(() => { statusEl.textContent = ''; }, 3000);
    }
}

function makeDraggable(element, handle) {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;

    handle.onmousedown = dragMouseDown;

    function dragMouseDown(e) {
        e = e || window.event;
        e.preventDefault();
        pos3 = e.clientX;
        pos4 = e.clientY;
        document.onmouseup = closeDragElement;
        document.onmousemove = elementDrag;
    }

    function elementDrag(e) {
        e = e || window.event;
        e.preventDefault();
        pos1 = pos3 - e.clientX;
        pos2 = pos4 - e.clientY;
        pos3 = e.clientX;
        pos4 = e.clientY;

        // Calculate new position
        let newTop = element.offsetTop - pos2;
        let newLeft = element.offsetLeft - pos1;

        // Ensure within viewport
        const winWidth = window.innerWidth;
        const winHeight = window.innerHeight;
        const elWidth = element.offsetWidth;
        const elHeight = element.offsetHeight;

        if (newTop < 0) newTop = 0;
        if (newLeft < 0) newLeft = 0;
        if (newTop + elHeight > winHeight) newTop = winHeight - elHeight;
        if (newLeft + elWidth > winWidth) newLeft = winWidth - elWidth;

        element.style.top = newTop + "px";
        element.style.left = newLeft + "px";
        element.style.right = "auto"; // Clear right if set
    }

    function closeDragElement() {
        document.onmouseup = null;
        document.onmousemove = null;
    }
}

function addCPColumn() {
    const grid = document.getElementById('speakers');
    if (!grid) return;

    // Check if CP column already exists in header
    const existingHeader = grid.querySelector('.sp-cp-header');

    if (!existingHeader) {
        const children = grid.children;
        // Ensure we have enough children to insert
        if (children.length > 1) {
            const newCell = document.createElement('div');
            newCell.className = 'cell sp-cp-header'; // Add marker class
            newCell.textContent = 'CP';
            newCell.style.fontWeight = 'bold';
            newCell.title = "Tone / Price * 100";

            // Insert after Price (index 1)
            if (children[1] && children[1].nextSibling) {
                grid.insertBefore(newCell, children[1].nextSibling);
            } else {
                grid.appendChild(newCell);
            }

            grid.style.gridTemplateColumns = "repeat(12, 1fr)";
        }
    }

    // Now we have 10 columns per speaker (0-9)
    cellsPerSpeaker = 10;

    // Iterate through rows and add data cells
    // Use live collection to handle insertions correctly
    const children = grid.children;
    let i = 10; // Start after header (0-9)

    while (i < children.length) {
        // Safety check for incomplete rows
        if (i + 2 >= children.length) break;

        const cellCheck = children[i + 2];

        // If it's NOT a CP cell, we need to insert one
        if (!cellCheck.classList.contains('sp-cp-cell')) {
            // It's likely the Shape cell. Insert CP before it.

            const priceCell = children[i + 1];
            // Tone is at i+5 (Model, Price, Shape, -3dB, Flat, Tone) -> BEFORE insertion
            // But wait, if we haven't inserted yet, indices are:
            // 0: Model, 1: Price, 2: Shape, 3: -3dB, 4: Flat, 5: Tone
            // So Tone is indeed at i+5.
            const toneCell = children[i + 5];

            let val = '-';
            if (priceCell && toneCell) {
                const price = parseFloat(priceCell.textContent.trim());
                const tone = parseFloat(toneCell.textContent.trim());
                if (!isNaN(price) && !isNaN(tone) && price > 0) {
                    val = (tone / price * 100).toFixed(2);
                }
            }

            const newCell = document.createElement('div');
            newCell.className = 'cell has-background-light sp-cp-cell';
            newCell.textContent = val;
            newCell.style.fontSize = '0.9em';
            newCell.style.textAlign = 'center';

            grid.insertBefore(newCell, cellCheck);
        }

        // Whether we inserted or it was already there, the row now has 10 cells.
        // So we move to the next row by adding 10.
        i += 10;
    }
}

function addSortButtons() {
    const grid = document.getElementById('speakers');
    if (!grid) return;

    const children = Array.from(grid.children);

    // Header is first 10 cells
    for (let i = 0; i < cellsPerSpeaker; i++) {
        const cell = children[i];
        if (!cell) continue;

        if (cell.querySelector('.sort-btn')) continue;

        const upBtn = document.createElement('span');
        upBtn.textContent = ' ▲';
        upBtn.className = 'sort-btn';
        upBtn.style.cursor = 'pointer';
        upBtn.style.fontSize = '0.8em';
        upBtn.style.opacity = '0.5';
        upBtn.onclick = (e) => { e.stopPropagation(); sortGrid(i, true); };

        const downBtn = document.createElement('span');
        downBtn.textContent = ' ▼';
        downBtn.className = 'sort-btn';
        downBtn.style.cursor = 'pointer';
        downBtn.style.fontSize = '0.8em';
        downBtn.style.opacity = '0.5';
        downBtn.onclick = (e) => { e.stopPropagation(); sortGrid(i, false); };

        // Hover effects
        upBtn.onmouseover = () => upBtn.style.opacity = '1';
        upBtn.onmouseout = () => upBtn.style.opacity = '0.5';
        downBtn.onmouseover = () => downBtn.style.opacity = '1';
        downBtn.onmouseout = () => downBtn.style.opacity = '0.5';

        cell.appendChild(upBtn);
        cell.appendChild(downBtn);
    }
}

function sortGrid(colIndex, ascending) {
    const grid = document.getElementById('speakers');
    if (!grid) return;

    if (observer) observer.disconnect();

    const children = Array.from(grid.children);
    const header = children.slice(0, cellsPerSpeaker);
    const bodyCells = children.slice(cellsPerSpeaker);

    const chunks = [];
    for (let i = 0; i < bodyCells.length; i += cellsPerSpeaker) {
        chunks.push(bodyCells.slice(i, i + cellsPerSpeaker));
    }

    chunks.sort((a, b) => {
        const cellA = a[colIndex];
        const cellB = b[colIndex];

        let valA = cellA ? cellA.textContent.trim() : '';
        let valB = cellB ? cellB.textContent.trim() : '';

        const numA = parseFloat(valA);
        const numB = parseFloat(valB);

        // Check if both are valid numbers
        if (!isNaN(numA) && !isNaN(numB)) {
            return ascending ? numA - numB : numB - numA;
        }

        // Fallback to string comparison
        return ascending ? valA.localeCompare(valB) : valB.localeCompare(valA);
    });

    // Clear grid and rebuild
    grid.innerHTML = '';
    header.forEach(cell => grid.appendChild(cell));
    chunks.forEach(chunk => chunk.forEach(cell => grid.appendChild(cell)));

    if (observer) {
        observer.observe(document.body, { childList: true, subtree: true });
    }
}

function filterGrid(activeFilters) {
    const grid = document.getElementById('speakers');
    if (!grid) return 0;

    const children = Array.from(grid.children);
    const startIndex = cellsPerSpeaker;
    let visibleCount = 0;

    // Iterate through each speaker row
    for (let i = startIndex; i < children.length; i += cellsPerSpeaker) {
        if (i + cellsPerSpeaker > children.length) break;

        let shouldShow = true;

        // Check against all active filters
        for (const filter of activeFilters) {
            const cell = children[i + filter.index];
            if (!cell) {
                shouldShow = false;
                break;
            }

            const text = cell.textContent.trim();
            const val = parseFloat(text);

            if (isNaN(val)) {
                // If value is not a number, hide it if we are filtering
                shouldShow = false;
            } else {
                if (val < filter.min || val > filter.max) {
                    shouldShow = false;
                }
            }

            if (!shouldShow) break; // Fail fast
        }

        // Toggle visibility for the whole row (all cells for this speaker)
        for (let j = 0; j < cellsPerSpeaker; j++) {
            if (children[i + j]) {
                children[i + j].style.display = shouldShow ? '' : 'none';
            }
        }

        if (shouldShow) visibleCount++;
    }
    return visibleCount;
}

function init() {
    try {
        injectUI();
        addCPColumn();
        addSortButtons();
    } catch (e) {
        console.error("Spinorama Init Error:", e);
    }

    observer = new MutationObserver((mutations) => {
        if (isProcessing) return;

        const grid = document.getElementById('speakers');
        if (grid) {
            isProcessing = true;
            observer.disconnect();

            try {
                // Re-run logic to handle new content
                injectUI(); // Ensure UI is there
                addCPColumn(); // Ensure CP columns are there
                addSortButtons(); // Ensure sort buttons are there

                // Re-apply filters if any exist
                if (document.getElementById('spinorama-filter-ui')) {
                    applyFilters();
                }

            } catch (e) {
                console.error("Spinorama Observer Error:", e);
            }

            observer.observe(document.body, { childList: true, subtree: true });
            isProcessing = false;
        }
    });

    // Start observing
    observer.observe(document.body, { childList: true, subtree: true });
}

// Run init when ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
