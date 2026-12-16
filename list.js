const items = Object.values(g);
let settings = loadSettings();
const byId = id => document.getElementById(id);
const normalize = value => String(value).normalize('NFC').toLowerCase()
    .replace(/ё/g, 'е').replace(/["'«»“”„‟‘’‚‛‹›`]/g, '').replace(/\s+/g, ' ').trim();
const searchNames = new Map(items.map(item => [item.Id, [...new Set(
    [item.Name, ...Object.values(item.Names), ...(item.Aliases || [])].map(normalize)
)]]));
function params() { return new URLSearchParams(location.hash.replace(/^#\?/,'')); }
function checkboxes(holder) { return [...byId(holder).querySelectorAll('input:checked')].map(el=>el.value); }
function navigate(p) { const hash = '#?' + p.toString(); if(location.hash===hash) render(); else location.hash=hash; }
function render() {
    const p=params(), q=normalize(p.get('q') || ''), selectedServers=(p.get('servers')||'').split(',').filter(Boolean), selectedLayers=(p.get('layers')||'').split(',').filter(Boolean);
    byId('instantlist_search').value=p.get('q')||'';
    const found=items.filter(item=>{
        const names = searchNames.get(item.Id);
        if(q && !(p.get('exact')==='1' ? names.includes(q) : names.some(n=>n.includes(q)) || String(item.Id)===q)) return false;
        if(selectedServers.length && !(p.get('serverMatch')==='all'
            ? selectedServers.every(id=>item.Servers.includes(Number(id)))
            : item.Servers.some(id=>selectedServers.includes(String(id))))) return false;
        if(selectedLayers.length && !layers(item).some(id=>selectedLayers.includes(String(id)))) return false;
        if(p.get('preview')==='yes' && !item.HasPreview) return false;
        if(p.get('preview')==='no' && item.HasPreview) return false;
        return true;
    });
    const pages=Math.max(1,Math.ceil(found.length/settings.itemsPerPage));
    const page=Math.min(pages,Math.max(1,Number.parseInt(p.get('page'),10)||1));
    byId('title').textContent=`Кастомные вещи · ${found.length} из ${items.length}`;
    const visible=Object.keys(columns).filter(k=>settings.columns[k]);
    const rows=found.slice((page-1)*settings.itemsPerPage,page*settings.itemsPerPage).map(item=>{
        const cells={preview:`<a href="./item.html?id=${item.Id}">${previewHtml(item.Id,primaryName(item))}</a>`,type:layers(item).map(typeLabel).map(escapeHtml).join(', '),servers:item.Servers.map(id=>`<a class="tag" href="#?servers=${id}">${serverMatchLabel(item,id)}</a>`).join(' '),names:namesHtml(item),layer:layers(item).join(', ')};
        return `<tr><td class="col-id">${item.Id}</td><td class="col-name"><a class="link" href="./item.html?id=${item.Id}">${escapeHtml(primaryName(item))}</a></td>${visible.map(k=>`<td class="col-${k}">${cells[k]}</td>`).join('')}</tr>`;
    });
    byId('table-holder').innerHTML=rows.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>ID</th><th>Название</th>${visible.map(k=>`<th>${columns[k]}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>` : '<div class="callout info"><p>Ничего не найдено. Попробуйте изменить фильтры.</p></div>';
    const links = [];
    const next = new URLSearchParams(p);
    for (let n = 1; n <= pages; n++) {
        if (n === page) {
            links.push(`<li><span class="current" aria-current="page">${n}</span></li>`);
        } else {
            next.set('page', n);
            links.push(`<li><a href="#?${escapeHtml(next.toString())}">${n}</a></li>`);
        }
    }
    byId('pages-holder').innerHTML = pages > 1
        ? `<nav aria-label="Страницы"><ul class="pagination">${links.join('')}</ul></nav>` : '';
}
function openSettingsModal() {
    byId('itemsPerPageSelect').value=settings.itemsPerPage;
    byId('themeSelect').value=settings.theme;
    byId('columnSettings').innerHTML='<label class="label"><input class="checkbox" type="checkbox" checked disabled> ID</label><label class="label"><input class="checkbox" type="checkbox" checked disabled> Название</label>'+Object.entries(columns).map(([k,title])=>`<label class="label"><input class="checkbox" type="checkbox" value="${k}" ${settings.columns[k]?'checked':''}>${title}</label>`).join('');
    byId('lastUpdateInfo').textContent=`${items.length} вещей · ${servers.length} приваток · ${items.filter(item=>item.HasPreview).length} превью`;
    byId('settingsModal').showModal();
}
function saveSettings() {
    try {localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings));} catch (_) {}
    applyTheme();render();
}
function applyColumnSettings() {
    settings.itemsPerPage=Number(byId('itemsPerPageSelect').value);settings.theme=byId('themeSelect').value;
    const checked=checkboxes('columnSettings');Object.keys(columns).forEach(k=>settings.columns[k]=checked.includes(k));
    saveSettings();byId('settingsModal').close();
}
function resetSettings() {byId('resetConfirmModal').showModal();}
function confirmResetSettings() {settings=defaults();saveSettings();byId('resetConfirmModal').close();byId('settingsModal').close();}
function fillFilters(p) {
    byId('exactServerMatch').checked=p.get('serverMatch')==='all';
    byId('advancedSearchQuery').value=p.get('q')||'';byId('exactMatchSearch').checked=p.get('exact')==='1';byId('previewFilter').value=p.get('preview')||'';
    for(const [holder,key] of [['serverFilters','servers'],['layerFilters','layers']]) for(const input of byId(holder).querySelectorAll('input')) input.checked=(p.get(key)||'').split(',').includes(input.value);
}
function openAdvancedSearchModal() {fillFilters(params());byId('advancedSearchModal').showModal();}
function clearAdvancedSearch() {fillFilters(new URLSearchParams());}
function performAdvancedSearch() {
    const p=new URLSearchParams(),q=byId('advancedSearchQuery').value.trim();if(q)p.set('q',q);
    if(byId('exactMatchSearch').checked)p.set('exact','1');
    if(byId('exactServerMatch').checked)p.set('serverMatch','all');
    for(const [holder,key] of [['serverFilters','servers'],['layerFilters','layers']]) {const values=checkboxes(holder);if(values.length)p.set(key,values.join(','));}
    if(byId('previewFilter').value)p.set('preview',byId('previewFilter').value);
    byId('advancedSearchModal').close();navigate(p);
}
byId('serverFilters').innerHTML=servers.map((_,id)=>`<label class="label"><input class="checkbox" type="checkbox" value="${id}">${escapeHtml(serverLabel(id))}</label>`).join('');
byId('layerFilters').innerHTML=[...new Set(items.flatMap(layers))].sort((a,b)=>a-b).map(id=>`<label class="label"><input class="checkbox" type="checkbox" value="${id}">${escapeHtml(typeLabel(id))}</label>`).join('');
document.querySelectorAll('[data-close-dialog]').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
byId('instantlist_search').addEventListener('keydown',event=>{if(event.key==='Enter'){const p=params();p.delete('page');p.delete('exact');const q=event.target.value.trim();if(q)p.set('q',q);else p.delete('q');navigate(p);}});
byId('instantlist_search').addEventListener('search',event=>{if(!event.target.value){const p=params();p.delete('q');p.delete('page');p.delete('exact');navigate(p);}});
window.addEventListener('hashchange',()=>{render();window.scrollTo({top:0});});
render();
