// app.js

let pcaScores = [];
let pcaLoadings = [];
let getKeepGenes;
let getDropGenes;

document.addEventListener("DOMContentLoaded", () => {
  initUI();
  //initTabs();
});

function initUI() {
    bindButtons();
    initTabs();
    bindPCAControls();

    getKeepGenes = createChipInput({
        inputId: "keep_genes_input",
        containerId: "keep_genes_container",
        suggestionId: "keep_genes_suggestions"
    });

    getDropGenes = createChipInput({
        inputId: "drop_genes_input",
        containerId: "drop_genes_container",
        suggestionId: "drop_genes_suggestions"
    });
}

/* ---------- BUTTON BINDING ---------- */

function bindButtons() {
  bindClick("btn-load-brapi", loadBrAPI);
  bindClick("btn-load-file", loadFile);
  bindClick("btn-run-pca", runPCA);
  //bindClick("btn-download-pca", downloadPCAValues);
}

function bindPCAControls() {
  const controls = [
    "pc_x",
    "pc_y",
    "point_size",
    "show_labels"
  ];

  controls.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;

    el.addEventListener("change", () => {
      if (pcaScores) {
        updatePCAPlot(pcaScores);
      }
    });
  });
}

/* ---------- HELPERS ---------- */

function bindClick(id, handler) {
  const el = document.getElementById(id);
  if (!el) return;

  el.addEventListener("click", handler);
}

function createChipInput({ inputId, containerId, suggestionId }) {
    const input = document.getElementById(inputId);
    const container = document.getElementById(containerId);
    const suggestionBox = document.getElementById(suggestionId);

    let selected = new Set();

    function renderChips() {
        container.querySelectorAll(".chip").forEach(e => e.remove());

        selected.forEach(gene => {
            const chip = document.createElement("div");
            chip.className = "chip";
            chip.innerHTML = `${gene} <span data-gene="${gene}">×</span>`;

            chip.querySelector("span").onclick = () => {
                selected.delete(gene);
                renderChips();
            };

            container.insertBefore(chip, input);
        });
    }

    function showSuggestions(value) {
        suggestionBox.innerHTML = "";

        if (!value) return;

        const matches = genes
            .filter(g => g.toLowerCase().includes(value.toLowerCase()))
            .slice(0, 20);

        matches.forEach(gene => {
            const item = document.createElement("div");
            item.className = "autocomplete-item";
            item.textContent = gene;

            item.onclick = () => {
                selected.add(gene);
                input.value = "";
                suggestionBox.innerHTML = "";
                renderChips();
            };

            suggestionBox.appendChild(item);
        });
    }

    input.addEventListener("input", () => {
        showSuggestions(input.value);
    });

    input.addEventListener("keydown", e => {
        if (e.key === "Enter" && input.value.trim()) {
            selected.add(input.value.trim());
            input.value = "";
            suggestionBox.innerHTML = "";
            renderChips();
        }

        // Backspace deletes last chip
        if (e.key === "Backspace" && input.value === "") {
            const last = Array.from(selected).pop();
            if (last) {
                selected.delete(last);
                renderChips();
            }
        }
    });

    return () => Array.from(selected);
}

/* -----------------------------
   Filtering
----------------------------- */
function parseGeneList(text) {
    return text
        .split("\n")
        .map(g => g.trim())
        .filter(g => g.length > 0);
}

function getFilters() {
    return {
        keepGenes: getKeepGenes ? getKeepGenes() : [],
        dropGenes: getDropGenes ? getDropGenes() : [],
        minMeanExpression: parseFloat(document.getElementById("min_mean").value) || 0,
        minVariance: parseFloat(document.getElementById("min_variance").value) || 0,
        topGenes: parseInt(document.getElementById("gene_filter").value) || 0
    };
}

