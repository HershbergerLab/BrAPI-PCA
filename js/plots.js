// plots.js

/* -----------------------------
   Update PCA scatter plot
----------------------------- */
function updatePCAPlot(pcaScores) {
    const pcXSelect = document.getElementById("pc_x");
    const pcYSelect = document.getElementById("pc_y");
    const showLabels = document.getElementById("show_labels").checked;
    const pointSize = parseInt(document.getElementById("point_size").value);

    // Get selected PCs (default to PC1 and PC2)
    const xIndex = pcXSelect.value ? parseInt(pcXSelect.value) : 0;
    const yIndex = pcYSelect.value ? parseInt(pcYSelect.value) : 1;

    // Prepare trace
    const trace = {
        x: pcaScores.map(row => row[xIndex]),
        y: pcaScores.map(row => row[yIndex]),
        text: showLabels ? samples : null,
        mode: 'markers+text',
        type: 'scatter',
        marker: {
            size: pointSize
        },
        textposition: 'top center'
    };

    const layout = {
        title: `PCA Plot: PC${xIndex+1} vs PC${yIndex+1}`,
        xaxis: { title: `PC${xIndex+1}` },
        yaxis: { title: `PC${yIndex+1}` },
        hovermode: 'closest'
    };

    Plotly.newPlot("pca_plot", [trace], layout, {responsive: true});
}

/* -----------------------------
   Plot Scree (explained variance)
----------------------------- */
function plotScree(explainedVariance) {
    const trace = {
        x: explainedVariance.map((_, i) => `PC${i+1}`),
        y: explainedVariance,
        type: 'bar'
    };

    const layout = {
        title: "Scree Plot (Explained Variance)",
        xaxis: { title: "Principal Components" },
        yaxis: { title: "Variance Explained" }
    };

    Plotly.newPlot("scree_plot", [trace], layout, {responsive: true});
}

/* -----------------------------
   Populate PC selectors dynamically
----------------------------- */
function populatePCSelectors(numPCs) {
    const pcX = document.getElementById("pc_x");
    const pcY = document.getElementById("pc_y");

    pcX.innerHTML = "";
    pcY.innerHTML = "";

    for (let i = 0; i < numPCs; i++) {
        const optionX = document.createElement("option");
        optionX.value = i;
        optionX.textContent = `PC${i+1}`;
        pcX.appendChild(optionX);

        const optionY = document.createElement("option");
        optionY.value = i;
        optionY.textContent = `PC${i+1}`;
        pcY.appendChild(optionY);
    }

    pcX.value = 0; // Default X = PC1
    pcY.value = 1; // Default Y = PC2
}