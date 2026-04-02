function filterTopGenes(matrix,genes,n){
    const variances = genes.map((g,i)=>{

    let values = matrix.map(row=>row[i]);
    let mean = values.reduce((a,b)=>a+b)/values.length;

    let variance = values.reduce(
    (sum,v)=>sum+(v-mean)**2, 0 )/values.length;

    return {i,variance};
    });

    variances.sort((a,b)=>b.variance-a.variance);
    const indices = variances.slice(0,n).map(v=>v.i);
    
    const filtered = matrix.map(row => indices.map(i=>row[i]) );
    const newGenes = indices.map(i=>genes[i]);

    return {filtered,newGenes};

}