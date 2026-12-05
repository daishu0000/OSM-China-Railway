const search = document.querySelector('#search');
const status = document.querySelector('#status');
const rows = document.querySelector('#rows');
const pagination = document.querySelector('#pagination');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const pageLabel = document.querySelector('#page');
const tagFilter = document.querySelector('#tag-filter');
const tagCount = document.querySelector('#tag-count');
const tagOptions = document.querySelector('#tag-options');
const hideMultilingual = document.querySelector('#hide-multilingual');
const showAllTags = document.querySelector('#show-all-tags');
const hiddenTags = new Set();
const tagCheckboxes = new Map();
const pageSize = 40;
let relations = [];
let matches = [];
let page = 0;
let multilingualNameKeys = [];

function isMultilingualName(key) {
  if (key === 'int_name') return true;
  const match = /^(?:name|alt_name|official_name|old_name|loc_name|short_name):([a-z]{2,3}(?:-[a-z0-9]+)*)$/i.exec(key);
  return Boolean(match && !/^zh(?:-Han[st])?(?:-[A-Z]{2})?$/i.test(match[1]));
}

function updateTagFilter() {
  tagCount.textContent = `（隐藏 ${hiddenTags.size} 项）`;
  hideMultilingual.disabled = !multilingualNameKeys.some(key => !hiddenTags.has(key));
  showAllTags.disabled = hiddenTags.size === 0;
  render();
}

function setupTagFilter() {
  const keys = [...new Set(relations.flatMap(({ tags }) => Object.keys(tags)))].sort();
  multilingualNameKeys = keys.filter(isMultilingualName);
  for (const key of keys) {
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = true;
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) hiddenTags.delete(key);
      else hiddenTags.add(key);
      updateTagFilter();
    });
    tagCheckboxes.set(key, checkbox);
    label.append(checkbox, key);
    tagOptions.append(label);
  }
  tagFilter.hidden = keys.length === 0;
  updateTagFilter();
}

hideMultilingual.addEventListener('click', () => {
  for (const key of multilingualNameKeys) {
    hiddenTags.add(key);
    tagCheckboxes.get(key).checked = false;
  }
  updateTagFilter();
});

showAllTags.addEventListener('click', () => {
  hiddenTags.clear();
  for (const checkbox of tagCheckboxes.values()) checkbox.checked = true;
  updateTagFilter();
});

function makeRow({ id, tags }) {
  const row = document.createElement('tr');
  const osmLink = document.createElement('a');
  osmLink.href = `https://www.openstreetmap.org/relation/${id}`;
  osmLink.textContent = id;
  row.insertCell().append(osmLink);

  const nameCell = row.insertCell();
  const name = document.createElement('strong');
  const visibleName = ['name', 'name:zh'].find(key => tags[key] && !hiddenTags.has(key));
  name.textContent = visibleName ? tags[visibleName] : tags.name || tags['name:zh'] ? '—' : '未命名';
  nameCell.append(name);
  if (tags.ref && !hiddenTags.has('ref')) {
    const ref = document.createElement('div');
    ref.className = 'ref';
    ref.textContent = tags.ref;
    nameCell.append(ref);
  }

  const list = document.createElement('dl');
  for (const [key, value] of Object.entries(tags).sort(([a], [b]) => a.localeCompare(b))) {
    if (hiddenTags.has(key)) continue;
    const tag = document.createElement('div');
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = key;
    description.textContent = value;
    tag.append(term, description);
    list.append(tag);
  }
  row.insertCell().append(list);
  return row;
}

function render() {
  const totalPages = Math.ceil(matches.length / pageSize);
  const start = page * pageSize;
  const end = Math.min(start + pageSize, matches.length);
  rows.replaceChildren(...matches.slice(start, end).map(makeRow));
  if (!matches.length) {
    const cell = rows.insertRow().insertCell();
    cell.colSpan = 3;
    cell.textContent = '没有匹配的关系。';
  }
  status.textContent = matches.length
    ? `匹配 ${matches.length} 条，共 ${relations.length} 条 · 显示 ${start + 1}–${end} 条`
    : `匹配 0 条，共 ${relations.length} 条`;
  pagination.hidden = totalPages <= 1;
  previous.disabled = page === 0;
  next.disabled = page + 1 >= totalPages;
  pageLabel.textContent = `第 ${page + 1} / ${totalPages} 页`;
}

search.addEventListener('input', () => {
  const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  matches = relations.filter(({ index }) => terms.every(term => index.includes(term)));
  page = 0;
  render();
});

previous.addEventListener('click', () => {
  page -= 1;
  render();
});
next.addEventListener('click', () => {
  page += 1;
  render();
});

async function loadSnapshot() {
  try {
    const response = await fetch('./relations.json');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (data.remark || !Array.isArray(data.elements)) throw new Error('无效的数据快照');
    relations = data.elements.sort((a, b) => a.id - b.id).map(relation => ({
      ...relation,
      index: [relation.id, ...Object.entries(relation.tags).flatMap(
        ([key, value]) => [key, value, `${key}=${value}`]
      )].join('\n').toLowerCase(),
    }));
    const timestamp = data.osm3s?.timestamp_osm_base;
    if (timestamp) {
      const date = new Intl.DateTimeFormat('zh-CN', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Shanghai',
      }).format(new Date(timestamp));
      document.querySelector('#snapshot').textContent = `OSM 数据截至 ${date}（北京时间）`;
    }
    matches = relations;
    search.disabled = false;
    setupTagFilter();
  } catch (error) {
    status.textContent = '无法读取数据快照。请通过静态服务器打开本页，并确认 relations.json 存在。';
    console.error(error);
  }
}

loadSnapshot();
