// ============================================================
// 慶豐蘭園 · 2026 當選人名單
// 預設顯示當選人；其他參選人仍保留，可用姓名或「全部參選人」查到。
// 資料：中選會 115/12/4 當選公告、鄉鎮市長開票結果。
// ============================================================

const CONFIG = {
  LINE_OA_URL: 'https://line.me/R/oaMessage/%40775yvfxq/?',
};

let allPeople = [];
let filteredPeople = [];
let visiblePeopleCount = 60;
const PEOPLE_PAGE_SIZE = 60;

function trackElectionEvent(eventName, parameters = {}) {
  if (typeof window.gtag !== 'function') return;
  window.gtag('event', eventName, parameters);
}

function normalizePerson(person) {
  return {
    ...person,
    Person_ID: person.ID,
    DataType: person.Elected ? 'elected' : 'runner',
    Level: person.Level || '',
    DisplayLevel: displayLevel(person),
  };
}

function displayLevel(person) {
  if (person.Level === '縣長') return person.City?.endsWith('市') ? '市長' : '縣長';
  if (person.Level === '議員') return `${person.City || ''}議員`;
  const unit = String(person.District || '').slice(-1);
  return /[鄉鎮市區]/.test(unit) ? `${unit}長` : person.Level;
}

function personCoverageAreas(person) {
  const district = String(person.District || '').trim();
  const village = String(person.Village || '').trim();
  const areas = [];

  if (/[^全][市區鎮鄉]$/.test(district) && !/^第.+選區$/.test(district)) {
    areas.push(district);
  }

  village
    .split(/[、,，/／]/)
    .map(area => area.trim())
    .filter(area => /[市區鎮鄉]$/.test(area))
    .forEach(area => areas.push(area));

  return [...new Set(areas)];
}

function personMatchesDistrict(person, district) {
  if (!district) return true;
  if (
    ['全縣', '全市', '平地原住民', '山地原住民'].includes(person.District)
  ) return true;
  return personCoverageAreas(person).includes(district);
}

function isPublicVillageValue(person) {
  const village = String(person.Village || '').trim();
  if (!village || /^C\d+$/i.test(village) || /[、,，/／]/.test(village)) return false;
  return person.Level === '里長';
}

// 雲林、嘉義免運，排在最前面，其次是台北到高雄可送的縣市；同縣市依縣市長、鄉鎮市長、議員排列
const CITY_FIRST = ['雲林縣', '嘉義縣', '嘉義市'];
const CITY_WEST = ['臺北市', '新北市', '桃園市', '新竹縣', '新竹市', '苗栗縣', '臺中市', '彰化縣', '臺南市', '高雄市'];
const CITY_ORDER = [...CITY_FIRST, ...CITY_WEST];
const LEVEL_ORDER = ['縣長', '鄉鎮市長', '議員'];

function cityRank(city) {
  const index = CITY_ORDER.indexOf(city);
  return index === -1 ? CITY_ORDER.length : index;
}

function compareCity(a, b) {
  return cityRank(a) - cityRank(b) || String(a).localeCompare(String(b), 'zh-TW');
}

function sortPeople(people) {
  return [...people].sort((a, b) => {
    if (a.DataType !== b.DataType) return a.DataType === 'elected' ? -1 : 1;
    const city = compareCity(a.City || '', b.City || '');
    if (city !== 0) return city;
    const level = LEVEL_ORDER.indexOf(a.Level) - LEVEL_ORDER.indexOf(b.Level);
    if (level !== 0) return level;
    const district = (a.District || '').localeCompare(b.District || '', 'zh-TW', { numeric: true });
    if (district !== 0) return district;
    const village = (a.Village || '').localeCompare(b.Village || '', 'zh-TW');
    if (village !== 0) return village;
    return (a.Name || '').localeCompare(b.Name || '', 'zh-TW');
  });
}

async function fetchPeople(force = false) {
  const grid = document.getElementById('candidateGrid');
  if (force && grid) grid.innerHTML = '<div class="loading-state">人物資料重新載入中…</div>';

  let data;
  try {
    data = await window.SITE_DATA.fetchJson('assets/people-2026.json', {
      cacheKey: 'people-2026-1204',
      force,
      timeoutMs: 8000,
    });
  } catch (error) {
    console.error('網站名單載入失敗:', error);
    showLoadError();
    return;
  }

  const people = Array.isArray(data)
    ? data.filter(item => item && item.ID && item.Name).map(normalizePerson)
    : [];
  if (!people.length) {
    showLoadError();
    return;
  }

  allPeople = sortPeople(people);
  updateHeroStats(people);
  rebuildAllDropdowns();
  applyFilters();
}

