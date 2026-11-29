import { db } from '@config/firebase-config.js';
import { getFirSummaries, loadCaseRecords } from './fir-case-model.js';
import { parseCaseDate } from './shared-utils.js';
import { firStatusPresentation } from './fir-status-presentation.mjs';

const yearSelect = document.getElementById('firRegisterYear');
const yearButton = document.getElementById('firRegisterYearButton');
const yearPicker = document.getElementById('firRegisterYearPicker');
const searchInput = document.getElementById('firRegisterSearch');
const recordPage = document.getElementById('firRecordPage');
const positionLabel = document.getElementById('firPagePosition');
const previousButton = document.getElementById('previousFir');
const nextButton = document.getElementById('nextFir');
const indexLink = document.getElementById('openFirIndex');
const statusmapLink = document.getElementById('openFirStatusMap');

let records = [];
let firs = [];
let visibleFirs = [];
let activeIndex = 0;

const text = value => String(value ?? '').trim();
const firYearOf = fir => text(fir.firYear || fir.year || fir.firDate?.match(/(?:^|\D)(\d{4})(?:\D|$)/)?.[1]);
const firNumber = fir => text(fir.firNo || fir.fileNo || 'Unnumbered FIR');
const identityKey = record => {
    if (record.recordType === 'fir_master' || record._collectionName === 'firMasters') return `master:${record.id}`;
    const masterId = record.firMasterId || (record._collectionName === 'linkedCases' ? record.firId : '');
    if (masterId) return `master:${masterId}`;
    const firNo = text(record.firNo).toLocaleLowerCase();
    const year = text(record.firYear);
    const station = text(record.policeStation).toLocaleLowerCase();
    return firNo && year && station ? `legacy:${firNo}|${year}|${station}` : `record:${record._collectionName || 'cases'}:${record.id}`;
};
const displayFir = fir => `${firNumber(fir)}${firYearOf(fir) ? `/${firYearOf(fir)}` : ''}`;

function make(tag, className = '', value = '') {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined && value !== null) node.textContent = String(value);
    return node;
}

function fieldValue(sourceList, keys) {
    for (const source of sourceList) {
        for (const key of keys) {
            const value = source?.[key];
            if (value !== undefined && value !== null && String(value).trim() !== '') return value;
        }
    }
    return '';
}

function makeSection(code, title, count = '', editTarget = '', editCaseItem = null) {
    const section = make('section', 'fir-record-section');
    section.dataset.editTarget = editTarget;
    section._editCaseItem = editCaseItem;
    const heading = make('header', 'fir-record-section-title');
    heading.append(make('i', '', code), make('h3', '', title));
    if (count) heading.append(make('span', '', count));
    section.append(heading);
    return section;
}

function makeDetails(fields, emptyValues = false) {
    const grid = make('div', 'fir-detail-grid');
    fields.forEach(([label, value, wide = false]) => {
        if (!emptyValues && (value === undefined || value === null || String(value).trim() === '')) return;
        const detail = make('div', `fir-detail${wide ? ' wide' : ''}`);
        detail.append(make('label', '', label));
        const content = make('strong', '', value === '' || value == null ? 'Not recorded' : value);
        if (value === '' || value == null) content.classList.add('is-empty');
        detail.append(content);
        grid.append(detail);
    });
    return grid;
}

function createPersonCard(type, person, position) {
    const card = make('article', 'fir-person');
    card.append(make('span', 'fir-person-mark', String(position).padStart(2, '0')));
    const content = make('div', 'fir-person-content');
    content.append(make('strong', '', person.name || `${type} name not recorded`));
    const details = type === 'Accused'
        ? [
            person.fatherName && `Father: ${person.fatherName}`,
            person.mobile && `Mobile: ${person.mobile}`,
            person.arrested && `Arrested${person.arrestDate ? ` on ${person.arrestDate}` : ''}`,
            person.custodyStatus && `Custody: ${person.custodyStatus.replaceAll('_', ' ')}`,
            person.bailDate && `Bail date: ${person.bailDate}`,
            person.poStatus && `Proclaimed offender${person.poDate ? ` · ${person.poDate}` : ''}`,
            person.address && `Address: ${person.address}`
        ].filter(Boolean)
        : [person.status && `Status: ${person.status}`, person.examined && `Examined${person.examinedDate ? ` on ${person.examinedDate}` : ''}`].filter(Boolean);
    if (details.length) content.append(make('p', '', details.join(' · ')));
    card.append(content);
    return card;
}