function applyFilters(matrix, geneNames) {
    const filters = getFilters();

    let filteredMatrix = matrix;
    let filteredGenes = geneNames;

    // DROP GENES
    if (filters.dropGenes.length > 0) {
        const keepIdx = filteredGenes
            .map((g, i) => filters.dropGenes.includes(g) ? -1 : i)
            .filter(i => i !== -1);

        filteredGenes = keepIdx.map(i => filteredGenes[i]);
        filteredMatrix = filteredMatrix.map(row => keepIdx.map(i => row[i]));
    }

    // KEEP GENES (overrides drop)
    if (filters.keepGenes.length > 0) {
        const keepIdx = filteredGenes
            .map((g, i) => filters.keepGenes.includes(g) ? i : -1)
            .filter(i => i !== -1);

        filteredGenes = keepIdx.map(i => filteredGenes[i]);
        filteredMatrix = filteredMatrix.map(row => keepIdx.map(i => row[i]));
    }

    // MEAN FILTER
    if (filters.minMeanExpression > 0) {
        const means = filteredGenes.map((_, col) =>
            filteredMatrix.reduce((sum, row) => sum + row[col], 0) / filteredMatrix.length
        );

        const keepIdx = means
            .map((m, i) => m >= filters.minMeanExpression ? i : -1)
            .filter(i => i !== -1);

        filteredGenes = keepIdx.map(i => filteredGenes[i]);
        filteredMatrix = filteredMatrix.map(row => keepIdx.map(i => row[i]));
    }

    // VARIANCE FILTER
    if (filters.minVariance > 0) {
        const variances = filteredGenes.map((_, col) => {
            const mean = filteredMatrix.reduce((s, r) => s + r[col], 0) / filteredMatrix.length;
            return filteredMatrix.reduce((s, r) => s + Math.pow(r[col] - mean, 2), 0) / filteredMatrix.length;
        });

        const keepIdx = variances
            .map((v, i) => v >= filters.minVariance ? i : -1)
            .filter(i => i !== -1);

        filteredGenes = keepIdx.map(i => filteredGenes[i]);
        filteredMatrix = filteredMatrix.map(row => keepIdx.map(i => row[i]));
    }

    return { matrix: filteredMatrix, genes: filteredGenes };
}

/* -----------------------------
   Remove TRUE zero-variance columns (constant columns)
----------------------------- */
function removeZeroVarianceColumns(matrix, genes) {
    const nRows = matrix.length;
    const nCols = matrix[0].length;

    const colsToKeep = [];
    for (let j = 0; j < nCols; j++) {
        let mean = 0;
        for (let i = 0; i < nRows; i++) mean += matrix[i][j];
        mean /= nRows;

        let ss = 0;
        for (let i = 0; i < nRows; i++) {
            const d = matrix[i][j] - mean;
            ss += d * d;
        }
        // Keep only columns with non-zero variance (epsilon guard)
        if (ss > 1e-12) colsToKeep.push(j);
    }

    const filteredMatrix = matrix.map(row => colsToKeep.map(j => row[j]));
    const filteredGenes = colsToKeep.map(j => genes[j]);
    return { filteredMatrix, filteredGenes };
}

/* -----------------------------
   Utility: center matrix by subtracting column means
----------------------------- */
function centerMatrix(matrix) {
    const nRows = matrix.length;
    const nCols = matrix[0].length;
    const means = [];

    // Compute column means
    for (let j = 0; j < nCols; j++) {
        let colSum = 0;
        for (let i = 0; i < nRows; i++) colSum += matrix[i][j];
        means[j] = colSum / nRows;
    }

    // Subtract column means
    const centered = matrix.map(row => row.map((v, j) => v - means[j]));
    return { centered, means };
}

/* -----------------------------
   Helpers for PCA robustness
----------------------------- */
function transpose(A) {
    const r = A.length, c = A[0].length;
    const T = Array.from({ length: c }, () => Array(r).fill(0));
    for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) T[j][i] = A[i][j];
    return T;
}

function unwrapEigenvectors(rawEVs, nFeatures) {
    // Accept common return shapes from PCA libs:
    // - Array<Array<number>>
    // - Array<{ vector: number[], value?: number }>
    // - Object with { vectors } or { eigenvectors } or { U }
    let evs = null;

    if (Array.isArray(rawEVs)) {
        if (Array.isArray(rawEVs[0])) {
            evs = rawEVs;
        } else if (rawEVs[0] && typeof rawEVs[0] === 'object' && Array.isArray(rawEVs[0].vector)) {
            evs = rawEVs.map(o => o.vector);
        }
    } else if (rawEVs && typeof rawEVs === 'object') {
        evs = rawEVs.vectors || rawEVs.eigenvectors || rawEVs.U || rawEVs;
    }

    if (!evs || !Array.isArray(evs) || !Array.isArray(evs[0])) {
        throw new Error("Could not interpret eigenvectors from pcaJs.getEigenVectors output.");
    }

    // Ensure each eigenvector length equals number of features.
    if (evs[0].length !== nFeatures) {
        // Try transpose if dimensions are flipped
        if (evs.length === nFeatures) {
            evs = transpose(evs);
        }
    }

    if (evs[0].length !== nFeatures) {
        throw new Error(`Eigenvector length ${evs[0].length} does not match feature count ${nFeatures}. Check data orientation passed to PCA.`);
    }

    // Shape: [nComponents][nFeatures]
    return evs;
}

function matMul(A, B) {
    // A: n x p, B: p x k -> C: n x k
    const n = A.length, p = A[0].length, k = B[0].length;
    const C = Array.from({ length: n }, () => Array(k).fill(0));
    for (let i = 0; i < n; i++) {
        for (let kk = 0; kk < k; kk++) {
            let s = 0;
            for (let j = 0; j < p; j++) s += A[i][j] * B[j][kk];
            C[i][kk] = s;
        }
    }
    return C;
}