function showLoadError() {
  const grid = document.getElementById('candidateGrid');
  if (!grid) return;
  grid.innerHTML = `
    <div class="error-state">
      <p>⚠️ 人物資料載入失敗</p>
      <p class="error-sub">資料暫時沒有回應，可以重新載入或透過 LINE 聯繫。</p>
      <button type="button" class="btn-retry" id="retryPeople">重新載入</button>
      <a href="https://line.me/R/ti/p/%40775yvfxq" class="btn-line-solid" target="_blank" rel="noopener">LINE 聯繫</a>
    </div>`;
  document.getElementById('retryPeople')?.addEventListener('click', () => fetchPeople(true));
}

function updateHeroStats(people) {
  const elected = people.filter(person => person.DataType === 'elected');
  const local = elected.filter(person => CITY_FIRST.includes(person.City));
  const set = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value.toLocaleString('zh-TW');
  };
  set('electedCount', elected.length);
  set('localCount', local.length);
}

function getTypeScopedPeople() {
  const type = document.getElementById('typeFilter')?.value || '';
  return allPeople.filter(person => !type || person.DataType === type);
}

function setSelectOptions(select, placeholder, options, display = value => value) {
  if (!select) return;
  const previous = select.value;
  select.innerHTML = '';

  const first = document.createElement('option');
  first.value = '';
  first.textContent = placeholder;
  select.appendChild(first);

  options.forEach(value => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = display(value);
    select.appendChild(option);
  });

  select.value = options.includes(previous) ? previous : '';
}

function rebuildAllDropdowns() {
  updateCityDropdown();
  updateDistrictDropdown();
  updateVillageDropdown();
  updateLevelDropdown();
}

function updateCityDropdown() {
  const cities = [...new Set(getTypeScopedPeople().map(person => person.City).filter(Boolean))]
    .sort(compareCity);
  setSelectOptions(document.getElementById('cityFilter'), '全部縣市', cities);
}

function updateDistrictDropdown() {
  const city = document.getElementById('cityFilter')?.value || '';
  const districts = [...new Set(
    getTypeScopedPeople()
      .filter(person => !city || person.City === city)
      .flatMap(personCoverageAreas)
      .filter(Boolean)
  )].sort((a, b) => a.localeCompare(b, 'zh-TW'));
  setSelectOptions(document.getElementById('districtFilter'), '全部鄉鎮', districts);
}

function updateVillageDropdown() {
  const city = document.getElementById('cityFilter')?.value || '';
  const district = document.getElementById('districtFilter')?.value || '';
  const select = document.getElementById('villageFilter');
  const group = document.getElementById('villageFilterGroup');

  const villages = [...new Set(
    getTypeScopedPeople()
      .filter(person =>
        isPublicVillageValue(person) &&
        (!city || person.City === city) &&
        personMatchesDistrict(person, district)
      )
      .map(person => person.Village)
  )].sort((a, b) => a.localeCompare(b, 'zh-TW'));

  setSelectOptions(select, '全部村里', villages);
  if (group) group.hidden = villages.length === 0;
}

function updateLevelDropdown() {
  const city = document.getElementById('cityFilter')?.value || '';
  const levels = [...new Set(
    getTypeScopedPeople()
      .filter(person => !city || person.City === city)
      .map(person => person.Level)
      .filter(Boolean)
  )].sort((a, b) => a.localeCompare(b, 'zh-TW'));
  setSelectOptions(
    document.getElementById('levelFilter'),
    '全部層級',
    levels,
    value => ({ 縣長: '縣市長', 鄉鎮市長: '鄉鎮市區長' })[value] || value
  );
}

function applyFilters() {
  const type = document.getElementById('typeFilter')?.value || '';
  const city = document.getElementById('cityFilter')?.value || '';
  const district = document.getElementById('districtFilter')?.value || '';
  const village = document.getElementById('villageFilter')?.value || '';
  const level = document.getElementById('levelFilter')?.value || '';
  const name = document.getElementById('nameSearch')?.value.trim() || '';

  filteredPeople = allPeople.filter(person =>
    // 輸入姓名時一律全部查，沒當選的人也找得到
    (name || !type || person.DataType === type) &&
    (!city || person.City === city) &&
    personMatchesDistrict(person, district) &&
    (!village || person.Village === village) &&
    (!level || person.Level === level) &&
    (!name || (person.Name || '').includes(name))
  );

  const electedCount = filteredPeople.filter(person => person.DataType === 'elected').length;
  const runnerCount = filteredPeople.length - electedCount;
  const count = document.getElementById('resultCount');
  if (count) {
    count.textContent = runnerCount
      ? `共 ${filteredPeople.length} 位（當選人 ${electedCount}／其他參選人 ${runnerCount}）`
      : `當選人 ${electedCount} 位`;
  }

  visiblePeopleCount = PEOPLE_PAGE_SIZE;
  renderPeople();
}