function uniquePeople(proceedings, key) {
    const unique = new Map();
    proceedings.forEach(record => {
        (Array.isArray(record[key]) ? record[key] : []).forEach(person => {
            const hasDetails = Object.values(person || {}).some(value => value !== false && value != null && String(value).trim() !== '');
            if (!hasDetails) return;
            const signature = JSON.stringify(person);
            if (!unique.has(signature)) unique.set(signature, person);
        });
    });
    return [...unique.values()];
}

function displayAccusedDate(value) {
    const raw = text(value);
    if (!raw) return '—';
    const parsed = parseCaseDate(raw);
    return parsed && !Number.isNaN(parsed.getTime())
        ? parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
        : raw;
}

function accusedField(value) {
    return text(value) || '—';
}

function custodyLabel(value) {
    const labels = {
        bailed_police: 'Bailed by Police',
        bailed_court: 'Bailed by Court',
        jc: 'In Judicial Custody',
        pc: 'In Police Custody'
    };
    return labels[value] || (text(value) ? text(value).replaceAll('_', ' ') : '—');
}

function accusedStatus(value, { trueLabel, falseLabel, trueClass, falseClass }) {
    if (value !== true && value !== false) return '—';
    const arrested = value === true;
    const badge = make('span', `fir-accused-badge ${arrested ? trueClass : falseClass}`);
    badge.append(make('i', '', arrested ? '✓' : '◷'), make('span', '', arrested ? trueLabel : falseLabel));
    badge.firstChild.setAttribute('aria-hidden', 'true');
    return badge;
}

function makeAccusedTable(people) {
    const wrap = make('div', 'fir-accused-table-wrap');
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', 'Accused details table; scroll horizontally to view all columns');
    const table = document.createElement('table');
    table.className = 'fir-accused-table';
    const colgroup = document.createElement('colgroup');
    for (let i = 0; i < 11; i++) colgroup.append(document.createElement('col'));
    table.append(colgroup);
    const headings = ['S. No.', 'Name of Accused', "Father's Name", 'Mobile Number', 'Address', 'Arrest Status', 'Arrest Date', 'Custody Status', 'Bail Date', 'PO Status', 'PO Date (V.O.D)'];
    const thead = document.createElement('thead');
    const headingRow = document.createElement('tr');
    headings.forEach(label => {
        const cell = make('th', '', label);
        cell.scope = 'col';
        headingRow.append(cell);
    });
    thead.append(headingRow);
    const tbody = document.createElement('tbody');
    if (!people.length) {
        const row = document.createElement('tr');
        const empty = make('td', 'fir-accused-empty', 'No accused details available.');
        empty.colSpan = headings.length;
        row.append(empty);
        tbody.append(row);
    }
    people.forEach((person, index) => {
        const row = document.createElement('tr');
        row.append(make('td', 'fir-accused-number', String(index + 1)));
        row.append(make('td', 'fir-accused-name', accusedField(person.name)));
        row.append(make('td', '', accusedField(person.fatherName)));
        row.append(make('td', '', accusedField(person.mobile)));
        row.append(make('td', 'fir-accused-address', accusedField(person.address)));
        row.append(make('td', '', ''));
        const arrestStatusCell = row.lastElementChild;
        const arrestStatus = accusedStatus(person.arrested, {
            trueLabel: 'Arrested', falseLabel: 'Not Arrested', trueClass: 'is-positive', falseClass: 'is-negative'
        });
        if (typeof arrestStatus === 'string') arrestStatusCell.textContent = arrestStatus;
        else arrestStatusCell.append(arrestStatus);
        row.append(make('td', '', displayAccusedDate(person.arrestDate)));
        row.append(make('td', '', custodyLabel(person.custodyStatus)));
        row.append(make('td', '', displayAccusedDate(person.bailDate)));
        row.append(make('td', '', ''));
        const poStatusCell = row.lastElementChild;
        const poStatus = accusedStatus(person.poStatus, {
            trueLabel: 'Proclaimed Offender', falseLabel: 'Not Proclaimed Offender', trueClass: 'is-po', falseClass: 'is-neutral'
        });
        if (typeof poStatus === 'string') poStatusCell.textContent = poStatus;
        else poStatusCell.append(poStatus);
        row.append(make('td', '', displayAccusedDate(person.poDate)));
        tbody.append(row);
    });
    table.append(thead, tbody);
    const scrollHint = make('p', 'fir-accused-scroll-hint', 'Scroll horizontally to view all columns');
    scrollHint.setAttribute('aria-hidden', 'true');
    wrap.append(table, scrollHint);
    return wrap;
}

