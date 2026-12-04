const API_ORIGIN = 'https://eden-mcp-pcakncnkqa-uw.a.run.app';
const ORGANIZATION_KINDS = new Set(['committee', 'department', 'other']);

function requireValue(condition) {
  if (!condition) throw new Error('invalid_public_response');
}

function string(value) {
  requireValue(typeof value === 'string' && value.trim().length > 0);
}

function names(value) {
  requireValue(Array.isArray(value));
  value.forEach(string);
}

export function validateData(data, kind) {
  requireValue(data !== null && typeof data === 'object');
  requireValue(Number.isInteger(data.year) && data.year >= 1900 && data.year <= 2200);
  requireValue(typeof data.as_of === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.as_of));
  if (kind === 'organization') {
    requireValue(Array.isArray(data.units));
    const units = new Map();
    for (const unit of data.units) {
      string(unit.id);
      string(unit.name);
      requireValue(!units.has(unit.id) && ORGANIZATION_KINDS.has(unit.kind));
      requireValue(unit.parent_id === null || typeof unit.parent_id === 'string');
      requireValue(Number.isInteger(unit.display_order) && unit.display_order >= 0);
      requireValue(Array.isArray(unit.positions));
      for (const position of unit.positions) {
        string(position.title);
        names(position.names);
        requireValue(Number.isInteger(position.display_order) && position.display_order >= 0);
      }
      units.set(unit.id, unit);
    }
    for (const unit of data.units) {
      const seen = new Set([unit.id]);
      let parent = unit.parent_id;
      while (parent !== null) {
        requireValue(units.has(parent) && !seen.has(parent));
        seen.add(parent);
        parent = units.get(parent).parent_id;
      }
    }
  } else {
    requireValue(kind === 'cells' && Array.isArray(data.districts));
    const ids = new Set();
    for (const district of data.districts) {
      string(district.id);
      string(district.name);
      requireValue(!ids.has(district.id));
      ids.add(district.id);
      names(district.leaders);
      requireValue(Array.isArray(district.zones));
      for (const zone of district.zones) {
        string(zone.id);
        string(zone.name);
        requireValue(!ids.has(zone.id));
        ids.add(zone.id);
        names(zone.leaders);
        names(zone.instructors);
        requireValue(Array.isArray(zone.members));
        for (const household of zone.members) {
          names(household);
          requireValue(household.length > 0);
        }
      }
    }
  }
  return data;
}

export function ordered(items) {
  return [...items].sort((a, b) => a.display_order - b.display_order || a.id.localeCompare(b.id));
}