function renderPeople() {
  const grid = document.getElementById('candidateGrid');
  const empty = document.getElementById('emptyState');
  const loadMore = document.getElementById('loadMorePeople');
  const visibleCount = document.getElementById('visibleCount');
  if (!grid) return;

  if (filteredPeople.length === 0) {
    grid.innerHTML = '';
    if (empty) empty.classList.remove('hidden');
    if (loadMore) loadMore.hidden = true;
    return;
  }
  if (empty) empty.classList.add('hidden');

  const visiblePeople = filteredPeople.slice(0, visiblePeopleCount);
  grid.innerHTML = visiblePeople.map(renderPersonCard).join('');

  if (visibleCount) visibleCount.textContent = `目前顯示 ${visiblePeople.length}／${filteredPeople.length} 位`;
  if (loadMore) loadMore.hidden = visiblePeople.length >= filteredPeople.length;
}

function showMorePeople() {
  visiblePeopleCount += PEOPLE_PAGE_SIZE;
  renderPeople();
}

function renderPersonCard(person) {
  const elected = person.DataType === 'elected';
  const areas = String(person.Village || '').trim();
  return `
    <article class="candidate-card person-card ${elected ? 'elected-person' : 'runner-person'}" data-id="${escapeAttribute(person.Person_ID)}">
      <div class="card-header">
        <div class="card-name-row">
          <h2 class="card-name">${escapeHtml(person.Name)}</h2>
          <span class="card-badge ${elected ? 'status-elected' : 'status-preparing'}">${elected ? '當選' : '2026 參選人'}</span>
        </div>
        <div class="card-meta-row">
          <span class="card-level">${escapeHtml(person.DisplayLevel)}</span>
          ${person.Note ? `<span class="card-number">${escapeHtml(person.Note)}</span>` : ''}
        </div>
      </div>
      <div class="card-body">
        <div class="card-info-row"><span class="info-label-sm">地區</span><span>${escapeHtml(formatLocation(person))}</span></div>
        ${areas ? `<div class="card-info-row"><span class="info-label-sm">涵蓋</span><span>${escapeHtml(areas)}</span></div>` : ''}
      </div>
      <div class="card-footer">
        ${elected
          ? `<a href="${escapeAttribute(buildOrderLink(person))}" target="_blank" rel="noopener" class="btn-line">LINE 訂祝賀蘭花</a>
             ${person.Level === '縣長' ? '' : `<button type="button" class="btn-secondary btn-person-card" data-person-card-id="${escapeAttribute(person.Person_ID)}">${person.Level === '議員' ? '同區當選人' : '同縣市當選人'}</button>`}`
          : `<a href="${escapeAttribute(buildOrderLink(person))}" target="_blank" rel="noopener" class="btn-secondary">LINE 詢問送花</a>`}
      </div>
    </article>`;
}

function renderPersonCardDetail(person) {
  const sameArea = allPeople
    .filter(other =>
      other.DataType === 'elected' &&
      other.Person_ID !== person.Person_ID &&
      other.City === person.City &&
      other.Level === person.Level &&
      (person.Level !== '議員' || other.District === person.District)
    )
    .slice(0, 20);

  return `
    <div class="person-detail-header">
      <span class="person-detail-region">${escapeHtml(formatLocation(person))}</span>
      <h2 id="personCardName">${escapeHtml(person.Name)}</h2>
      <p>${escapeHtml(person.DisplayLevel)}當選人</p>
    </div>
    <div class="person-detail-action">
      <a href="${escapeAttribute(buildOrderLink(person))}" target="_blank" rel="noopener" class="btn-line">用 LINE 訂祝賀蘭花</a>
      <small>點擊開啟官方 LINE，當選人資訊會自動帶入</small>
    </div>
    ${sameArea.length ? `
      <div class="person-detail-more">
        <span>${person.Level === '議員' ? '同選舉區當選人' : '同縣市當選人'}</span>
        <div>${sameArea.map(other => `
          <button type="button" data-person-card-id="${escapeAttribute(other.Person_ID)}">${escapeHtml(other.Name)}</button>
        `).join('')}</div>
      </div>` : ''}`;
}

