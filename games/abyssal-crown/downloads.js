(() => {
  const base=new URL("./",location.href);
  async function get(path,asText=true) {
    const res=await fetch(new URL(path,base)); if(!res.ok) throw Error("Download failed"); return asText?res.text():res.blob();
  }
  function dataURI(blob) {return new Promise((resolve,reject)=>{const f=new FileReader();f.onload=()=>resolve(f.result);f.onerror=reject;f.readAsDataURL(blob);});}
  async function standalone(){
    const [html, css, js]=await Promise.all([get("index.html"),get("style.css"),get("game.js")]);
    const paths=[...new Set([...css.matchAll(/url\((assets\/[^)]+)\)/g)].map(m=>m[1]))];
    const pairs=await Promise.all(paths.map(async path=>[path,await dataURI(await get(path,false))]));
    let style=css; for(const [path,uri] of pairs) style=style.replaceAll("url("+path+")","url("+uri+")");
    const favicon=await dataURI(await get("assets/favicon.png",false));
    return html.replace('<link rel="stylesheet" href="./style.css">',()=>"<style>"+style+"</style>")
       .replace('<script src="./game.js"></script><script src="./downloads.js"></script>',()=>"<script>"+js+"</script>")
       .replace('href="assets/favicon.png"','href="'+favicon+'"');
  }
  function zipOne(name, data){
    const filename=new TextEncoder().encode(name); let crc=0xffffffff;
    for(const b of data){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^(0xedb88320&-(crc&1));}crc=(crc^0xffffffff)>>>0;
    const local=new Uint8Array(30+filename.length),lv=new DataView(local.buffer);
    lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,filename.length,true);local.set(filename,30);
    const central=new Uint8Array(46+filename.length),cv=new DataView(central.buffer);
    cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,filename.length,true);central.set(filename,46);
    const end=new Uint8Array(22),ev=new DataView(end.buffer);
    ev.setUint32(0,0x06054b50,true);ev.setUint16(8,1,true);ev.setUint16(10,1,true);ev.setUint32(12,central.length,true);ev.setUint32(16,local.length+data.length,true);
    return new Blob([local,data,central,end],{type:"application/zip"});
  }
  document.addEventListener("click",async event=>{
    const a=event.target.closest?.('a.getfile[download]'); if(!a) return;
    const name=a.getAttribute("href"); if(!["AbyssalCrown.html","AbyssalCrown-Play.zip"].includes(name)) return;
    event.preventDefault(); if(a.dataset.loading)return;
    const label=a.textContent; a.dataset.loading="1"; a.textContent="ファイルを準備中…";
    try{
      const html=await standalone();
      const blob=name.endsWith(".zip")?zipOne("AbyssalCrown.html",new TextEncoder().encode(html)):new Blob([html],{type:"text/html;charset=utf-8"});
      const link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    }catch(e){alert("ダウンロードに失敗しました。通信状態を確認して再試行してください。");}
    finally{a.textContent=label;delete a.dataset.loading;}
  },true);
})();
