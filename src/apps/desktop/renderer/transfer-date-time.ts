/** Local system time in a stable table format on every supported platform. */
export function transferDateTime(value:number|undefined):string{
 if(value===undefined||!Number.isFinite(value))return '—';
 const date=new Date(value);if(!Number.isFinite(date.getTime()))return '—';
 const pad=(n:number)=>String(n).padStart(2,'0');
 return `${String(date.getFullYear()).padStart(4,'0')}-${pad(date.getMonth()+1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