function openPersonCard(personId) {
  const candidate = allPeople.find(person => person.Person_ID === personId && person.DataType === 'elected');
  const modal = document.getElementById('personCardModal');
  const content = document.getElementById('personCardContent');
  if (!candidate || !modal || !content) return;
  content.innerHTML = renderPersonCardDetail(candidate);
  modal.hidden = false;
  modal.dataset.personId = candidate.Person_ID;
  document.body.classList.add('person-card-open');
  trackElectionEvent('person_card_open', {
    person_id: candidate.Person_ID,
    person_level: candidate.DisplayLevel || candidate.Level || '',
    person_city: candidate.City || '',
    person_district: candidate.District || '',
    open_source: 'site',
  });
  modal.querySelector('.person-card-close')?.focus();
}

function closePersonCard() {
  const modal = document.getElementById('personCardModal');
  if (!modal) return;
  modal.hidden = true;
  delete modal.dataset.personId;
  document.body.classList.remove('person-card-open');
}

function formatLocation(person) {
  return [person.City, person.District, isPublicVillageValue(person) ? person.Village : '']
    .filter(Boolean)
    .join(' ');
}

function buildOrderLink(person) {
  const elected = person.DataType === 'elected';
  const message = [
    elected ? '您好，我想訂當選祝賀蘭花：' : '您好，我想詢問送花：',
    `對象：${person.Name}${elected ? `（${person.DisplayLevel}當選人）` : ''}`,
    `地區：${formatLocation(person)}`,
    '預算：',
    '送達日期與地點：',
  ].join('\n');
  return CONFIG.LINE_OA_URL + encodeURIComponent(message);
}

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = String(value ?? '');
  return div.innerHTML;
}

function escapeAttribute(value) {
  return escapeHtml(value).replaceAll('`', '&#96;');
}

function resetFilters() {
  const type = document.getElementById('typeFilter');
  if (type) type.value = 'elected';
  ['cityFilter', 'districtFilter', 'villageFilter', 'levelFilter']
    .forEach(id => {
      const element = document.getElementById(id);
      if (element) element.value = '';
    });
  const name = document.getElementById('nameSearch');
  if (name) name.value = '';
  rebuildAllDropdowns();
  applyFilters();
}

function initEventListeners() {
  const type = document.getElementById('typeFilter');
  const city = document.getElementById('cityFilter');
  const district = document.getElementById('districtFilter');
  const village = document.getElementById('villageFilter');
  const level = document.getElementById('levelFilter');
  const name = document.getElementById('nameSearch');
  const clear = document.getElementById('clearBtn');
  const loadMore = document.getElementById('loadMorePeople');
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');
  const candidateGrid = document.getElementById('candidateGrid');
  const personCardModal = document.getElementById('personCardModal');

  type?.addEventListener('change', () => {
    rebuildAllDropdowns();
    applyFilters();
  });
  city?.addEventListener('change', () => {
    updateDistrictDropdown();
    updateVillageDropdown();
    updateLevelDropdown();
    applyFilters();
  });
  district?.addEventListener('change', () => {
    updateVillageDropdown();
    applyFilters();
  });
  village?.addEventListener('change', applyFilters);
  level?.addEventListener('change', applyFilters);
  clear?.addEventListener('click', resetFilters);
  loadMore?.addEventListener('click', showMorePeople);
  candidateGrid?.addEventListener('click', event => {
    const trigger = event.target.closest('[data-person-card-id]');
    if (trigger) openPersonCard(trigger.dataset.personCardId);
  });
  personCardModal?.addEventListener('click', event => {
    const personTrigger = event.target.closest('[data-person-card-id]');
    if (personTrigger) {
      openPersonCard(personTrigger.dataset.personCardId);
      return;
    }
    if (event.target.closest('[data-close-person-card]')) closePersonCard();
  });
  document.addEventListener('click', event => {
    const lineLink = event.target.closest('a[href*="line.me"]');
    if (!lineLink) return;
    const card = lineLink.closest('.candidate-card');
    const modal = lineLink.closest('#personCardModal');
    const context = card
      ? 'person_list'
      : modal
        ? 'person_card'
        : lineLink.closest('footer')
          ? 'footer'
          : 'other';
    trackElectionEvent('election_line_click', {
      person_id: card?.dataset.id || modal?.dataset.personId || '',
      click_context: context,
    });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closePersonCard();
  });

  let searchTimer;
  name?.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(applyFilters, 250);
  });

  hamburger?.addEventListener('click', () => mobileMenu?.classList.toggle('open'));
}

document.addEventListener('DOMContentLoaded', () => {
  initEventListeners();
  if (document.getElementById('candidateGrid')) fetchPeople();
});
