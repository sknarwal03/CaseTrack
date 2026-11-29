import { isCourtProceeding, normalizeFirStatus } from './fir-status.mjs';

const text = value => String(value ?? '').trim();
const firYearOf = record => {
    const storedYear = text(record?.firYear);
    return isValidYear(storedYear) ? storedYear : parseKpiDateYear(record?.firDate) || storedYear;
};
const isValidYear = value => /^\d{4}$/.test(text(value));
const isAll = value => !value || value === 'all';

export function indiaDateKey(value) {
    const raw = text(value);
    if (!raw) return '';
    let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw);
    if (match) {
        const [, year, month, day] = match;
        const parsed = new Date(Number(year), Number(month) - 1, Number(day));
        return parsed.getFullYear() === Number(year) && parsed.getMonth() === Number(month) - 1 && parsed.getDate() === Number(day)
            ? `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` : '';
    }
    match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw);
    if (match) {
        const [, day, month, year] = match;
        const parsed = new Date(Number(year), Number(month) - 1, Number(day));
        return parsed.getFullYear() === Number(year) && parsed.getMonth() === Number(month) - 1 && parsed.getDate() === Number(day)
            ? `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` : '';
    }
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return '';
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(parsed);
}

export function currentIndiaDateKey(now = new Date()) {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(now);
}

function isEligibleHearingCase(record) {
    if (!isCourtProceeding(record) || record.successorCaseId) return false;
    const status = text(record.status).toLocaleLowerCase();
    return !['committed', 'disposed', 'cancelled', 'canceled', 'cancellation'].includes(status);
}

function overdueHearingFor(record, todayKey) {
    const directDate = indiaDateKey(record.nextDate);
    if (directDate && directDate >= todayKey) return null;
    const history = ['hearingDateRecord', 'registerDiaryDaterecords', 'registerDiaryDateRecords']
        .flatMap(key => Array.isArray(record[key]) ? record[key] : []);
    const datedHistory = history.map(item => ({
        date: indiaDateKey(item?.date),
        trialStage: text(item?.trialStage)
    })).filter(item => item.date);
    if (datedHistory.some(item => item.date >= todayKey)) return null;
    const pastDates = [
        ...(directDate && directDate < todayKey ? [{ date: directDate, trialStage: text(record.trialStage) }] : []),
        ...datedHistory.filter(item => item.date < todayKey)
    ].sort((a, b) => b.date.localeCompare(a.date));
    return pastDates[0] || null;
}

export function dashboardFirKey(record = {}) {
    if (record.recordType === 'fir_master' || record._collectionName === 'firMasters') return `master:${record.id}`;
    const masterId = record.firMasterId || (record._collectionName === 'linkedCases' ? record.firId : '');
    if (masterId) return `master:${masterId}`;
    const firNo = text(record.firNo);
    const firYear = text(record.firYear);
    const station = text(record.policeStation).toLocaleLowerCase();
    return firNo && firYear && station
        ? `legacy:${firNo.toLocaleLowerCase()}|${firYear}|${station}`
        : `record:${record._collectionName || 'cases'}:${record.id || ''}`;
}

function recordKey(record = {}) {
    return `${record._collectionName || 'cases'}:${record.id || ''}`;
}

function normalizeName(value) {
    return text(value).normalize('NFKC').replace(/\s+/g, ' ').toLocaleLowerCase();
}

export function exactPoPersonKey(accused = {}) {
    const name = normalizeName(accused.name);
    const father = normalizeName(accused.fatherName);
    return name && father ? `${name}|${father}` : '';
}

export function parseKpiDateYear(value) {
    const raw = text(value);
    let year = '';
    let month = '';
    let day = '';
    let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw);
    if (match) [, year, month, day] = match;
    else {
        match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw);
        if (!match) return null;
        [, day, month, year] = match;
    }
    const y = Number(year), m = Number(month), d = Number(day);
    const parsed = new Date(y, m - 1, d);
    if (parsed.getFullYear() !== y || parsed.getMonth() !== m - 1 || parsed.getDate() !== d) return null;
    return String(y);
}

function issuesCollector() {
    const issues = new Map();
    const add = (type, record, detail = '') => {
        const key = `${type}:${recordKey(record)}:${detail}`;
        if (!issues.has(key)) issues.set(key, { key, type, record, detail });
    };
    return { add, values: () => [...issues.values()] };
}

