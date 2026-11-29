import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateDashboardKpis, dashboardFirKey, exactPoPersonKey, parseKpiDateYear } from '../assets/js/dashboard-kpi-model.mjs';

const summary = (id, status, firYear = '2026', station = 's1') => ({ id, recordType: 'fir_master', firStatus: status, firYear, policeStationId: station });
const proceeding = (id, firMasterId, status, extra = {}) => ({ id, firMasterId, recordType: 'proceeding', status, firYear: '2026', policeStationId: 's1', ...extra });

test('counts unique FIRs including master-only cases and scopes to selected station', () => {
    const records = [proceeding('p1', 'm1', 'UT'), proceeding('p2', 'm1', 'UT'), summary('m2', 'Pending', '2025', 's2')];
    const firSummaries = [summary('m1', 'UT'), summary('m2', 'Pending', '2025', 's2')];
    const result = calculateDashboardKpis({ records, firSummaries, stationId: 's1', totalYear: 'all' });
    assert.equal(result.totalFirs, 1);
});

test('active totals include only distinct Under Trial proceedings and aggregate Under Trial FIRs', () => {
    const records = [proceeding('p1', 'm1', 'UT'), proceeding('p2', 'm1', 'UT'), proceeding('p3', 'm2', 'Committed'), proceeding('p4', 'm3', '')];
    const result = calculateDashboardKpis({ records, firSummaries: [summary('m1', 'UT'), summary('m2', 'Committed'), summary('m3', 'Unresolved')], activeYear: 'all' });
    assert.equal(result.activeProceedings, 2);
    assert.equal(result.underTrialFirs, 1);
    assert.ok(result.alerts.some(item => item.type === 'unknown-proceeding-status'));
});

test('disposed statistics use final status, registered date basis, disposal date basis, and exclude undated records from a year', () => {
    const records = [proceeding('d1', 'm1', 'Disposed', { disposalDate: '2026-02-10' }), proceeding('d2', 'm2', 'Disposed', {})];
    const firs = [summary('m1', 'Disposed'), summary('m2', 'Disposed')];
    assert.equal(calculateDashboardKpis({ records, firSummaries: firs, disposedYear: '2026' }).disposedProceedings, 1);
    assert.equal(calculateDashboardKpis({ records, firSummaries: firs, disposedBasis: 'registration', disposedYear: '2026' }).fullyDisposedFirs, 2);
    assert.ok(calculateDashboardKpis({ records, firSummaries: firs, disposedYear: '2026' }).alerts.some(item => item.type === 'disposal-date-missing'));
});

test('PO counts exact FIR-wise records and estimated people; incomplete names count separately', () => {
    const records = [proceeding('p1', 'm1', 'UT', { accused: [{ name: '  A   B ', fatherName: 'C D', poStatus: true, poDate: '2026-01-02' }, { name: 'a b', fatherName: 'c d', poStatus: true, poDate: '2026-01-02' }, { name: '', fatherName: '', poStatus: true }] })];
    const result = calculateDashboardKpis({ records, firSummaries: [summary('m1', 'UT')], poYear: 'all' });
    assert.equal(result.poFirs, 1);
    assert.equal(result.poRecords, 2);
    assert.equal(result.estimatedPoPersons, 2);
    assert.ok(result.alerts.some(item => item.type === 'po-identity-missing'));
});

test('hearing totals remain unavailable and date and person keys normalize conservatively', () => {
    const result = calculateDashboardKpis();
    assert.equal(result.todayHearings.status, 'unavailable');
    assert.equal(result.overdueHearings.status, 'unavailable');
    assert.equal(parseKpiDateYear('31/12/2025'), '2025');
    assert.equal(parseKpiDateYear('2025-02-30'), null);
    assert.equal(exactPoPersonKey({ name: ' A  B ', fatherName: ' C ' }), 'a b|c');
    assert.equal(exactPoPersonKey({ name: 'A' }), '');
    assert.equal(dashboardFirKey({ recordType: 'fir_master', id: 'x' }), 'master:x');
});

test('year filters retain undated records in All Years, exclude them for specific years, and deduplicate alerts', () => {
    const missingYearFir = summary('missing-year', 'Unresolved', '', 's1');
    const unknown = proceeding('unknown-status', 'missing-year', 'mystery');
    const allYears = calculateDashboardKpis({ records: [unknown, { ...unknown }], firSummaries: [missingYearFir], totalYear: 'all' });
    const selectedYear = calculateDashboardKpis({ records: [unknown], firSummaries: [missingYearFir], totalYear: '2026' });
    assert.equal(allYears.totalFirs, 1);
    assert.equal(selectedYear.totalFirs, 0);
    assert.equal(allYears.alerts.filter(item => item.type === 'unknown-proceeding-status').length, 1);
    assert.ok(selectedYear.alerts.some(item => item.type === 'fir-year-missing'));
});

test('PO records with no declaration date remain in All Years and produce a quality alert', () => {
    const record = proceeding('po-no-date', 'm1', 'UT', { accused: [{ name: 'A', fatherName: 'B', poStatus: true }] });
    const allYears = calculateDashboardKpis({ records: [record], firSummaries: [summary('m1', 'UT')], poYear: 'all' });
    const selectedYear = calculateDashboardKpis({ records: [record], firSummaries: [summary('m1', 'UT')], poYear: '2026' });
    assert.equal(allYears.poRecords, 1);
    assert.equal(selectedYear.poRecords, 0);
    assert.ok(allYears.alerts.some(item => item.type === 'po-date-missing'));
});
