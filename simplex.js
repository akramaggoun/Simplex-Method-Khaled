/**
 * Simplex Solver Pro - Core Logic
 * Handles UI interactions and implementation of the Simplex Algorithm (Big-M Method).
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- UI Elements ---
    const configSection = document.getElementById('config-section');
    const inputSection = document.getElementById('input-section');
    const resultsSection = document.getElementById('results-section');

    const generateBtn = document.getElementById('generate-btn');
    const solveBtn = document.getElementById('solve-btn');
    const resetBtn = document.getElementById('reset-btn');

    // --- State ---
    let numVars = 2;
    let numConstraints = 2;
    let objective = 'max';

    // --- Event Listeners ---
    generateBtn.addEventListener('click', generateInputs);
    solveBtn.addEventListener('click', solveProblem);
    resetBtn.addEventListener('click', resetApp);

    // --- UI Generators ---
    function generateInputs() {
        numVars = parseInt(document.getElementById('num-variables').value);
        numConstraints = parseInt(document.getElementById('num-constraints').value);

        // Get Objective from Radio Buttons
        const maxRadio = document.getElementById('max');
        objective = maxRadio.checked ? 'max' : 'min';

        // 1. Generate Objective Function Inputs
        const objContainer = document.getElementById('objective-function-container');
        objContainer.innerHTML = `<h3>Objective Function (${objective.toUpperCase()}) Z = </h3><div class="matrix-row">`;

        let objHtml = '';
        for (let i = 1; i <= numVars; i++) {
            objHtml += `
                <input type="number" id="c${i}" class="coef-input" placeholder="0" step="any">
                <span>x${i}</span>
                ${i < numVars ? '<span>+</span>' : ''}
            `;
        }
        objContainer.innerHTML += objHtml + `</div>`;

        // 2. Generate Constraints Inputs
        const constContainer = document.getElementById('constraints-container');
        constContainer.innerHTML = `<h3>Constraints</h3>`;

        for (let i = 1; i <= numConstraints; i++) {
            let rowHtml = `<div class="matrix-row">`;
            for (let j = 1; j <= numVars; j++) {
                rowHtml += `
                    <input type="number" id="a${i}_${j}" class="coef-input" placeholder="0" step="any">
                    <span>x${j}</span>
                    ${j < numVars ? '<span>+</span>' : ''}
                `;
            }
            // Constraint Operator & RHS
            rowHtml += `
                <select id="sign${i}" class="constraint-op">
                    <option value="<=">&le;</option>
                    <option value=">=">&ge;</option>
                    <option value="=">=</option>
                </select>
                <input type="number" id="rhs${i}" class="coef-input" placeholder="RHS" step="any">
            </div>`;
            constContainer.innerHTML += rowHtml;
        }

        // Transitions
        configSection.classList.add('hidden');
        inputSection.classList.remove('hidden');
        inputSection.classList.add('fade-in');
    }

    function resetApp() {
        location.reload();
    }

    // --- Solver Logic ---
    function solveProblem() {
        // Collect Data
        const C = [];
        for (let i = 1; i <= numVars; i++) {
            C.push(parseFloat(document.getElementById(`c${i}`).value) || 0);
        }

        const A = [];
        const B = [];
        const Signs = [];

        for (let i = 1; i <= numConstraints; i++) {
            const row = [];
            for (let j = 1; j <= numVars; j++) {
                row.push(parseFloat(document.getElementById(`a${i}_${j}`).value) || 0);
            }
            A.push(row);
            B.push(parseFloat(document.getElementById(`rhs${i}`).value) || 0);
            Signs.push(document.getElementById(`sign${i}`).value);
        }

        try {
            const result = simplexBigM(objective, C, A, B, Signs);
            renderResults(result);
        } catch (error) {
            alert("Error computing solution: " + error.message);
        }
    }

    // --- Simplex Algorithm (Big-M) ---
    function simplexBigM(objectiveType, C, A, B, Signs) {
        const M = 100000; // Large number for Big-M
        let steps = [];

        // 1. Standardize (Convert Min to Max if needed)
        let isMin = objectiveType === 'min';
        if (isMin) {
            // Min Z = Max -Z
            C = C.map(c => -c);
        }

        // 2. Setup Tableau Variables
        // Vars: x1...xn (Original), s1...sn (Slack/Surplus), a1...an (Artificial)

        let tableau = []; // Headers not stored here, just the matrix
        let basicVars = []; // Indices of basic variables
        let headers = [];

        // Initialize headers
        for (let i = 0; i < numVars; i++) headers.push(`x${i + 1}`);

        // Construct matrix rows
        // We need to count total columns dynamically

        let totalRows = numConstraints + 1; // +1 for Z row

        // Augment Matrix
        let tempA = A.map(row => [...row]); // Copy A
        let tempC = [...C]; // Copy Objective Coeffs (LHS)

        // Identify Slack, Surplus, Artificial vars
        let slackCount = 0;
        let artCount = 0;

        // let currentConstraintIndices = []; // Unused

        for (let i = 0; i < numConstraints; i++) {
            if (Signs[i] === '<=') {
                // Add Slack (+s)
                addCol(tempA, i, 1);
                headers.push(`s${++slackCount}`);
                basicVars.push(headers.length - 1);
            } else if (Signs[i] === '>=') {
                // Add Surplus (-s)
                addCol(tempA, i, -1);
                headers.push(`s${++slackCount}`);
                // Add Artificial (+a)
                addCol(tempA, i, 1); // Art var coeff is 1 in constraint
                artCount++;
                headers.push(`a${artCount}`);
                basicVars.push(headers.length - 1);

                // M penalty in Objective: -Ma
            } else if (Signs[i] === '=') {
                // Add Artificial (+a)
                addCol(tempA, i, 1);
                artCount++;
                headers.push(`a${artCount}`);
                basicVars.push(headers.length - 1);
            }
        }

        // Construct Z-Row (Last Row)
        // Initial Z row: Z - C1x1 - ... = 0
        // Coefficients in tableau are -Cj

        let zRow = new Array(headers.length).fill(0);
        for (let i = 0; i < numVars; i++) {
            zRow[i] = -tempC[i];
        }

        // Apply Big-M penalties to Z-row
        // For every artificial variable a_k in basis, we need to eliminate its M coefficient from Z-row
        // Equation: Z - Cx + ... + Ma = 0.
        // So Initial Coeff of a is +M in the Z-equation representation which we store.

        let fullTableau = [];
        for (let i = 0; i < numConstraints; i++) {
            fullTableau.push([...tempA[i], B[i]]);
        }

        // Prepare Z Row with M for artificials
        let zRowInit = [...zRow];
        headers.forEach((h, idx) => {
            if (h.startsWith('a')) {
                zRowInit[idx] = M; // Set coeff of a to M
            }
        });

        fullTableau.push([...zRowInit, 0]); // RHS for Z is initially 0

        // Handle Artificial Variables in Z-Row (Big-M adjustment)
        // Eliminate M from basic columns
        let artIndices = [];
        headers.forEach((h, idx) => {
            if (h.startsWith('a')) artIndices.push(idx);
        });

        if (artIndices.length > 0) {
            for (let i = 0; i < numConstraints; i++) {
                // Check if this row's basic variable is artificial
                const basicVarIdx = basicVars[i];
                if (headers[basicVarIdx].startsWith('a')) {
                    // Row operation: Z-row = Z-row - M * Row_i
                    // This creates 0 at the artificial column in Z-row and updates others
                    for (let j = 0; j < fullTableau[0].length; j++) {
                        fullTableau[numConstraints][j] -= M * fullTableau[i][j];
                    }
                }
            }
        }

        // Helper to clone tableau for history
        const saveStep = (tab, pivotRow, pivotCol) => {
            steps.push({
                tableau: JSON.parse(JSON.stringify(tab)),
                headers: [...headers, 'RHS'],
                basicVars: [...basicVars], // Indices
                pivotRow,
                pivotCol
            });
        };

        saveStep(fullTableau, null, null);

        // Iterations
        let maxIterations = 20;
        let iter = 0;

        while (iter < maxIterations) {
            // 1. Check Optimality (Most negative value in Z-row)
            let minVal = 0;
            let pivotCol = -1;

            // Only search among non-basic variables (cols 0 to last-1)
            // Actually search all variable columns
            let zRowRef = fullTableau[numConstraints];
            for (let j = 0; j < headers.length; j++) {
                if (zRowRef[j] < minVal) { // Smallest negative
                    minVal = zRowRef[j];
                    pivotCol = j;
                }
            }

            if (minVal >= -1e-9) { // Optimality reached (all >= 0)
                break;
            }

            // 2. Ratio Test for Pivot Row
            let minRatio = Infinity;
            let pivotRow = -1;

            for (let i = 0; i < numConstraints; i++) {
                let rhs = fullTableau[i][fullTableau[i].length - 1];
                let elem = fullTableau[i][pivotCol];

                if (elem > 1e-9) { // Only positive denominators
                    let ratio = rhs / elem;
                    if (ratio < minRatio) {
                        minRatio = ratio;
                        pivotRow = i;
                    }
                }
            }

            if (pivotRow === -1) {
                // If we found a column with negative Z-coeff but no positive pivot element -> Unbounded
                throw new Error("Unbounded Solution");
            }

            // Record Pivot for UI highlighting in PREVIOUS step
            steps[steps.length - 1].pivotRow = pivotRow;
            steps[steps.length - 1].pivotCol = pivotCol;

            // 3. Pivot Operation
            // Update Basis
            basicVars[pivotRow] = pivotCol;

            // Normalize Pivot Row
            const pivotVal = fullTableau[pivotRow][pivotCol];
            for (let j = 0; j < fullTableau[0].length; j++) {
                fullTableau[pivotRow][j] /= pivotVal;
            }

            // Eliminate other rows
            for (let i = 0; i <= numConstraints; i++) {
                if (i !== pivotRow) {
                    const factor = fullTableau[i][pivotCol];
                    for (let j = 0; j < fullTableau[0].length; j++) {
                        fullTableau[i][j] -= factor * fullTableau[pivotRow][j];
                    }
                }
            }

            saveStep(fullTableau, null, null);
            iter++;
        }

        // Extract Solution
        let variables = {};
        headers.forEach(h => variables[h] = 0);

        for (let i = 0; i < numConstraints; i++) {
            let varName = headers[basicVars[i]];
            let val = fullTableau[i][fullTableau[i].length - 1];
            variables[varName] = val;
        }

        let zVal = fullTableau[numConstraints][fullTableau[numConstraints].length - 1];
        if (isMin) zVal = -zVal;

        // Check for Artificial Variables in Basis (Infeasible)
        for (let i = 0; i < numConstraints; i++) {
            if (headers[basicVars[i]].startsWith('a') && variables[headers[basicVars[i]]] > 1e-5) {
                // One exception: if the artificial variable is basic but equals 0 (degenerate), it's feasible.
                // But generally > 0 implies infeasible.
                throw new Error("No Feasible Solution");
            }
        }

        return {
            z: zVal,
            vars: variables,
            steps: steps,
            headers: headers
        };
    }

    function addCol(matrix, rowIdx, val) {
        // Helper to add 0s to previous rows and val to current
        // We ensure all rows have the same length by padding 0s if needed before setting val
        // But better: always push 0 to ALL rows, then set val
        for (let r = 0; r < matrix.length; r++) {
            matrix[r].push(0);
        }
        matrix[rowIdx][matrix[rowIdx].length - 1] = val;
    }

    // --- Rendering ---
    function renderResults(result) {
        resultsSection.classList.remove('hidden');
        resultsSection.classList.add('fade-in');

        // 1. Solution
        document.getElementById('final-result-value').innerText = `Z = ${formatN(result.z)}`;

        let varsHtml = '';
        for (let i = 1; i <= numVars; i++) {
            let val = result.vars[`x${i}`] || 0;
            varsHtml += `<div class="var-tag">x${i} = <strong>${formatN(val)}</strong></div>`;
        }
        document.getElementById('variable-values').innerHTML = varsHtml;

        // 2. Steps
        const container = document.getElementById('steps-container');
        container.innerHTML = '<h3>Step-by-Step Tableaus</h3>';

        result.steps.forEach((step, idx) => {
            const isLast = idx === result.steps.length - 1;
            const table = document.createElement('table');

            // Header
            let thead = '<thead><tr><th>Bas.</th>';
            step.headers.forEach(h => thead += `<th>${h}</th>`);
            thead += '</tr></thead>';

            // Body
            let tbody = '<tbody>';

            // Constraint Rows
            for (let i = 0; i < step.tableau.length - 1; i++) {
                const isPivotRow = i === step.pivotRow;
                let basicVarName = (step.basicVars && step.basicVars[i] !== undefined) ? step.headers[step.basicVars[i]] : '?';

                tbody += `<tr class="${isPivotRow ? 'pivot-row' : ''}">`;
                tbody += `<td><strong>${basicVarName}</strong></td>`; // Basic Var Column

                step.tableau[i].forEach((val, colIdx) => {
                    const isPivotCell = isPivotRow && colIdx === step.pivotCol;
                    tbody += `<td class="${isPivotCell ? 'pivot-cell' : ''}">${formatN(val)}</td>`;
                });
                tbody += '</tr>';
            }

            // Z Row
            tbody += `<tr class="z-row"><td><strong>Z</strong></td>`;
            step.tableau[step.tableau.length - 1].forEach(val => {
                tbody += `<td>${formatN(val)}</td>`;
            });
            tbody += '</tr></tbody>';

            table.innerHTML = thead + tbody;

            const stepDiv = document.createElement('div');
            stepDiv.className = 'card tableau-step';
            stepDiv.innerHTML = `<h4>${idx === 0 ? 'Initial Tableau' : (isLast ? 'Final Tableau' : 'Iteration ' + idx)}</h4>`;
            stepDiv.appendChild(table);

            container.appendChild(stepDiv);
        });

        // Scroll to results
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    function formatN(num) {
        if (Math.abs(num) < 1e-10) return '0';
        return Number(num.toFixed(4)).toString(); // Clean format
    }
});