export function descendants(root, units) {
  return ordered(units.filter(unit => unit.parent_id === root.id))
    .flatMap(unit => [unit, ...descendants(unit, units)]);
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function displayNames(values) {
  if (values.length === 0) return element('span', '미정', 'vacant');
  const list = element('span', undefined, 'display-names');
  for (const value of values) list.append(element('span', value, 'display-name'));
  return list;
}

function organizationCard(root, units) {
  const card = element('article', undefined, 'org-card');
  const header = element('header', undefined, 'org-card-head');
  header.append(element('h3', root.name));
  const elder = root.positions.find(position => position.title === '담당장로');
  if (elder) {
    const role = element('div', undefined, 'org-elder');
    role.append(element('span', '담당 장로', 'org-elder-label'));
    const values = element('span', undefined, 'org-elder-names');
    values.append(displayNames(elder.names));
    role.append(values);
    header.append(role);
  }
  card.append(header);
  const table = element('table', undefined, 'org-table');
  table.setAttribute('aria-label', `${root.name} 담당자`);
  const columns = element('colgroup');
  for (const column of ['unit', 'role', 'names']) columns.append(element('col', undefined, `org-col-${column}`));
  const body = element('tbody');
  for (const unit of [root, ...descendants(root, units)]) {
    const positions = [...unit.positions]
      .sort((a, b) => a.display_order - b.display_order)
      .filter(position => position !== elder);
    if (positions.length === 0 && unit === root) continue;
    for (const [index, position] of (positions.length ? positions : [null]).entries()) {
      const row = element('tr');
      if (index === 0) {
        const label = element('th', unit.name, 'org-unit');
        label.scope = 'rowgroup';
        label.rowSpan = Math.max(positions.length, 1);
        row.append(label);
      }
      const role = element('th', position ? position.title : '담당', 'org-role');
      role.scope = 'row';
      const values = element('td', undefined, 'org-names');
      values.append(displayNames(position ? position.names : []));
      row.append(role, values);
      body.append(row);
    }
  }
  if (body.childElementCount > 0) {
    table.append(columns, body);
    card.append(table);
  }
  return card;
}

function renderOrganization(data, content) {
  const roots = ordered(data.units.filter(unit => unit.parent_id === null));
  for (const [kinds, title] of [
    [new Set(['committee', 'department']), '위원회·부서'],
    [new Set(['other']), '학교·기타'],
  ]) {
    const selected = roots.filter(unit => kinds.has(unit.kind));
    if (!selected.length) continue;
    const section = element('section', undefined, 'org-section');
    section.append(element('h2', title, 'org-section-title'));
    const grid = element('div', undefined, 'org-cards');
    for (const [index, root] of selected.entries()) {
      const card = organizationCard(root, data.units);
      card.dataset.order = index;
      grid.append(card);
    }
    section.append(grid);
    content.append(section);
  }
  return roots.length;
}

function renderCells(data, content) {
  const grid = element('div', undefined, 'district-grid');
  let count = 0;
  for (const district of data.districts) {
    const section = element('section', undefined, 'district');
    const header = element('header', undefined, 'district-head');
    header.append(element('h2', district.name));
    const leader = element('div', undefined, 'district-leaders');
    leader.append(element('span', '교구장', 'role-label'), displayNames(district.leaders));
    header.append(leader);
    section.append(header);
    const zones = element('div', undefined, 'zone-grid');
    for (const zone of district.zones) {
      count++;
      const card = element('article', undefined, 'zone-card');
      const head = element('header', undefined, 'zone-head');
      head.append(element('h3', zone.name));
      const roles = element('dl', undefined, 'zone-roles');
      for (const [title, values] of [['구역장', zone.leaders], ['인도자', zone.instructors]]) {
        const row = element('div', undefined, 'zone-role');
        const value = element('dd');
        value.append(displayNames(values));
        row.append(element('dt', title), value);
        roles.append(row);
      }
      head.append(roles);
      card.append(head);
      if (zone.members.length) {
        const households = element('ul', undefined, 'households');
        for (const members of zone.members) households.append(element('li', members.join(' · '), 'household'));
        card.append(households);
      } else {
        card.append(element('p', '배정된 성도가 없습니다.', 'zone-empty vacant'));
      }
      zones.append(card);
    }
    if (!district.zones.length) zones.append(element('p', '등록된 구역이 없습니다.', 'vacant'));
    section.append(zones);
    grid.append(section);
  }
  content.append(grid);
  return count;
}

function arrangeOrganization(content, columnCount) {
  for (const grid of content.querySelectorAll('.org-cards')) {
    const cards = [...grid.querySelectorAll('.org-card')]
      .sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order));
    grid.style.setProperty('--columns', columnCount);
    const columns = Array.from({ length: columnCount }, () => element('div', undefined, 'org-column'));
    grid.replaceChildren(...columns);
    for (const card of cards) {
      const shortest = columns.reduce((a, b) => a.offsetHeight <= b.offsetHeight ? a : b);
      shortest.append(card);
    }
  }
}

const TEXT_SCALES = [0.85, 1, 1.15, 1.3, 1.5, 1.75, 2];
const TEXT_SCALE_KEY = 'eden-display-text-scale';

function readTextScale() {
  try {
    const index = TEXT_SCALES.indexOf(Number(localStorage.getItem(TEXT_SCALE_KEY)));
    return index === -1 ? TEXT_SCALES.indexOf(1) : index;
  } catch {
    return TEXT_SCALES.indexOf(1);
  }
}

function setupTextSize(sheet, onChange) {
  const smaller = document.getElementById('text-smaller');
  const reset = document.getElementById('text-reset');
  const larger = document.getElementById('text-larger');
  if (!smaller || !reset || !larger) return;
  let index = readTextScale();
  function apply(next, save) {
    index = Math.max(0, Math.min(TEXT_SCALES.length - 1, next));
    const scale = TEXT_SCALES[index];
    const percent = `${Math.round(scale * 100)}%`;
    sheet.style.setProperty('--text-scale', scale);
    reset.textContent = percent;
    reset.setAttribute('aria-label', `글자 크기 기본으로 되돌리기 (현재 ${percent})`);
    smaller.disabled = index === 0;
    larger.disabled = index === TEXT_SCALES.length - 1;
    if (save) {
      try { localStorage.setItem(TEXT_SCALE_KEY, String(scale)); } catch { /* storage unavailable: keep for this visit */ }
      onChange();
    }
  }
  smaller.addEventListener('click', () => apply(index - 1, true));
  larger.addEventListener('click', () => apply(index + 1, true));
  reset.addEventListener('click', () => apply(TEXT_SCALES.indexOf(1), true));
  apply(index, false);
}

