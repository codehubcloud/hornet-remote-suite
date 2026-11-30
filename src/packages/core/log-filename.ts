export function terminalLogFilename(title:string,format:string,date=new Date()){
 const characters=[...title.replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g,'_')].slice(0,100);
 while(Buffer.byteLength(characters.join(''),'utf8')>200)characters.pop();
 const safe=characters.join('').replace(/[. ]+$/,'')||'terminal';
 const pad=(n:number,length=2)=>String(n).padStart(length,'0');
 const stamp=[date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate()),pad(date.getHours()),pad(date.getMinutes()),pad(date.getSeconds()),pad(date.getMilliseconds(),3)].join('-');
 return 'hornet-'+safe+'-'+stamp+(format==='recording'?'.hrec':'.log');
}
