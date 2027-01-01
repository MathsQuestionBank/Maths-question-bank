const months=["january","february","march","april","may","june","july","august","september","october","november","december"];
function seriesDate(label:string):number|null {
 const match=/^([a-z]+)\s+(\d{4})$/i.exec(label.trim());
 if(!match)return null;
 const name=match[1].toLowerCase();
 const month=months.findIndex(m=>m===name||m.slice(0,3)===name||m==="september"&&name==="sept");
 return month<0?null:Number(match[2])*12+month;
}

/** Keep June together, then November, newest first within each; other dated series follow. */
function seriesGroup(date:number):number {
 const month=date%12;
 return month===5?0:month===10?1:2;
}
export function examSeriesOptions(series:readonly string[]):string[]{
 const unique=[...new Set(series)].filter(label=>label!=="All");
 return ["All",...unique.sort((a,b)=>{
  const x=seriesDate(a),y=seriesDate(b);
  if(x===null&&y!==null)return 1;
  if(x!==null&&y===null)return -1;
  if(x!==null&&y!==null){
   const group=seriesGroup(x)-seriesGroup(y);
   if(group)return group;
   if(x!==y)return y-x;
  }
  return a.localeCompare(b,"en-GB",{numeric:true})||(a<b?-1:a>b?1:0);
 })];
}
