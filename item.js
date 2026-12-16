const requestedId = new URLSearchParams(location.search).get('id');
const id = /^\d+$/.test(requestedId || '') ? Number(requestedId) : null;
const item = g[id];
if (!item) {
    document.getElementById('itemTitle').textContent='Вещь не найдена';
    document.getElementById('itemContent').innerHTML='<p>Такого ID нет в базе. <a class="link" href="./index.html">Вернуться к списку</a></p>';
} else {
    document.title=`${primaryName(item)} — CustomsList`;
    document.getElementById('itemTitle').textContent=primaryName(item);
    const facts=[['ID',escapeHtml(id)],['Тип',layers(item).map(typeLabel).map(escapeHtml).join(', ')],['LayerId',layers(item).join(', ')],['Приватки',item.Servers.map(server=>`<a class="tag" href="./index.html#?servers=${server}">${serverMatchLabel(item,server)}</a>`).join(' ')],['Названия в приватках',namesHtml(item)]];
    if (item.ShararamId) facts.push(['Шарарам', `<a class="link" href="https://instant.jjck.ru/item.html?id=${item.ShararamId}" target="_blank" rel="noopener">#${item.ShararamId}</a> · ${displayDate(item.ShararamDate)} · ${escapeHtml(item.ShararamMethod)}`]);
    document.getElementById('itemContent').innerHTML=`<div class="item-layout"><div class="item-figure">${previewHtml(id,primaryName(item))}</div><div class="item-facts"><table class="table table-kv"><tbody>${facts.map(([key,value])=>`<tr><th>${key}</th><td>${value}</td></tr>`).join('')}</tbody></table></div></div>`;
}