function makeProceedingsSection(proceedings, fir) {
    const defaultRecord = proceedings.find(record => record.recordType !== 'ucr' && !record.ucrNumber) || proceedings[0] || fir;
    const sectionTarget = defaultRecord?.recordType === 'ucr' || defaultRecord?.ucrNumber ? '#ucrRecordFields' : '#sectionCourtReg';
    const section = makeSection('03', 'Court & report records', `${proceedings.length} ${proceedings.length === 1 ? 'record' : 'records'}`, sectionTarget, defaultRecord);
    section.classList.add('fir-proceedings-section');
    if (!proceedings.length) {
        const empty = make('div', 'fir-index-empty', 'No court or report record is linked to this FIR yet.');
        section.append(empty);
        return section;
    }
    const list = make('div', 'fir-subrecord-list');
    proceedings.forEach((record, index) => {
        const recordType = text(record.recordType || (record.ucrNumber ? 'ucr' : 'court'));
        const type = ({ ucr: 'UCR report', lower: 'Lower court proceeding', session: 'Sessions court proceeding', jjb: 'JJB proceeding', chargesheet: 'Chargesheet' })[recordType]
            || recordType.replaceAll('_', ' ');
        const article = make('article', 'fir-subrecord');
        article._editCaseItem = record;
        article._editTarget = recordType === 'ucr' ? '#ucrRecordFields' : '#sectionCourtReg';
        const header = make('header', 'fir-subrecord-head');
        header.append(make('strong', '', `${type.toLocaleUpperCase()} · ${String(index + 1).padStart(2, '0')}`));
        header.append(make('span', '', record.status || record.report_type || 'Record'));
        article.append(header);
        article.append(makeDetails([
            ['Court type', record.courtType], ['Court number', record.courtNumber], ['Court name', record.courtName],
            ['Judge', record.judgeDisplayName || record.judgeName], ['Judicial designation', record.judgeCourtType],
            ['Registration number', [record.regPrefix, record.regNo, record.regYear].filter(Boolean).join('/')], ['Registration date', record.regDate],
            ['Date of challan', record.challanDate], ['Date of charge', record.chargeDate], ['Investigating officer', [record.ioRank, record.ioName].filter(Boolean).join(' ')],
            ['IO belt number', record.ioBeltno || record.beltNo], ['IO mobile', record.iomobileNo || record.mobileNo],
            ['Next hearing', record.nextDate], ['Trial stage', record.trialStage],
            ['UCR number', record.ucrNumber], ['Report type', record.report_type || record.ucrType], ['Date disposed', record.ucr_dod || record.ucrDisposedDate],
            ['Decision date', record.decisionDate], ['Disposal type', record.disposalType || record.judgement || record.judgment],
            ['Reason of acquittal', record.reasonOfAcquittal || record.reasonAcquittal, true]
        ]));
        list.append(article);
    });
    section.append(list);
    return section;
}

function makePeopleSection(type, people, code, proceedings, fir) {
    const isAccused = type === 'Accused';
    const title = isAccused ? 'Accused & Arrest Details' : 'Witness details';
    const key = type === 'Accused' ? 'accused' : 'witnesses';
    const editCaseItem = proceedings.find(record => record.recordType !== 'ucr' && Array.isArray(record[key]) && record[key].length)
        || proceedings.find(record => record.recordType !== 'ucr') || proceedings[0] || fir;
    const editTarget = type === 'Accused' ? '#sectionAccused' : '#sectionWitness';
    const section = makeSection(code, title, isAccused ? '' : `${people.length} ${people.length === 1 ? 'person' : 'people'}`, editTarget, editCaseItem);
    if (isAccused) {
        section.classList.add('fir-accused-section');
        section.append(makeAccusedTable(people));
        return section;
    }
    if (!people.length) {
        section.append(make('div', 'fir-index-empty', `No ${type.toLocaleLowerCase()} details recorded.`));
        return section;
    }
    if (type === 'Witness') {
        const examined = people.filter(person => person.examined).length;
        section.append(makeDetails([['Total witnesses', people.length], ['Examined', examined], ['Remaining', people.length - examined]]));
    }
    const list = make('div', 'fir-people-list');
    people.forEach((person, index) => list.append(createPersonCard(type, person, index + 1)));
    section.append(list);
    return section;
}

