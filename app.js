'use strict';
const $ = query => document.querySelector(query);
const menu = $('.hamburger');
const nav = $('#nav');
function showMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => showMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => { if (!menu.contains(e.target)) showMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});
const links = [...nav.querySelectorAll('a')];
function indicateSection() {
  const end = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  const active = end ? links.at(-1) : links.filter(link => $(link.hash).getBoundingClientRect().top < 120).at(-1);
  for (const link of links) {
    link.classList.toggle('current', link === active);
    if (link === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
addEventListener('scroll', indicateSection, {passive:true});
addEventListener('resize', indicateSection);
indicateSection();

const copy = $('[data-copy]');
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(copy.dataset.copy);
    copy.firstChild.nodeValue = '已複製 /dsh ';
    setTimeout(() => { copy.firstChild.nodeValue = '複製 /dsh 指令 '; }, 1800);
  } catch { window.prompt('請複製這個指令', copy.dataset.copy); }
});

const owner = 'LeaverSandwich/DirtShopHelper-Releases';
const game = '1.21.11';
const list = $('#list');
const template = list.querySelector('.release');
$('#jar').href = $('#latest').href;
function parseRelease(entry) {
  const match = /^v(\d+\.\d+\.\d+)-mc(\d+\.\d+(?:\.\d+)?)$/.exec(entry.tag_name);
  if (entry.draft || !match || !entry.published_at) return null;
  const [,version,mc] = match;
  const name = 'DirtShopHelper-' + version + '+mc' + mc + '.jar';
  if (![name,name+'.sig'].every(n => entry.assets.some(a => a.name === n && a.state === 'uploaded'))) return null;
  const url = 'https://github.com/' + owner + '/releases/download/' + entry.tag_name + '/' + encodeURIComponent(name);
  const label = (entry.prerelease ? 'Beta v' : 'v') + version;
  const notes = (entry.body || '').split(/^###\s*本次更新\s*$/m).at(-1)
    .split(/^#{1,3}\s|^SHA-256/m)[0].trim().replace(/^[-*] /gm, '• ').replace(/[*\x60]/g,'');
  return { version, mc, url, label, notes, date:entry.published_at };
}
function compare(a,b) {
  return b.version.localeCompare(a.version, 'en', {numeric:true}) || b.date.localeCompare(a.date);
}
function displayReleases(data) {
  const releases = data.map(parseRelease).filter(Boolean).sort(compare);
  const newest = releases.find(r => r.mc === game);
  if (!newest || compare(newest, {version:'0.2.0',date:''}) > 0) throw Error('No compatible release');
  const items = releases.map(item => {
    const card = template.cloneNode(true);
    card.querySelector('h3').textContent = item.label;
    const sub = card.querySelector('span');
    sub.textContent = 'Minecraft ' + item.mc;
    const time = document.createElement('time');
    time.dateTime = item.date;
    time.textContent = new Date(item.date).toLocaleDateString('zh-TW',{timeZone:'Asia/Taipei'});
    sub.after(time);
    const download = card.querySelector('a');
    download.href = item.url;
    download.setAttribute('aria-label', '下載 ' + item.label + ' Minecraft ' + item.mc + ' JAR');
    card.querySelector('details').open = item === newest;
    card.querySelector('details p').textContent = item.notes || '這個版本沒有附上更新說明。';
    return card;
  });
  $('#version').textContent = newest.label;
  $('#latest').href = $('#jar').href = newest.url;
  list.replaceChildren(...items);
  indicateSection();
}
async function checkReleases() {
  try {
    const response = await fetch('https://api.github.com/repos/'+owner+'/releases?per_page=50',
      {credentials:'omit', signal:AbortSignal.timeout(8000)});
    if (!response.ok) throw Error('Unavailable');
    displayReleases(await response.json());
  } catch {
    $('#notice').textContent = '暫時無法取得最新紀錄，目前提供已驗證的 Beta v0.2.0 下載。';
  }
}
checkReleases();
