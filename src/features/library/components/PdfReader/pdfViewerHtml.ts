// pdf.js 3.11.174 (classic build, works in a WebView without module support), loaded from cdnjs.
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

/**
 * The page shown inside the WebView. React Native drives it with injected calls
 * (loadPdf(base64, page), goTo(page), setZoom(factor)) and receives
 * { type: 'ready' | 'page' | 'error', ... } messages back through postMessage.
 * One page at a time, fitted to the screen width, drawn on a canvas.
 */
export const PDF_VIEWER_HTML = `<!doctype html>
<html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>
  html,body{margin:0;padding:0;background:#ece9e2;}
  #box{overflow:auto;-webkit-overflow-scrolling:touch;width:100vw;height:100vh;}
  canvas{display:block;margin:0 auto;background:#fff;}
</style></head>
<body><div id="box"><canvas id="c"></canvas></div>
<script src="${PDFJS}"></script>
<script>
  function send(m){ window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
  var doc=null, page=1, zoom=1, token=0;
  if(!window.pdfjsLib){ send({type:'error',message:'The reader could not be loaded. Check your connection and try again.'}); }
  else { pdfjsLib.GlobalWorkerOptions.workerSrc='${WORKER}'; }
  function draw(){
    if(!doc) return;
    var my=++token;
    doc.getPage(page).then(function(p){
      if(my!==token) return;
      var base=p.getViewport({scale:1});
      var scale=((document.getElementById('box').clientWidth-2)/base.width)*zoom;
      var vp=p.getViewport({scale:scale});
      var ratio=window.devicePixelRatio||1;
      var c=document.getElementById('c');
      c.width=Math.floor(vp.width*ratio); c.height=Math.floor(vp.height*ratio);
      c.style.width=Math.floor(vp.width)+'px'; c.style.height=Math.floor(vp.height)+'px';
      return p.render({canvasContext:c.getContext('2d'),viewport:vp,transform:ratio===1?null:[ratio,0,0,ratio,0,0]}).promise;
    }).then(function(){ if(my===token) send({type:'rendered'}); })
    .catch(function(){ if(my===token) send({type:'error',message:'This page could not be drawn.'}); });
  }
  window.loadPdf=function(b64,start){
    try{
      var bin=atob(b64), bytes=new Uint8Array(bin.length);
      for(var i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
      pdfjsLib.getDocument({data:bytes}).promise.then(function(d){
        doc=d; page=Math.min(Math.max(1,start||1),d.numPages);
        send({type:'ready',page:page,total:d.numPages}); draw();
      },function(){ send({type:'error',message:'This file could not be opened as a PDF.'}); });
    }catch(e){ send({type:'error',message:'This file could not be opened as a PDF.'}); }
  };
  window.goTo=function(n){
    if(!doc) return;
    page=Math.min(Math.max(1,n),doc.numPages);
    document.getElementById('box').scrollTo(0,0);
    send({type:'page',page:page,total:doc.numPages}); draw();
  };
  window.setZoom=function(z){ zoom=z; draw(); };
  window.addEventListener('resize',draw);
</script></body></html>`;