function makeTimeline(proceedings, fir) {
    const timelineRecord = proceedings.find(record => record.nextDate || record.challanDate || record.chargeDate || record.decisionDate || record.ucr_dod)
        || proceedings.find(record => record.recordType !== 'ucr') || proceedings[0] || fir;
    const timelineTarget = timelineRecord?.recordType === 'ucr' || timelineRecord?.ucrNumber ? '#ucrRecordFields' : '#sectionNextDate';
    const items = [];
    const add = (date, label) => {
        if (!text(date)) return;
        const value = text(date);
        const match = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
        const parsed = match
            ? new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]))
            : new Date(value);
        items.push({ date: value, label, time: Number.isNaN(parsed.getTime()) ? Number.MAX_SAFE_INTEGER : parsed.getTime() });
    };
    add(fir.incidentDate, 'Incident reported');
    add(fir.firDate, 'FIR registered');
    proceedings.forEach(record => {
        add(record.regDate, `Registered in ${record.courtType || 'court'}`);
        add(record.challanDate, 'Challan filed');
        add(record.chargeDate, 'Charge filed');
        (Array.isArray(record.hearingDateRecord) ? record.hearingDateRecord : []).forEach(hearing => {
            const kind = hearing.kind === 'previous' ? 'Previous court date' : 'Next court date';
            add(hearing.date, [kind, hearing.trialStage].filter(Boolean).join(' · '));
        });
        if (!record.hearingDateRecord?.length) {
            add(record.nextDate, `Next court date${record.trialStage ? ` · ${record.trialStage}` : ''}`);
        }
        add(record.ucr_dod, 'Report disposed');
        add(record.decisionDate, 'Decision delivered');
    });
    const unique = [...new Map(items.map(item => [`${item.date}|${item.label}`, item])).values()]
        .sort((left, right) => left.time - right.time);
    const section = makeSection('06', 'Case timeline', `${unique.length} ${unique.length === 1 ? 'event' : 'events'}`, timelineTarget, timelineRecord);
    if (!unique.length) {
        section.append(make('div', 'fir-index-empty', 'No dated events recorded yet.'));
        return section;
    }
    const timeline = make('div', 'fir-timeline');
    unique.forEach(item => {
        const row = make('div', 'fir-timeline-item');
        row.append(make('time', '', item.date), make('i'), make('span', '', item.label));
        timeline.append(row);
    });
    section.append(timeline);
    return section;
}

function renderRecord(fir) {
    if (!fir) {
        recordPage.replaceChildren(make('div', 'fir-record-empty', 'No FIRs found for this year or search.'));
        return;
    }
    const proceedings = records.filter(record => identityKey(record) === fir._registerKey
        && record._collectionName !== 'firMasters' && record.recordType !== 'fir_master');
    const sources = [fir, ...proceedings];
    const status = firStatusPresentation(fir.firStatus || fir.fir_Status || fir.status);
    const cover = make('header', 'fir-record-cover');
    const heading = make('div', 'fir-record-cover-heading');
    heading.append(make('span', 'fir-record-overline', `FIR REGISTER · ${firYearOf(fir) || 'YEAR NOT RECORDED'}`));
    heading.append(make('h2', '', fieldValue(sources, ['fileNo']) || displayFir(fir)));
    heading.append(make('p', '', `U/S ${fieldValue(sources, ['underSection']) || 'Not recorded'} · P.S - ${fieldValue(sources, ['policeStation']) || 'Not recorded'}`));
    const statusBadge = make('span', `fir-record-status status-${status.category}`, status.label);
    const pageNumber = make('span', 'fir-record-page-number', `Page No: ${fieldValue(sources, ['pageNo']) || '—'}`);
    cover.append(heading, statusBadge, pageNumber);

    const body = make('div', 'fir-record-body');
    const identity = makeSection('01', 'First Information Report', '', '.case-section-fir', fir);
    identity.append(makeDetails([
        ['File number', fieldValue(sources, ['fileNo'])], ['FIR number', firNumber(fir)], ['FIR year', firYearOf(fir)],
        ['Page No', fieldValue(sources, ['pageNo'])],
        ['Date of FIR', fieldValue(sources, ['firDate'])], ['Police station', fieldValue(sources, ['policeStation'])],
        ['Under section', fieldValue(sources, ['underSection'])], ['Crime head', fieldValue(sources, ['crimeHead'])],
        ['FIR status', status.label], ['Highlighted case', fieldValue(sources, ['highlighted']) === true ? 'Yes' : (fieldValue(sources, ['highlighted']) === false ? 'No' : '')]
    ], true));
    body.append(identity);

    const incident = makeSection('02', 'Incident & complainant', '', '.case-section-complainant', fir);
    incident.append(makeDetails([
        ['Incident date', fieldValue(sources, ['incidentDate'])], ['Incident place', fieldValue(sources, ['incidentPlace'])],
        ['Beat details', fieldValue(sources, ['beatDetails'])], ['Complainant name', fieldValue(sources, ['complainantName'])],
        ['Father’s name', fieldValue(sources, ['complainantFatherName'])], ['Mobile number', fieldValue(sources, ['complainantMobile'])],
        ['Address', fieldValue(sources, ['complainantAddress']), true]
    ], true));
    body.append(incident);
    body.append(makePeopleSection('Accused', uniquePeople(proceedings, 'accused'), '04', proceedings, fir));
    body.append(makeProceedingsSection(proceedings, fir));
    body.append(makePeopleSection('Witness', uniquePeople(proceedings, 'witnesses'), '05', proceedings, fir));
    body.append(makeTimeline(proceedings, fir));

    recordPage.replaceChildren(cover, body);
}

