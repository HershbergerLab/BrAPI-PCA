// tables.js

/* -----------------------------
   Build PCA Values Table
----------------------------- */
function buildValuesTable(pcaScores, sampleNames) {
    const table = document.getElementById("values_table");
    table.innerHTML = "";

    if (!pcaScores || !pcaScores.length) return;

    // Header row
    const header = document.createElement("tr");
    const thSample = document.createElement("th");
    thSample.textContent = "Sample";
    header.appendChild(thSample);

    for (let i = 0; i < pcaScores[0].length; i++) {
        const th = document.createElement("th");
        th.textContent = `PC${i+1}`;
        header.appendChild(th);
    }
    table.appendChild(header);

    // Data rows
    for (let i = 0; i < pcaScores.length; i++) {
        const row = document.createElement("tr");
        const tdSample = document.createElement("td");
        tdSample.textContent = sampleNames[i];
        row.appendChild(tdSample);

        for (let j = 0; j < pcaScores[i].length; j++) {
            const td = document.createElement("td");
            td.textContent = pcaScores[i][j].toFixed(4);
            row.appendChild(td);
        }

        table.appendChild(row);
    }
}

/* -----------------------------
   Build PCA Loadings Table
----------------------------- */
function buildLoadingsTable(pcaLoadings, geneNames) {
    const table = document.getElementById("loadings_table");
    table.innerHTML = "";

    if (!pcaLoadings || !pcaLoadings.length) return;

    // Header row
    const header = document.createElement("tr");
    const thGene = document.createElement("th");
    thGene.textContent = "Gene";
    header.appendChild(thGene);

    for (let i = 0; i < pcaLoadings[0].length; i++) {
        const th = document.createElement("th");
        th.textContent = `PC${i+1}`;
        header.appendChild(th);
    }
    table.appendChild(header);

    // Data rows
    for (let i = 0; i < pcaLoadings.length; i++) {
        const row = document.createElement("tr");
        const tdGene = document.createElement("td");
        tdGene.textContent = geneNames[i];
        row.appendChild(tdGene);

        for (let j = 0; j < pcaLoadings[i].length; j++) {
            const td = document.createElement("td");
            td.textContent = pcaLoadings[i][j].toFixed(4);
            row.appendChild(td);
        }

        table.appendChild(row);
    }
}