class BrAPIClient {

    constructor(baseURL){
        this.baseURL = baseURL.replace(/\/$/,"");
        this.token = null;
    }

    async login(username,password){
        const url =
        `${this.baseURL}/token/?username=${username}&password=${password}&grant_type=password`;
        const res = await fetch(url);

        if(!res.ok){
            throw new Error("Authentication failed");
        }
        const json = await res.json();

        this.token = json.access_token;

        return this.token;
    }

    headers(){

        const h = {
            "Accept":"application/json"        };

        if(this.token){
            h["Authorization"]=`Bearer ${this.token}`;
        }

        return h;
}

async request(endpoint,params={}){

    const url = new URL(this.baseURL + endpoint);

    Object.keys(params).forEach(k=>{
        url.searchParams.append(k,params[k]);
    });

    const res = await fetch(url,{
        headers:this.headers()
    });

    if(!res.ok){
        throw new Error("BrAPI request failed");
    }

    return res.json();
}

async paginatedRequest(endpoint,params={}){

    let page = 0;
    let results = [];
    let totalPages = 1;

    while(page < totalPages){

        const data = await this.request(endpoint,{
            ...params,
            page:page
        });

        if(data.result.data){
            results.push(...data.result.data);
        }

        totalPages =
        data.metadata?.pagination?.totalPages || 1;

        page++;
    }

    return results;
}


/* ----------------------------
   Transcriptomics endpoints
---------------------------- */

async getTranscriptomicsMatrix(instanceDbId){

    const data = await this.request(
        "/v2/transcriptomics/matrix",
        {instanceDbId}
    );

    return data.result;
}

async getTranscriptomicsInstances(studyDbId){

    return this.paginatedRequest(
        "/v2/transcriptomics",
        {studyDbId}
    );

}

}

window.BrAPIClient = BrAPIClient;