function visibleByYear(value, selectedYear) {
    return isAll(selectedYear) || text(value) === selectedYear;
}

function stationScoped(records, stationId) {
    return !stationId ? records : records.filter(record => text(record.policeStationId) === stationId);
}

function finalDisposalDate(record) {
    const direct = [record.decisionDate, record.disposedDate, record.disposalDate]
        .map(indiaDateKey).filter(Boolean);
    const historical = (Array.isArray(record.hearingDateRecord) ? record.hearingDateRecord : [])
        .filter(item => normalizeFirStatus(item?.trialStage) === 'Disposed'
            || text(item?.trialStage).toLocaleLowerCase() === 'disposed')
        .map(item => indiaDateKey(item?.date)).filter(Boolean);
    const dates = [...direct, ...historical].sort();
    return dates[dates.length - 1] || '';
}

function finalDisposalYear(record) {
    return finalDisposalDate(record).slice(0, 4);
}

function isFinalDisposedProceeding(record) {
    if (!isCourtProceeding(record)) return false;
    const status = normalizeFirStatus(record.status);
    return status === 'Disposed' || text(record.status).toLocaleLowerCase() === 'disposed';
}

function statusOfFir(fir = {}) {
    return text(fir.firStatus || fir.caseStatus || fir.status) || 'Unresolved';
}