function initialize() {
  const kind = document.body.dataset.display;
  const tv = document.body.dataset.layout === 'tv';
  const sheet = document.getElementById('display-sheet');
  const viewport = document.getElementById('display-viewport');
  const content = document.getElementById('display-content');
  const status = document.getElementById('display-status');
  const refresh = document.getElementById('refresh');
  const footer = document.getElementById('display-footer');
  const title = kind === 'organization' ? '에덴교회 조직도' : '교구·구역표';
  let loaded = false;
  let resizeFrame;

  // TV text never breaks inside a word, so a layout fits only when no label overflows its cell.
  function fits() {
    if (footer.offsetTop + footer.offsetHeight > 3840 - 64 || sheet.scrollWidth > 2160) return false;
    for (const node of content.querySelectorAll('.org-card, .org-unit, .org-role, .org-names, .org-card-head, .zone-card, .household, .zone-head, .district-head')) {
      if (node.scrollWidth > node.clientWidth + 1) return false;
    }
    return true;
  }

  // Districts stack top to bottom; each district's zones run left to right, wrapping only past the cap.
  function arrangeZones(cap) {
    for (const grid of content.querySelectorAll('.zone-grid')) {
      const count = Math.max(1, Math.min(grid.querySelectorAll('.zone-card').length, cap));
      grid.style.gridTemplateColumns = `repeat(${count}, minmax(0, 1fr))`;
    }
  }

  function applyLayout(layout) {
    if (kind === 'organization') arrangeOrganization(content, layout);
    else arrangeZones(layout);
  }

  function fitTelevision() {
    const layouts = kind === 'organization' ? [2, 3, 4] : [6, 5, 4, 3];
    let best = null;
    for (const layout of layouts) {
      let low = 16, high = 64, winner = 0;
      while (low <= high) {
        const size = Math.floor((low + high) / 2);
        sheet.style.setProperty('--display-font', `${size}px`);
        applyLayout(layout);
        if (fits()) { winner = size; low = size + 1; }
        else high = size - 1;
      }
      if (winner && (!best || winner > best.size)) best = { layout, size: winner };
    }
    const choice = best || { layout: layouts[0], size: 16 };
    sheet.style.setProperty('--display-font', `${choice.size}px`);
    applyLayout(choice.layout);
    if (!best) {
      status.textContent = '자료가 많아 TV 한 화면에 담을 수 없습니다. 모바일용 페이지를 이용해 주세요.';
      status.classList.add('error');
      status.hidden = false;
    }
  }

  function resize() {
    if (!tv) {
      const columns = window.matchMedia('(max-width:650px)').matches ? 1
        : window.matchMedia('(max-width:1000px)').matches ? 2 : 3;
      if (kind === 'organization' && loaded) arrangeOrganization(content, columns);
      return;
    }
    if (loaded) fitTelevision();
    const scale = Math.min(window.innerWidth / 2160, window.innerHeight / 3840);
    sheet.style.transform = `scale(${scale})`;
    viewport.style.width = `${2160 * scale}px`;
    viewport.style.height = `${Math.max(3840, sheet.scrollHeight) * scale}px`;
  }

  async function load() {
    refresh.disabled = true;
    loaded = false;
    content.replaceChildren();
    content.setAttribute('aria-busy', 'true');
    footer.hidden = true;
    status.hidden = false;
    status.classList.remove('error');
    status.textContent = `${title}를 불러오고 있습니다.`;
    resize();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(`${API_ORIGIN}/public/${kind}`, {
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`public_api_http_${response.status}`);
      const data = validateData(await response.json(), kind);
      const count = kind === 'organization'
        ? renderOrganization(data, content) : renderCells(data, content);
      document.getElementById('display-title').textContent = `${data.year} ${title}`;
      document.title = `${data.year} ${title}${tv ? ' · 세로 TV' : ''} | 에덴 장로교회`;
      document.getElementById('display-meta').textContent = `DB 저장본 · ${data.as_of} 기준`;
      footer.textContent = `교적부 DB 최신 저장 자료 · ${new Date().toLocaleString('ko-KR', { timeZone: 'America/Los_Angeles' })} (오레곤) 조회`;
      footer.hidden = false;
      status.textContent = count ? '' : 'DB에 등록된 공개 표시 자료가 없습니다.';
      status.hidden = count > 0;
      loaded = true;
      resize();
      await document.fonts.ready;
      resize();
    } catch (error) {
      console.error('Public church display could not load:', error);
      content.replaceChildren();
      status.textContent = '최신 자료를 불러오지 못했습니다. 연결 상태와 공개 API 운영 여부를 확인한 후 새로고침해 주세요.';
      status.classList.add('error');
      status.hidden = false;
    } finally {
      clearTimeout(timeout);
      refresh.disabled = false;
      content.setAttribute('aria-busy', 'false');
      if (tv) resize();
    }
  }

  refresh.addEventListener('click', load);
  setupTextSize(sheet, resize);
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(resize);
  });
  window.addEventListener('pageshow', event => { if (event.persisted) load(); });
  load();
}

if (typeof document !== 'undefined') initialize();
