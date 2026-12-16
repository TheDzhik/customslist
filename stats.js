const archive = Object.values(g);
const fmt = value => value.toLocaleString('ru-RU');
const pct = (value,total) => total ? (value/total*100).toLocaleString('ru-RU',{maximumFractionDigits:value>0&&value/total<0.01?1:0}) : '0';
const collections = servers.map((_,id)=>({id,items:archive.filter(item=>item.Servers.includes(id))}));
collections.forEach(server=>server.exclusive=server.items.filter(item=>item.Servers.length===1));
const shared = archive.filter(item=>item.Servers.length>1);
const exclusive = archive.filter(item=>item.Servers.length===1);
const shararamCount = new Set(archive.map(item => item.ShararamId).filter(Boolean)).size;
const maxReach = Math.max(0,...archive.map(item=>item.Servers.length));
const champions = archive.filter(item=>item.Servers.length===maxReach);
const pairs = [];
for(let a=0;a<servers.length;a++) for(let b=a+1;b<servers.length;b++) pairs.push({a,b,count:archive.filter(item=>item.Servers.includes(a)&&item.Servers.includes(b)).length});
pairs.sort((a,b)=>b.count-a.count);
const strongest = pairs[0];
const listUrl = ids => './index.html#?servers='+ids.join(',')+'&serverMatch=all';
const serverTags = item => item.Servers.map(id=>`<a class="tag" href="${listUrl([id])}">${serverMatchLabel(item,id)}</a>`).join('');
function card(item) {
    return `<article class="find-card"><a class="find-image" href="./item.html?id=${item.Id}" aria-label="${escapeHtml(primaryName(item))}">${previewHtml(item.Id,primaryName(item))}</a><div class="find-info"><small class="muted">#${item.Id} · ${escapeHtml(typeLabel(item.LayerId))}</small><h3><a href="./item.html?id=${item.Id}">${escapeHtml(primaryName(item))}</a></h3><div>${serverTags(item)}</div></div></article>`;
}
const typeCounts = Object.entries(archive.reduce((result,item)=>{result[item.LayerId]=(result[item.LayerId]||0)+1;return result;},{})).sort((a,b)=>b[1]-a[1]);
document.getElementById('statsContent').innerHTML=`
    <section class="stat-totals" aria-label="Сводка">
        <div class="stat-total"><span>Всего вещей</span><strong>${fmt(archive.length)}</strong></div>
        <div class="stat-total"><span>В одной приватке</span><strong>${fmt(exclusive.length)}</strong></div>
        <div class="stat-total"><span>В нескольких</span><strong>${fmt(shared.length)}</strong></div>
        <a class="stat-total link" href="./shararam.html"><span>Кастомы в Шарараме</span><strong>${fmt(shararamCount)}</strong></a>
    </section>
    <div class="stats-columns">
        <section class="stats-panel">
            <div class="chart-toolbar">
                <h2 class="section-title">По приваткам</h2>
                <select class="select" id="collectionSort" aria-label="Сортировка приваток">
                    <option value="total">По числу вещей</option>
                    <option value="exclusive">По доле уникальных</option>
                </select>
            </div>
            <div class="bar-legend"><span><i class="legend-dot exclusive-dot"></i>Только здесь</span><span><i class="legend-dot shared-dot"></i>Общие</span></div><div id="collectionBars"></div>
        </section>
        <section class="stats-panel">
            <h2 class="section-title">По типам</h2>
            <div class="type-bars">${typeCounts.map(([layer,count])=>`<div class="type-row"><div><span>${escapeHtml(typeLabel(Number(layer)))}</span><strong>${fmt(count)} <small>${pct(count,archive.length)}%</small></strong></div><div class="bar-track"><span style="width:${count/typeCounts[0][1]*100}%"></span></div></div>`).join('')}</div>
        </section>
    </div>
    <section class="stats-panel">
        <h2 class="section-title">Общие вещи</h2>
        <div class="matrix-wrap"><table class="overlap-matrix" aria-label="Пересечения коллекций приваток"><thead><tr><th scope="col">Приватка</th>${servers.map((_,id)=>`<th scope="col">${escapeHtml(serverLabel(id))}</th>`).join('')}</tr></thead><tbody>${servers.map((_,a)=>`<tr><th scope="row">${escapeHtml(serverLabel(a))}</th>${servers.map((_,b)=>{
            const count=a===b?collections[a].items.length:pairs.find(pair=>pair.a===Math.min(a,b)&&pair.b===Math.max(a,b)).count;
            return `<td>${a===b?`<a class="matrix-diagonal" href="${listUrl([a])}" aria-label="Все вещи ${escapeHtml(serverLabel(a))}: ${count}">${fmt(count)}</a>`:count?`<a class="matrix-cell" style="--intensity:${0.08+count/Math.max(1,strongest.count)*0.6}" href="${listUrl([a,b])}" aria-label="${escapeHtml(serverLabel(a))} и ${escapeHtml(serverLabel(b))}: ${count} общих вещей">${fmt(count)}</a>`:'<span class="matrix-zero">0</span>'}</td>`;
        }).join('')}</tr>`).join('')}</tbody></table></div>
    </section>
    <section class="stats-panel">
        <h2 class="section-title">Вещи в ${maxReach} из ${servers.length} приваток</h2>
        <div class="find-grid" id="championCards"></div>
        <div class="panel-actions">
            <span class="muted" id="championStatus" aria-live="polite"></span>
            <button class="button secondary" id="nextChampions" type="button">Следующие</button>
        </div>
    </section>
`;

let championPage=0;
function showChampions() {
    const start=championPage*3;
    document.getElementById('championCards').innerHTML=champions.slice(start,start+3).map(card).join('');
    document.getElementById('championStatus').textContent=champions.length?`${start+1}–${Math.min(start+3,champions.length)} из ${fmt(champions.length)}`:'Пока нет вещей';
    document.getElementById('nextChampions').hidden=champions.length<=3;
}
document.getElementById('nextChampions').addEventListener('click',()=>{championPage=(championPage+1)%Math.ceil(champions.length/3);showChampions();});
function showCollectionBars() {
    const sorted=[...collections].sort(document.getElementById('collectionSort').value==='exclusive' ? (a,b)=>(b.exclusive.length/(b.items.length||1))-(a.exclusive.length/(a.items.length||1)) : (a,b)=>b.items.length-a.items.length);
    const max=Math.max(1,...collections.map(server=>server.items.length));
    document.getElementById('collectionBars').innerHTML=sorted.map(server=>`<a class="collection-row" href="${listUrl([server.id])}"><div><strong>${escapeHtml(serverLabel(server.id))}</strong><span>${fmt(server.items.length)}</span></div><div class="bar-track collection-track"><span class="exclusive-fill" style="width:${server.exclusive.length/max*100}%"></span><span class="shared-fill" style="width:${(server.items.length-server.exclusive.length)/max*100}%"></span></div><small class="muted"><i class="legend-dot exclusive-dot"></i>${fmt(server.exclusive.length)} (${pct(server.exclusive.length,server.items.length)}%)</small></a>`).join('');
}
document.getElementById('collectionSort').addEventListener('change',showCollectionBars);
showChampions();showCollectionBars();