recordPage.addEventListener('dblclick', event => {
    const section = event.target.closest('.fir-record-section[data-edit-target]');
    if (!section) return;
    const subrecord = event.target.closest('.fir-subrecord');
    const caseItem = subrecord?._editCaseItem || section._editCaseItem || visibleFirs[activeIndex];
    const focusSelector = subrecord?._editTarget || section.dataset.editTarget;
    if (caseItem) window.openAddCaseModal?.(caseItem, { focusSelector });
});

function updateNavigation() {
    const fir = visibleFirs[activeIndex];
    positionLabel.textContent = visibleFirs.length ? `${activeIndex + 1} of ${visibleFirs.length}` : '0 of 0';
    previousButton.disabled = activeIndex <= 0;
    nextButton.disabled = activeIndex >= visibleFirs.length - 1;
    renderRecord(fir);
}

function refreshVisibleFirs() {
    const year = text(yearSelect.value);
    const query = text(searchInput.value).toLocaleLowerCase();
    if (indexLink) {
        const indexUrl = new URL('fir-index.html', window.location.href);
        if (year) indexUrl.searchParams.set('year', year);
        if (query) indexUrl.searchParams.set('q', query);
        indexLink.href = `${indexUrl.pathname}${indexUrl.search}`;
    }
    if (statusmapLink) {
        const statusmapUrl = new URL('fir-statusmap.html', window.location.href);
        if (year) statusmapUrl.searchParams.set('year', year);
        const stationId = new URLSearchParams(window.location.search).get('station');
        if (stationId) statusmapUrl.searchParams.set('station', stationId);
        statusmapLink.href = `${statusmapUrl.pathname}${statusmapUrl.search}`;
    }
    const yearFirs = firs.filter(fir => firYearOf(fir) === year);
    visibleFirs = yearFirs.filter(fir => {
        if (!query) return true;
        const sources = records.filter(record => identityKey(record) === fir._registerKey);
        const haystack = [
            firNumber(fir), firYearOf(fir), fir.fileNo, fir.policeStation, fir.complainantName,
            fir.complainantFatherName, fir.underSection,
            ...sources.flatMap(record => [record.courtName, record.regNo, record.judgeName, ...(record.accused || []).map(person => person?.name)])
        ].join(' ').toLocaleLowerCase();
        return haystack.includes(query);
    });
    activeIndex = Math.min(activeIndex, Math.max(visibleFirs.length - 1, 0));
    updateNavigation();
}

function syncYearPicker(years = []) {
    yearPicker.replaceChildren();
    years.forEach(year => {
        const option = make('button', '', year);
        option.type = 'button';
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', String(year === yearSelect.value));
        option.addEventListener('click', () => {
            yearSelect.value = year;
            yearSelect.dispatchEvent(new Event('change', { bubbles: true }));
            yearPicker.classList.remove('is-open');
            yearPicker.setAttribute('aria-hidden', 'true');
            yearButton.setAttribute('aria-expanded', 'false');
        });
        yearPicker.append(option);
    });
    yearButton.textContent = yearSelect.value || (years.length ? 'Select year' : 'No years');
    yearButton.setAttribute('aria-label', `Select FIR register year, currently ${yearButton.textContent}`);
    yearButton.disabled = !years.length;
}

