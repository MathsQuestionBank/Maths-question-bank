const months=["january","february","march","april","may","june","july","august","september","october","november","december"];
function seriesDate(label:string):number|null {
 const match=/^([a-z]+)\s+(\d{4})$/i.exec(label.trim());
 if(!match)return null;
 const name=match[1].toLowerCase();
 const month=months.findIndex(m=>m===name||m.slice(0,3)===name||m==="september"&&name==="sept");
 return month<0?null:Number(match[2])*12+month;
}

/** Latest actual exam series first; preserve unrecognised labels after dated series. */
export function examSeriesOptions(series:readonly string[]):string[]{
 const unique=[...new Set(series)].filter(label=>label!=="All");
 return ["All",...unique.sort((a,b)=>{
  const x=seriesDate(a),y=seriesDate(b);
  if(x===null&&y!==null)return 1;
  if(x!==null&&y===null)return -1;
  if(x!==null&&y!==null&&x!==y)return y-x;
  return a.localeCompare(b,"en-GB",{numeric:true})||(a<b?-1:a>b?1:0);
 })];
}
