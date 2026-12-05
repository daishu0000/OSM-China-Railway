const snapshotUrl = document.querySelector('footer a[download]').getAttribute('href');
const search = document.querySelector('#search');
const compactSearchHint = search.placeholder;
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
const tableView = document.querySelector('#table-view');
const osmIssueFilter = document.querySelector('#osm-issues');
const issueSort = document.querySelector('#issue-sort');
const compactHeading = document.querySelector('#compact-heading');
const allTagsHeading = document.querySelector('#all-tags-heading');
const sortButtons = [...document.querySelectorAll('[data-sort-tag]')];
const columns = sortButtons.map(button => button.dataset.sortTag);
const tagCollator = new Intl.Collator('zh-CN', { numeric: true, sensitivity: 'base' });
const hiddenTags = new Set();
const tagCheckboxes = new Map();
const pageSize = 40;
let relations = [];
let matches = [];
let page = 0;
let multilingualNameKeys = [];
let sortTag = 'ref';
let sortAscending = true;
let compactView = tableView.value === 'compact';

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
  tagFilter.hidden = compactView || keys.length === 0;
  updateTagFilter();
}

hideMultilingual?.addEventListener('click', () => {
  for (const key of multilingualNameKeys) {
    hiddenTags.add(key);
    tagCheckboxes.get(key).checked = false;
  }
  updateTagFilter();
});

showAllTags?.addEventListener('click', () => {
  hiddenTags.clear();
  for (const checkbox of tagCheckboxes.values()) checkbox.checked = true;
  updateTagFilter();
});

function appendIssues(cell, issues) {
  if (!issues.length) return;
  const list = document.createElement('ul');
  list.className = 'osm-issues';
  for (const { text } of issues) {
    const item = document.createElement('li');
    item.textContent = text;
    list.append(item);
  }
  cell.append(list);
}

function makeRow({ id, tags, issues = [] }) {
  const row = document.createElement('tr');
  const osmLink = document.createElement('a');
  osmLink.href = `https://www.openstreetmap.org/relation/${id}`;
  if (compactView) {
    for (const key of columns) {
      const cell = row.insertCell();
      const value = tags[key] || '—';
      if (key === 'ref') {
        osmLink.textContent = value;
        osmLink.setAttribute('aria-label', `在 OpenStreetMap 查看关系 ${id}${tags.ref ? `（${tags.ref}）` : ''}`);
        cell.append(osmLink);
      } else {
        cell.textContent = value;
      }
      appendIssues(cell, issues.filter(issue => issue.key === key));
    }
    return row;
  }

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
  appendIssues(nameCell, issues);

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
    cell.colSpan = compactView ? columns.length : 3;
    cell.textContent = '没有匹配的关系。';
  }
  status.textContent = matches.length
    ? `匹配 ${matches.length} 条，共 ${relations.length} 条 · 显示 ${start + 1}–${end} 条`
    : `匹配 0 条，共 ${relations.length} 条`;
  if (osmIssueFilter) {
    status.textContent += ` · 含疑点 ${matches.filter(({ issues }) => issues.length).length} 条`;
  }
  pagination.hidden = totalPages <= 1;
  previous.disabled = page === 0;
  next.disabled = page + 1 >= totalPages;
  pageLabel.textContent = `第 ${page + 1} / ${totalPages} 页`;
}

function filterRelations() {
  const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const issueType = osmIssueFilter?.value;
  matches = relations.filter(({ index, compactIndex, issues }) => {
    const searchIndex = compactView ? compactIndex : index;
    return terms.every(term => searchIndex.includes(term))
      && (!issueType || issues.some(issue => issueType === 'any' || issue.type === issueType));
  });
  page = 0;
  render();
}

search.addEventListener('input', filterRelations);
osmIssueFilter?.addEventListener('change', filterRelations);
issueSort?.addEventListener('change', sortRelations);

tableView.addEventListener('change', () => {
  compactView = tableView.value === 'compact';
  compactHeading.hidden = !compactView;
  allTagsHeading.hidden = compactView;
  tagFilter.hidden = compactView || tagCheckboxes.size === 0;
  search.placeholder = compactView ? compactSearchHint : '名称、关系 ID 或任意标签';
  filterRelations();
});

function sortRelations() {
  relations.sort((a, b) => {
    if (issueSort?.checked && Boolean(a.issues.length) !== Boolean(b.issues.length)) {
      return a.issues.length ? -1 : 1;
    }
    const left = a.tags[sortTag] || '';
    const right = b.tags[sortTag] || '';
    if (!left || !right) return Number(!left) - Number(!right) || a.id - b.id;
    const order = tagCollator.compare(left, right);
    return (sortAscending ? order : -order) || a.id - b.id;
  });

  for (const button of sortButtons) {
    const heading = button.closest('th');
    if (button.dataset.sortTag === sortTag) {
      heading.setAttribute('aria-sort', sortAscending ? 'ascending' : 'descending');
    } else {
      heading.removeAttribute('aria-sort');
    }
  }
  filterRelations();
}

for (const button of sortButtons) {
  button.addEventListener('click', () => {
    sortAscending = button.dataset.sortTag !== sortTag || !sortAscending;
    sortTag = button.dataset.sortTag;
    sortRelations();
  });
}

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
    const response = await fetch(snapshotUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (data.remark || !Array.isArray(data.elements)) throw new Error('无效的数据快照');
    relations = data.elements.sort((a, b) => a.id - b.id).map(relation => ({
      ...relation,
      tags: relation.tags ?? {},
      index: [relation.id, ...Object.entries(relation.tags ?? {}).flatMap(
        ([key, value]) => [key, value, `${key}=${value}`]
      )].join('\n').toLowerCase(),
    }));
    if (osmIssueFilter) {
      relations = validateTrainRelations(relations);
      osmIssueFilter.disabled = false;
      issueSort.disabled = false;
    }
    for (const relation of relations) {
      relation.compactIndex = [
        ...columns.map(key => relation.tags[key] || '—'),
        ...(relation.issues ?? []).filter(issue => columns.includes(issue.key)).map(issue => issue.text),
      ].join('\n').toLowerCase();
    }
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
    if (sortButtons.length) {
      tableView.disabled = false;
      for (const button of sortButtons) button.disabled = false;
      sortRelations();
    }
  } catch (error) {
    status.textContent = `无法读取数据快照。请通过静态服务器打开本页，并确认 ${snapshotUrl} 存在。`;
    console.error(error);
  }
}

loadSnapshot();