function columnVariance(X) {
    const nRows = X.length, nCols = X[0].length;
    const vars = Array(nCols).fill(0);
    for (let j = 0; j < nCols; j++) {
        let mean = 0;
        for (let i = 0; i < nRows; i++) mean += X[i][j];
        mean /= nRows;
        let ss = 0;
        for (let i = 0; i < nRows; i++) {
            const d = X[i][j] - mean;
            ss += d * d;
        }
        vars[j] = ss / Math.max(1, (nRows - 1));
    }
    return vars;
}

/* -----------------------------
   Run PCA on filtered matrix
----------------------------- */
function runPCA() {

    // Parse raw data as numeric
    let dataMatrix = matrix.map(row => row.map(v => Number.isFinite(parseFloat(v)) ? parseFloat(v) : 0));
    let geneList = genes.slice();

    const filtered = applyFilters(dataMatrix, geneList);
    dataMatrix = filtered.matrix;
    geneList = filtered.genes;
    console.log("geneList:", geneList);


    // top N variable genes
    // if (topN && topN > 0 && topN < geneList.length) {
    //     const topRes = filterTopGenes(dataMatrix, geneList, topN);
    //     dataMatrix = topRes.filtered;
    //     geneList = topRes.genes;
    // }

    // Remove true zero-variance columns
    console.log("Matrix BEFORE variance filter:", dataMatrix.slice(0,5));
    console.log("Genes BEFORE variance filter:", geneList);
    console.log("Num rows:", dataMatrix.length);
    console.log("Num cols:", dataMatrix[0]?.length);
    let { filteredMatrix, filteredGenes } = removeZeroVarianceColumns(dataMatrix, geneList);
    if (!filteredMatrix.length || !filteredMatrix[0].length) {
        console.warn("All columns filtered out. Nothing to run PCA on.");
        return;
    }
    console.log("Filtered matrix sample:", filteredMatrix.slice(0, 3));

    // Center columns
    const { centered: centeredMatrix } = centerMatrix(filteredMatrix);
    const nSamples = centeredMatrix.length;
    const nFeatures = centeredMatrix[0].length;

    // Get/unwrap eigenvectors
    const pcaJs = window.pcaJs;
    const rawEVs = pcaJs.getEigenVectors(centeredMatrix);
    let eigenVectors = unwrapEigenvectors(rawEVs, nFeatures); // [nComponents][nFeatures]

    // Arrange loadings matrix V as nFeatures x nComponents (each column = one eigenvector)
    const nComponents = eigenVectors.length;
    const V = Array.from({ length: nFeatures }, (_, j) => eigenVectors.map(ev => ev[j]));

    // Scores = X * V
    pcaScores = matMul(centeredMatrix, V);

    // Loadings
    // Using eigenvectors as loadings is common; here V is nFeatures x nComponents, so buildLoadingsTable can show genes (rows) by PCs (cols)
    pcaLoadings = V;

    // Explained variance
    // Component variances = variance of scores per component
    const compVars = Array(nComponents).fill(0).map((_, c) => {
        const col = pcaScores.map(r => r[c]);
        let mean = 0;
        for (let i = 0; i < col.length; i++) mean += col[i];
        mean /= col.length;
        let ss = 0;
        for (let i = 0; i < col.length; i++) {
            const d = col[i] - mean;
            ss += d * d;
        }
        return ss / Math.max(1, (col.length - 1));
    });

    // Total variance = sum of feature variances in the centered data
    const featVars = columnVariance(centeredMatrix);
    const totalVariance = featVars.reduce((a, b) => a + b, 0);

    let explainedVariance = compVars.map(v => v / totalVariance);

    // Safety guardrails & logging
    if (!Number.isFinite(totalVariance) || totalVariance <= 0) {
        console.warn("Total variance is non-finite or zero; explained variance cannot be computed meaningfully.");
        explainedVariance = compVars.map(_ => 0);
    }
    if (explainedVariance.some(x => !Number.isFinite(x))) {
        console.warn("Found NaN/Inf in explained variance; check eigenvector shapes and input data types.");
    }

    populatePCSelectors(nComponents);
    updatePCAPlot(pcaScores);
    plotScree(explainedVariance);
    buildValuesTable(pcaScores, samples);
    buildLoadingsTable(pcaLoadings, filteredGenes);

    console.log("PCA complete:", {
        nSamples, nFeatures, nComponents,
        scoresSample: pcaScores.slice(0, 3),
        loadingsSample: pcaLoadings.slice(0, 3),
        explainedVariance
    });
}


// Optional: expose runPCA globally if needed
window.runPCA = runPCA;
``