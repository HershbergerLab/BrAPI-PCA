let matrix = [];
let samples = [];
let genes = [];

let brapi_token = null;


/* -----------------------------
   Authenticate with BrAPI
----------------------------- */

async function getToken() {

    const username = document.getElementById("brapi_username").value;
    const password = document.getElementById("brapi_password").value;
    const url = document.getElementById("brapi_url").value;

    const token_url =
        `${url}/brapi/v1/token/?username=${username}&password=${password}&grant_type=password`;

    const response = await fetch(token_url);

    if (!response.ok) {
        alert("Login failed");
        throw new Error("Authentication failed");
    }

    const json = await response.json();

    brapi_token = json.access_token;

    return brapi_token;
}


/* -----------------------------
   Load transcriptomics matrix
----------------------------- */

async function loadBrAPI(){
    const url =
        document.getElementById("brapi_url").value;

    const protocol =
        document.getElementById("protocol_id").value;

    try {
        showLoading();

        await getToken();

        const matrix_url =
            `${url}/brapi/v2/transcriptomics/matrix?instanceDbId=${protocol}`;

        const response = await fetch(matrix_url, {

            headers: {
                "Authorization": `Bearer ${brapi_token}`,
                "Accept": "application/json"
            }

        });

        if(!response.ok){
            hideLoading();
            alert("Failed to load transcriptomics matrix");
            return;
        }

        const json = await response.json();

        console.log("Transcriptomics matrix:", json);

        parseMatrix(json);

        hideLoading();
        showSuccess();
        //alert("Matrix loaded from BrAPI");

    } catch(err){
        hideLoading();
        console.error(err);
        alert("Error loading BrAPI data");

    }
}


/* -----------------------------
   Convert BrAPI matrix
----------------------------- */

function parseMatrix(brapi){

    const result = brapi.result;

    /* genes */

    genes = result.columnHeaders.map(
        g => g.geneId
    );

    /* samples */

    samples = result.data.map(
        r => r.observationUnitName
    );

    /* matrix */

    matrix = result.data.map(rowObj =>

        rowObj.row.map(v => {

            if(v === "" || v === null){
                return 0;
            }

            return Number(v);

        })

    );

    console.log("Samples:", samples.length);
    console.log("Genes:", genes.length);
    console.log("Matrix rows:", matrix.length);
    console.log("matrix:", matrix);
}

/* -----------------------------
   File Upload
----------------------------- */

function loadFile(){

    const file =
        document.getElementById("file_input").files[0];

    const reader = new FileReader();

    reader.onload = e => {

        const text = e.target.result;

        parseCSV(text);

        alert("File loaded");
    };

    reader.readAsText(file);
}


function parseCSV(text){


    const rows = text.trim().split("\n");

    // 🔥 Detect delimiter
    const delimiter = rows[0].includes("\t") ? "\t" : ",";

    const header = rows[0].split(delimiter);

    console.log("Detected delimiter:", delimiter);

    // Identify where gene columns start
    // Assuming genes start AFTER known metadata columns
    const metadataCols = ["sample_name", "device_id", "comments"];

    const geneStartIdx = header.findIndex(h => !metadataCols.includes(h));

    if (geneStartIdx === -1) {
        alert("Could not detect gene columns");
        return;
    }

    // Extract genes
    genes = header.slice(geneStartIdx);

    matrix = [];
    samples = [];

    for (let i = 1; i < rows.length; i++) {

        if (!rows[i].trim()) continue;

        const cols = rows[i].split(delimiter);

        // Sample name is first column
        samples.push(cols[0]);

        const values = cols.slice(geneStartIdx).map(v => {
            if (v === "" || v === null) return 0;
            const num = Number(v);
            return Number.isFinite(num) ? num : 0;
        });

        matrix.push(values);
    }
    showFileUploadSuccess();

    console.log("File parsed:");
    console.log("Samples:", samples.length);
    console.log("Genes:", genes.length);
    console.log("Matrix rows:", matrix.length);
}

function showLoading() {
  document.getElementById("loading-modal").classList.remove("hidden");
}

function hideLoading() {
  document.getElementById("loading-modal").classList.add("hidden");
}

function showSuccess() {
  document.getElementById("upload-success").classList.remove("hidden");
}

function showFileUploadSuccess() {
    document.getElementById("file-upload-success").classList.remove("hidden");
}