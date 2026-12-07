const games=[
{name:"Blood Strike",platform:"Mobile / PC",type:"free",price:"Gratuit",desc:"Battle royale et action multijoueur.",mark:"BS",iconUrl:"https://www.google.com/s2/favicons?domain=blood-strike.com&sz=256",url:"https://www.blood-strike.com/"},
{name:"Mech Arena",platform:"Mobile / PC",type:"free",price:"Gratuit",desc:"Combats multijoueurs de robots.",mark:"MA",iconUrl:"https://www.google.com/s2/favicons?domain=mech-arena.com&sz=256",url:"https://www.mech-arena.com/"},
{name:"Fortnite",platform:"PC / Console / Mobile",type:"free",price:"Gratuit",desc:"Battle royale et expériences créatives.",mark:"F",iconUrl:"https://www.google.com/s2/favicons?domain=fortnite.com&sz=256",url:"https://www.fortnite.com/"},
{name:"Rocket League",platform:"PC / Console",type:"free",price:"Gratuit",desc:"Football spectaculaire avec des voitures.",mark:"RL",iconUrl:"https://www.google.com/s2/favicons?domain=rocketleague.com&sz=256",url:"https://www.rocketleague.com/"},
{name:"Apex Legends",platform:"PC / Console",type:"free",price:"Gratuit",desc:"Jeu de tir en escouade.",mark:"APEX",iconUrl:"https://www.google.com/s2/favicons?domain=ea.com&sz=256",url:"https://www.ea.com/games/apex-legends"},
{name:"Minecraft",platform:"PC / Console / Mobile",type:"paid",price:"Prix à confirmer",desc:"Construis et explore des mondes.",mark:"MC",iconUrl:"https://www.google.com/s2/favicons?domain=minecraft.net&sz=256",url:"https://www.minecraft.net/"},
{name:"Grand Theft Auto V",platform:"PC / Console",type:"paid",price:"Prix à confirmer",desc:"Aventure en monde ouvert.",mark:"GTA",iconUrl:"https://www.google.com/s2/favicons?domain=rockstargames.com&sz=256",url:"https://www.rockstargames.com/gta-v"},
{name:"Hades II",platform:"PC",type:"paid",price:"Prix à confirmer",desc:"Action et aventure mythologique.",mark:"H2",iconUrl:"https://www.google.com/s2/favicons?domain=supergiantgames.com&sz=256",url:"https://www.supergiantgames.com/games/hades-ii/"}
];
let filter="all",cart=[];
const gamesEl=document.querySelector("#games");
function render(){
 const q=document.querySelector("#search").value.toLowerCase();
 gamesEl.innerHTML="";
 games.filter(g=>(filter==="all"||g.type===filter)&&g.name.toLowerCase().includes(q)).forEach(g=>{
  const c=document.createElement("article");c.className="game";
  c.innerHTML=`<div class="cover"><img src="${g.iconUrl}" alt="Icône officielle de ${g.name}" loading="lazy"><span class="fallback" hidden>${g.mark}</span></div><div class="gameInfo"><h3>${g.name}</h3><p>${g.desc}</p><small>${g.platform}</small><div class="meta"><span class="price">${g.price}</span><button>Découvrir</button></div></div>`;
  const img=c.querySelector("img");
  img.addEventListener("error",()=>{img.hidden=true;c.querySelector(".fallback").hidden=false;});
  c.querySelector("button").onclick=()=>{
   document.querySelector("#detailContent").innerHTML=`<h2>${g.name}</h2><img class="detail-logo" src="${g.iconUrl}" alt="Icône de ${g.name}"><p>${g.desc}</p><p>Plateforme : ${g.platform}</p><p>${g.price}</p><a class="cta" href="${g.url}" target="_blank" rel="noopener">Site officiel du jeu</a>`;
   document.querySelector("#details").showModal();
  };
  gamesEl.append(c);
 });
}
document.querySelector("#search").addEventListener("input",render);
document.querySelectorAll("[data-filter]").forEach(b=>b.onclick=()=>{filter=b.dataset.filter;document.querySelectorAll("[data-filter]").forEach(x=>x.classList.toggle("active",x===b));render()});
document.querySelector("#closeDetails").onclick=()=>document.querySelector("#details").close();
document.querySelector("#cartBtn").onclick=()=>document.querySelector("#cart").showModal();
document.querySelector("#closeCart").onclick=()=>document.querySelector("#cart").close();
render();
