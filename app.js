const KEY="radarMilhas.offers.v1";
let offers=loadOffers();
const $=s=>document.querySelector(s);
const $$=s=>document.querySelectorAll(s);
function loadOffers(){try{return JSON.parse(localStorage.getItem(KEY)||"[]")}catch{return []}}
function save(){localStorage.setItem(KEY,JSON.stringify(offers));render()}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function status(o){const now=new Date();if(o.end && new Date(o.end)<now)return "expirada";if(o.start && new Date(o.start)>now)return "futura";return "ativa"}
function dateFmt(v){if(!v)return "Não informada";const d=new Date(v);return isNaN(d)?"Não informada":d.toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"})}
function render(){
 const soon=offers.filter(o=>o.end&&status(o)==="ativa"&&(new Date(o.end)-Date.now())<=48*3600*1000).length;
 $("#statTotal").textContent=offers.length;$("#statSoon").textContent=soon;
 const sorted=[...offers].sort((a,b)=>(b.created||"").localeCompare(a.created||""));
 $("#recentOffers").innerHTML=sorted.length?sorted.slice(0,3).map(card).join(""):'Nenhuma oferta cadastrada ainda. Adicione uma oferta verificada na aba Ofertas.';
 const q=$("#searchOffers").value.toLowerCase(),p=$("#filterProgram").value,s=$("#filterStatus").value;
 const filtered=sorted.filter(o=>(!q||(o.name+" "+o.program+" "+o.benefit).toLowerCase().includes(q))&&(!p||o.program===p)&&(!s||status(o)===s));
 $("#offerList").innerHTML=filtered.length?filtered.map(card).join(""):'Nenhuma oferta corresponde aos filtros.';
}
function card(o){const st=status(o),label={ativa:"Ativa",futura:"Programada",expirada:"Expirada"}[st];return `<article class="offer-card"><div class="offer-top"><div><h3>${escapeHtml(o.name)}</h3><div class="offer-sub">${escapeHtml(o.program)} • ${escapeHtml(o.type||"Campanha")}</div></div><span class="pill ${st}">${label}</span></div><p class="offer-benefit">${escapeHtml(o.benefit||"Sem descrição adicional.")}</p><div class="offer-meta"><span>Início: ${dateFmt(o.start)}</span><span>Fim: ${dateFmt(o.end)}</span>${o.cost?`<span>Milheiro: R$ ${Number(o.cost).toFixed(2).replace(".",",")}</span>`:""}</div><div class="offer-meta"><span>Verificado: ${escapeHtml(o.verified||"Não informado")}</span></div><div class="offer-actions">${o.url?`<a href="${escapeHtml(o.url)}" target="_blank" rel="noopener noreferrer">Abrir fonte oficial ↗</a>`:""}<button data-delete="${escapeHtml(o.id)}">Excluir</button></div></article>`}
function showTab(id){$$(".page").forEach(p=>p.classList.toggle("active",p.id===id));$$(".tab").forEach(t=>t.classList.toggle("active",t.dataset.tab===id));window.scrollTo({top:0,behavior:"smooth"})}
$$(".tab").forEach(t=>t.addEventListener("click",()=>showTab(t.dataset.tab)));
$$("[data-goto]").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.goto)));
$("#today").textContent=new Date().toLocaleDateString("pt-BR",{dateStyle:"full"});
$("#addOfferBtn").addEventListener("click",()=>$("#offerDialog").showModal());
$("#closeDialog").addEventListener("click",()=>$("#offerDialog").close());
$("#offerForm").addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.currentTarget);const o=Object.fromEntries(f.entries());o.id=crypto.randomUUID?crypto.randomUUID():String(Date.now());o.created=new Date().toISOString();offers.unshift(o);save();e.currentTarget.reset();$("#offerDialog").close();});
$("#offerList").addEventListener("click",e=>{const b=e.target.closest("[data-delete]");if(b&&confirm("Excluir esta oferta?")){offers=offers.filter(o=>o.id!==b.dataset.delete);save()}});
["searchOffers","filterProgram","filterStatus"].forEach(id=>$("#"+id).addEventListener("input",render));
function calc(){const c=Number($("#cost").value)||0,q=Number($("#quantity").value)||0,x=Number($("#extraCost").value)||0;const out=$("#costPerThousand"),ex=$("#calcExplanation");if(q<=0||c+x<=0){out.textContent="—";ex.textContent="Preencha valor e quantidade para calcular.";return}const v=(c+x)/q*1000;out.textContent=v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});ex.textContent=`Custo total considerado: ${(c+x).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})} para ${q.toLocaleString("pt-BR")} pontos/milhas.`}
["cost","quantity","extraCost"].forEach(id=>$("#"+id).addEventListener("input",calc));
$("#clearCalc").addEventListener("click",()=>{$("#cost").value="";$("#quantity").value="";$("#extraCost").value="0";calc()});
$("#exportBtn").addEventListener("click",()=>{const blob=new Blob([JSON.stringify({app:"Radar de Milhas",version:1,exportedAt:new Date().toISOString(),offers},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="backup-radar-milhas.json";a.click();URL.revokeObjectURL(a.href)});
$("#importFile").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());const arr=Array.isArray(data)?data:data.offers;if(!Array.isArray(arr))throw Error();if(!confirm(`Importar ${arr.length} ofertas? Os dados atuais serão substituídos.`))return;offers=arr.map((o,i)=>({...o,id:o.id||`import-${Date.now()}-${i}`,created:o.created||new Date().toISOString()}));save();alert("Backup importado.");}catch{alert("Arquivo inválido. Selecione um backup JSON exportado pelo Radar.")}e.target.value=""});
$("#resetBtn").addEventListener("click",()=>{if(confirm("Isso apagará todas as ofertas salvas neste dispositivo. Continuar?")){offers=[];save()}});
let deferredPrompt;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;$("#installBtn").classList.remove("hidden")});
$("#installBtn").addEventListener("click",async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$("#installBtn").classList.add("hidden")});
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
render();calc();

