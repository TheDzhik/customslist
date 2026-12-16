// CustomsList UI, based on InstantList by Jjck.
const SETTINGS_KEY = 'customslist.settings.v1';
const layerNames = {36:'Одежда',45:'Шапки/Причёски',31:'Очки',11:'Обувь',56:'Аксессуары',27:'Костюмы',57:'Спутники',85:'Фоны',24:'Крылья (xLand)',68:'Спутники (xLand)'};
const serverNames = {anonx:'AnonX',blackworld:'BlackWorld',smeshroom:'SmeshRoom',sofa:'SOFA',xarium:'Xarium',xland:'xLand'};
const columns = {preview:'Превью',type:'Тип',servers:'Приватки',names:'Названия в приватках',layer:'LayerId'};
const defaults = () => ({theme:'system',itemsPerPage:25,columns:Object.fromEntries(Object.keys(columns).map(k=>[k,k!=='layer']))});
function loadSettings() {
    const result = defaults();
    try {
        const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
        if (saved && ['system','light','dark'].includes(saved.theme)) result.theme = saved.theme;
        if (saved && [10,25,50,100].includes(saved.itemsPerPage)) result.itemsPerPage = saved.itemsPerPage;
        for (const key of Object.keys(columns)) if (typeof saved?.columns?.[key] === 'boolean') result.columns[key] = saved.columns[key];
    } catch (_) {}
    return result;
}
function applyTheme() {
    const theme = loadSettings().theme;
    document.documentElement.dataset.theme = theme === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : theme;
}
applyTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function serverLabel(id) { return serverNames[servers[id]] || servers[id]; }
function layers(item) { return [...new Set([item.LayerId,...(item.LayerIds || [])])].filter(id=>Number(id)!==0); }
function typeLabel(id) { return layerNames[id] || `Слой ${id}`; }
function primaryName(item) {
    return [item.Name, ...item.Servers.map(id => item.Names?.[id])]
        .find(name => /[а-яё]/i.test(name || '')) || item.Name;
}
function namesHtml(item) {
    return item.Servers.map(id=>`<div class="server-name"><span class="muted">${escapeHtml(serverLabel(id))}</span><br>${escapeHtml(item.Names?.[id] ?? item.Name)}</div>`).join('');
}
function previewHtml(id, name) {
    return g[id]?.HasPreview === true ? `<img src="./png/${Number(id)}.png" alt="${escapeHtml(name)}" loading="lazy">` : '<span class="muted no-preview">Нет превью</span>';
}
document.addEventListener('error',event=>{
    if (event.target.tagName === 'IMG') {
        const fallback = document.createElement('span');
        fallback.className = 'muted no-preview'; fallback.textContent = 'Нет превью';
        event.target.replaceWith(fallback);
    }
},true);

function serverMatchLabel(item, server) {
    const label = escapeHtml(serverLabel(server));
    return item.PreviewServers?.includes(server) ? `${label} · по превью` : label;
}
function displayDate(iso) { return iso.split('-').reverse().join('.'); }