export function calculateDashboardKpis({
    records = [],
    firSummaries = [],
    stationId = '',
    totalYear = 'all',
    activeYear = 'all',
    disposedBasis = 'disposal',
    disposedYear = 'all',
    poYear = 'all'
} = {}) {
    const scoped = stationScoped(Array.isArray(records) ? records : [], stationId);
    const scopedFirSummaries = stationScoped(Array.isArray(firSummaries) ? firSummaries : [], stationId);
    const issues = issuesCollector();

    const totalFirs = scopedFirSummaries.filter(fir => {
        const year = firYearOf(fir);
        if (!isValidYear(year)) {
            issues.add('fir-year-missing', fir);
            return isAll(totalYear);
        }
        return visibleByYear(year, totalYear);
    });

    const underTrialFirs = scopedFirSummaries.filter(fir => visibleByYear(firYearOf(fir), activeYear)
        && normalizeFirStatus(statusOfFir(fir)) === 'UT');

    const activeProceedings = scoped.filter(record => {
        if (!isCourtProceeding(record)) return false;
        const year = firYearOf(record);
        if (!visibleByYear(year, activeYear)) return false;
        const status = normalizeFirStatus(record.status);
        if (status === 'UT') return true;
        if (!text(record.status) || !status) issues.add('unknown-proceeding-status', record, text(record.status) || 'blank');
        return false;
    });

    const disposedProceedingsAll = scoped.filter(isFinalDisposedProceeding);
    const disposalDates = new Map();
    disposedProceedingsAll.forEach(record => {
        const key = dashboardFirKey(record);
        const year = finalDisposalYear(record);
        if (year && (!disposalDates.has(key) || Number(year) > Number(disposalDates.get(key)))) {
            disposalDates.set(key, year);
        }
        if (!year && disposedBasis === 'disposal') {
            issues.add('disposal-date-missing', record);
        }
    });

    const disposedProceedings = disposedProceedingsAll.filter(record => {
        const firYear = firYearOf(record);
        if (disposedBasis === 'registration') return visibleByYear(firYear, disposedYear);
        const year = finalDisposalYear(record);
        return isAll(disposedYear) ? true : year === disposedYear;
    });
    const currentMonthKey = currentIndiaDateKey().slice(0, 7);
    const disposedThisMonthProceedings = disposedProceedingsAll.filter(record => finalDisposalDate(record).slice(0, 7) === currentMonthKey);

    const fullyDisposedFirs = scopedFirSummaries.filter(fir => {
        if (normalizeFirStatus(statusOfFir(fir)) !== 'Disposed') return false;
        if (disposedBasis === 'registration') return visibleByYear(firYearOf(fir), disposedYear);
        const year = disposalDates.get(dashboardFirKey(fir)) || '';
        if (!year && !isAll(disposedYear)) {
            const related = disposedProceedingsAll.filter(record => dashboardFirKey(record) === dashboardFirKey(fir));
            if (!related.length) issues.add('disposal-date-missing-fir', fir);
            return false;
        }
        return isAll(disposedYear) || year === disposedYear;
    });

    const poRecordsByFir = new Map();
    const poRecordsAll = [];
    scoped.filter(isCourtProceeding).forEach(record => {
        const accusedList = Array.isArray(record.accused) ? record.accused : [];
        accusedList.forEach((accused, index) => {
            if (accused?.poStatus !== true) return;
            const firKey = dashboardFirKey(record);
            const declarationYear = parseKpiDateYear(accused.poDate);
            if (!declarationYear) issues.add('po-date-missing', record, `${index}`);
            if (!isAll(poYear) && declarationYear !== poYear) return;
            const normalizedPerson = exactPoPersonKey(accused);
            if (!normalizedPerson) issues.add('po-identity-missing', record, `${index}`);
            if (!poRecordsByFir.has(firKey)) poRecordsByFir.set(firKey, new Map());
            const dedupeKey = normalizedPerson || `${recordKey(record)}:accused:${index}`;
            if (poRecordsByFir.get(firKey).has(dedupeKey)) return;
            const poRecord = { record, accused, firKey, normalizedPerson, declarationYear, index };
            poRecordsByFir.get(firKey).set(dedupeKey, poRecord);
            poRecordsAll.push(poRecord);
        });
    });

    const poFirs = new Set(poRecordsAll.map(item => item.firKey));
    const estimatedPeople = new Set(poRecordsAll.map(item => item.normalizedPerson || `record:${item.firKey}:${recordKey(item.record)}:${item.index}`));
    const poDateAlerts = issues.values().filter(issue => issue.type === 'po-date-missing');
    const poIdentityAlerts = issues.values().filter(issue => issue.type === 'po-identity-missing');
    const todayKey = currentIndiaDateKey();
    const todayHearings = scoped.filter(record => isEligibleHearingCase(record)
        && indiaDateKey(record.nextDate) === todayKey)
        .sort((a, b) => text(a.courtName).localeCompare(text(b.courtName)) || text(a.firNo).localeCompare(text(b.firNo)));
    const overdueHearings = scoped.flatMap(record => {
        if (!isEligibleHearingCase(record)) return [];
        const overdueHearing = overdueHearingFor(record, todayKey);
        return overdueHearing ? [{ ...record, overdueDate: overdueHearing.date, overdueTrialStage: overdueHearing.trialStage }] : [];
    }).sort((a, b) => a.overdueDate.localeCompare(b.overdueDate)
            || text(a.courtName).localeCompare(text(b.courtName)) || text(a.firNo).localeCompare(text(b.firNo)));

    return {
        totalFirs: totalFirs.length,
        totalFirRecords: totalFirs,
        firStatusBreakdown: totalFirs.reduce((counts, fir) => {
            const status = statusOfFir(fir);
            counts[status] = (counts[status] || 0) + 1;
            return counts;
        }, {}),
        underTrialFirs: underTrialFirs.length,
        activeProceedings: activeProceedings.length,
        activeProceedingRecords: activeProceedings,
        fullyDisposedFirs: fullyDisposedFirs.length,
        fullyDisposedFirRecords: fullyDisposedFirs,
        disposedProceedings: disposedProceedings.length,
        disposedProceedingRecords: disposedProceedings,
        disposedThisMonthProceedings: disposedThisMonthProceedings.length,
        disposedThisMonthRecords: disposedThisMonthProceedings,
        disposedBasis,
        disposedYear,
        disposalTypeBreakdown: disposedProceedings.reduce((counts, record) => {
            const type = text(record.disposalType || record.judgement || record.judgment) || 'Not recorded';
            counts[type] = (counts[type] || 0) + 1;
            return counts;
        }, {}),
        poFirs: poFirs.size,
        estimatedPoPersons: estimatedPeople.size,
        poRecords: poRecordsAll.length,
        poRecordItems: poRecordsAll,
        todayHearings: { status: 'available', count: todayHearings.length, records: todayHearings, date: todayKey },
        overdueHearings: { status: 'available', count: overdueHearings.length, records: overdueHearings, date: todayKey },
        alerts: issues.values()
    };
}