// Radar de descobertas: conteúdo gerado pelo workflow agendado do GitHub Actions.
let lastDiscoveryIds = new Set(JSON.parse(localStorage.getItem("radarMilhas.seenDiscoveries")||"[]"));
let currentDiscoveries = [];
async function loadDiscoveries({notify=false}={}){
  const box=$("#discoveries"); if(!box) return;
  try{
    const response=await fetch("./data/discoveries.json?ts="+Date.now(),{cache:"no-store"});
    if(!response.ok) throw new Error("Arquivo de descobertas ainda não publicado.");
    const data=await response.json();
    currentDiscoveries=data.items||[];
    $("#discoveryCount").textContent=currentDiscoveries.length;
    $("#scanDate").textContent=data.generated_at?new Date(data.generated_at).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"}):"—";
    $("#scanState").textContent=data.status==="ok"?"Coleta concluída":"Coleta com ressalvas";
    $("#feedCount").textContent=data.feed_count??0;
    box.innerHTML=currentDiscoveries.length?currentDiscoveries.slice(0,60).map(item=>`<article class="offer-card"><div class="offer-top"><div><h3>${escapeHtml(item.title||"Resultado sem título")}</h3><div class="offer-sub">${escapeHtml(item.program||"Programa não identificado")} • ${escapeHtml(item.source_name||"Feed de pesquisa")}</div></div><span class="discovery-tag">PENDENTE DE VERIFICAÇÃO</span></div><p class="offer-benefit">${escapeHtml(item.summary||"Abra a publicação para conferir os detalhes.")}</p><div class="offer-meta"><span>Publicado: ${escapeHtml(item.published||"Data não informada")}</span><span>Capturado: ${escapeHtml(item.found_at||"")}</span></div><div class="offer-actions"><a class="source-link" href="${escapeHtml(item.link||"#")}" target="_blank" rel="noopener noreferrer">Abrir resultado ↗</a>${item.official_url?`<a class="source-link" href="${escapeHtml(item.official_url)}" target="_blank" rel="noopener noreferrer">Página oficial ↗</a>`:""}</div></article>`).join(""):"Nenhum resultado encontrado na última coleta.";
    if(notify && "Notification" in window && Notification.permission==="granted"){
      const fresh=currentDiscoveries.filter(x=>!lastDiscoveryIds.has(x.id));
      if(fresh.length){new Notification("Radar de Milhas: novas descobertas",{body:`${fresh.length} novo(s) resultado(s) para conferir. Abra o Radar e valide as fontes oficiais.`});}
    }
    lastDiscoveryIds=new Set(currentDiscoveries.map(x=>x.id));
    localStorage.setItem("radarMilhas.seenDiscoveries",JSON.stringify([...lastDiscoveryIds].slice(-500)));
  }catch(err){
    $("#discoveryCount").textContent="—";$("#scanDate").textContent="—";$("#scanState").textContent="Feed não configurado";
    box.textContent="Ainda não há arquivo de coleta publicado. Siga o README para criar seus feeds do Google Alerts e ativar o workflow diário.";
  }
}
$("#refreshRadar")?.addEventListener("click",()=>loadDiscoveries({notify:true}));
$("#enableNotifications")?.addEventListener("click",async()=>{
  if(!("Notification" in window)){alert("Este navegador não oferece notificações web.");return}
  const permission=await Notification.requestPermission();
  if(permission==="granted"){alert("Notificações permitidas neste aparelho. O aviso será exibido quando o app estiver aberto e detectar novas descobertas.");loadDiscoveries({notify:true})}
  else alert("Permissão não concedida. Você pode alterar isso nas configurações do navegador.");
});
loadDiscoveries();
setInterval(()=>{if(document.visibilityState==="visible")loadDiscoveries({notify:true})},5*60*1000);