function populateYears() {
    const currentYear = new Date().getFullYear();
    const requestedYear = new URLSearchParams(window.location.search).get('year');
    const years = Array.from({ length: 11 }, (_, index) => String(currentYear - 5 + index));
    if (/^\d{4}$/.test(requestedYear || '') && !years.includes(requestedYear)) {
        years.push(requestedYear);
        years.sort((a, b) => Number(a) - Number(b));
    }
    yearSelect.replaceChildren();
    years.forEach(year => yearSelect.add(new Option(year, year)));
    yearSelect.value = years.includes(requestedYear) ? requestedYear : String(currentYear);
    yearSelect.disabled = false;
    syncYearPicker(years);
    refreshVisibleFirs();
    const requestedFir = new URLSearchParams(window.location.search).get('fir');
    if (requestedFir) {
        const targetIndex = visibleFirs.findIndex(fir => fir._registerKey === requestedFir);
        if (targetIndex >= 0) {
            activeIndex = targetIndex;
            updateNavigation();
        }
    }
}

yearSelect.addEventListener('change', () => { activeIndex = 0; syncYearPicker([...yearSelect.options].map(option => option.value).filter(Boolean)); refreshVisibleFirs(); });
yearButton.addEventListener('click', () => {
    const open = !yearPicker.classList.contains('is-open');
    yearPicker.classList.toggle('is-open', open);
    yearPicker.setAttribute('aria-hidden', String(!open));
    yearButton.setAttribute('aria-expanded', String(open));
});
document.querySelector('.fir-register-hero')?.addEventListener('dblclick', () => {
    const currentYear = String(new Date().getFullYear());
    if (![...yearSelect.options].some(option => option.value === currentYear)) {
        yearSelect.add(new Option(currentYear, currentYear));
    }
    yearSelect.value = currentYear;
    yearSelect.dispatchEvent(new Event('change', { bubbles: true }));
    yearPicker.classList.remove('is-open');
    yearPicker.setAttribute('aria-hidden', 'true');
    yearButton.setAttribute('aria-expanded', 'false');
});
document.addEventListener('click', event => {
    if (event.target.closest('.fir-register-hero-year-control')) return;
    yearPicker.classList.remove('is-open');
    yearPicker.setAttribute('aria-hidden', 'true');
    yearButton.setAttribute('aria-expanded', 'false');
});
document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !yearPicker.classList.contains('is-open')) return;
    yearPicker.classList.remove('is-open');
    yearPicker.setAttribute('aria-hidden', 'true');
    yearButton.setAttribute('aria-expanded', 'false');
    yearButton.focus();
});
searchInput.addEventListener('input', () => { activeIndex = 0; refreshVisibleFirs(); });
previousButton.addEventListener('click', () => { if (activeIndex > 0) { activeIndex--; updateNavigation(); } });
nextButton.addEventListener('click', () => { if (activeIndex < visibleFirs.length - 1) { activeIndex++; updateNavigation(); } });
document.getElementById('printFirPage').addEventListener('click', () => window.print());
document.addEventListener('keydown', event => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
    if (event.key === 'ArrowLeft' && activeIndex > 0) { activeIndex--; updateNavigation(); }
    if (event.key === 'ArrowRight' && activeIndex < visibleFirs.length - 1) { activeIndex++; updateNavigation(); }
});

async function init() {
    try {
        records = await loadCaseRecords(db);
        firs = getFirSummaries(records).map(fir => ({ ...fir, _registerKey: identityKey(fir) }))
            .sort((left, right) => {
                const numberOrder = Number(firNumber(left)) - Number(firNumber(right));
                return Number.isNaN(numberOrder) || numberOrder === 0
                    ? displayFir(left).localeCompare(displayFir(right), undefined, { numeric: true })
                    : numberOrder;
            });
        populateYears();
    } catch (error) {
        console.error('Unable to load the FIR register.', error);
        yearSelect.replaceChildren(new Option('Unavailable', ''));
        yearSelect.disabled = true;
        syncYearPicker();
        yearButton.textContent = 'Unavailable';
        recordPage.replaceChildren(make('div', 'fir-record-empty', 'FIR records are unavailable. Please check your access and try again.'));
        breadcrumb.textContent = '—';
        positionLabel.textContent = '—';
    }
}

init();
