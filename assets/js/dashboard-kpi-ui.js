import { getFirSummaries } from './fir-case-model.js';
import { calculateDashboardKpis, currentIndiaDateKey, indiaDateKey, parseKpiDateYear } from './dashboard-kpi-model.mjs';
import { normalizeFirStatus } from './fir-status.mjs';
import { normalizeTrialStage } from './trial-stages.js';

const root = document.querySelector('.dashboard-kpi-grid');
if (root) {
    const dialog = document.querySelector('[data-kpi-dialog]');
    const dialogTitle = dialog.querySelector('[data-kpi-dialog-title]');
    const stationContext = dialog.querySelector('[data-kpi-dialog-station]');
    const stationTrigger = dialog.querySelector('[data-kpi-station-trigger]');
    const stationStatic = dialog.querySelector('[data-kpi-station-static]');
    const chartSwitch = document.createElement('div');
    chartSwitch.className = 'dashboard-kpi-chart-switch';
    chartSwitch.setAttribute('role', 'group');
    chartSwitch.setAttribute('aria-label', 'Choose chart type');
    chartSwitch.innerHTML = '<button type="button" data-kpi-chart-mode="pie" aria-label="Pie chart" title="Pie chart" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3a9 9 0 1 0 10 10H11z"/><path d="M14 3.5V10h6.5A9 9 0 0 0 14 3.5Z"/></svg></button><button type="button" data-kpi-chart-mode="bar" aria-label="Bar chart" title="Bar chart" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V11h4v9M10 20V5h4v15M16 20V8h4v12M3 20.5h18"/></svg></button>';
    chartSwitch.hidden = true;
    dialog.querySelector('[data-kpi-close]').before(chartSwitch);
    const selectors = Object.fromEntries([...dialog.querySelectorAll('[data-kpi-filter]')].map(item => [item.dataset.kpiFilter, item]));
    const dialogCopy = dialog.querySelector('[data-kpi-dialog-copy]');
    let dialogOrigin = null;
    let records = [];
    let stations = [];
    let role = '';
    let failed = false;
    let ready = false;
    let activeResult = null;
    let activeDialogKey = null;
    let preferenceKey = 'casetrack-dashboard-kpi-filters:guest';
    let dialogDonutTooltip = null;
    const yearNow = () => String(new Date().getFullYear());
    const preferenceDefaults = () => ({ totalYear: yearNow(), activeYear: 'all', disposedBasis: 'disposal', disposedYear: yearNow(), poYear: 'all', station: '' });
    const readPrefs = () => {
        try { return { ...preferenceDefaults(), ...JSON.parse(localStorage.getItem(preferenceKey) || '{}'), totalYear: yearNow() }; }
        catch { return preferenceDefaults(); }
    };
    const prefs = () => Object.fromEntries(Object.entries(selectors).map(([key, select]) => [key, select.value]));
    const savePrefs = () => { try { localStorage.setItem(preferenceKey, JSON.stringify(prefs())); } catch { /* Filters remain usable for this page session. */ } };
    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    const fmt = value => Number(value || 0).toLocaleString();
    const formatIndiaDate = key => {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
        if (!match) return 'Date unavailable';
        return new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' })
            .format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12)));
    };
    const statusColor = (status, index) => ({ UI: '#3994ff', UT: '#ff9f43', Disposed: '#19d49b', UCR: '#8854f4' })[normalizeFirStatus(status)]
        || ['#ee5a6f', '#00cec9', '#a29bfe', '#fd79a8', '#55efc4', '#fdcb6e'][index % 6];
    const setOptions = (select, values, selected, allLabel = 'All years') => {
        if (!select) return;
        select.innerHTML = [`<option value="all">${allLabel}</option>`, ...values.map(value => `<option value="${value}">${value}</option>`)].join('');
        select.value = values.includes(String(selected)) ? String(selected) : (selected === 'all' ? 'all' : values[0] || 'all');
    };
    const rebuildFilters = () => {
        const saved = readPrefs();
        const years = new Set([yearNow()]);
        records.forEach(record => {
            if (/^\d{4}$/.test(String(record.firYear || ''))) years.add(String(record.firYear));
            (record.accused || []).forEach(person => { const year = parseKpiDateYear(person.poDate); if (year) years.add(year); });
            [record.decisionDate, record.disposedDate, record.disposalDate, ...(record.hearingDateRecord || []).map(item => item.date)]
                .forEach(date => { const year = parseKpiDateYear(date); if (year) years.add(year); });
        });
        const orderedYears = [...years].sort((a, b) => Number(b) - Number(a));
        setOptions(selectors.totalYear, orderedYears, saved.totalYear);
        setOptions(selectors.activeYear, orderedYears, saved.activeYear);
        setOptions(selectors.disposedYear, orderedYears, saved.disposedYear);
        setOptions(selectors.poYear, orderedYears, saved.poYear);
        selectors.disposedBasis.value = ['disposal', 'registration'].includes(saved.disposedBasis) ? saved.disposedBasis : 'disposal';
        if (stations.length > 1) {
            selectors.station.innerHTML = `<option value="">All authorized stations</option>${stations.map(item => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name || item.id)}</option>`).join('')}`;
            selectors.station.value = stations.some(item => item.id === saved.station) ? saved.station : '';
        } else {
            selectors.station.innerHTML = '';
            selectors.station.value = '';
        }
    };
    const updateStationContext = key => {
        const hasStation = stations.length > 0;
        const canSelect = stations.length > 1;
        stationContext.hidden = !['total', 'active'].includes(key) || !hasStation;
        if (!hasStation) return;
        const chosenId = canSelect ? selectors.station.value : stations[0].id;
        const chosenStation = stations.find(item => item.id === chosenId) || null;
        const name = chosenStation?.name || chosenStation?.id || 'Authorized stations';
        const label = canSelect && !chosenId ? 'All authorized stations' : name;
        stationTrigger.hidden = !canSelect;
        stationStatic.hidden = canSelect;
        if (canSelect) selectors.station.setAttribute('aria-label', 'Police station');
        stationStatic.textContent = label;
    };
    const setValue = (key, value) => { const el = root.querySelector(`[data-kpi-value="${key}"]`); if (el) el.textContent = String(value); };
    const indiaDayNumber = key => {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
        return match ? Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / 86400000 : null;
    };
    const renderHearingRows = (list, hearingRecords, emptyMessage, overdueAsOf = '') => {
        if (!list) return;
        list.replaceChildren();
        if (!hearingRecords.length) {
            const empty = document.createElement('li');
            empty.className = 'dashboard-kpi-hearing-empty';
            empty.textContent = emptyMessage;
            list.append(empty);
            return;
        }
        hearingRecords.forEach((record, recordIndex) => {
            const hearingDate = overdueAsOf ? (record.overdueDate || record.nextDate) : record.nextDate;
            const nextHearingRecord = (Array.isArray(record.hearingDateRecord) ? record.hearingDateRecord : [])
                .find(item => indiaDateKey(item?.date) === indiaDateKey(hearingDate));
            const row = document.createElement('li');
            row.className = 'dashboard-kpi-hearing-row';
            const identity = document.createElement('button');
            identity.type = 'button';
            identity.className = 'dashboard-kpi-hearing-fir';
            identity.dataset.kpiHearingCase = 'true';
            identity.dataset.kpiHearingIndex = String(recordIndex);
            identity.textContent = `FIR ${record.firNo || record.fileNo || 'Unassigned'}`;
            const court = document.createElement('span');
            court.className = 'dashboard-kpi-hearing-court';
            court.textContent = record.courtName || record.courtNumber || 'Court not recorded';
            const details = document.createElement('div');
            details.className = 'dashboard-kpi-hearing-details';
            const date = document.createElement('span');
            date.textContent = `Date: ${formatIndiaDate(indiaDateKey(hearingDate))}`;
            const stage = document.createElement('span');
            stage.textContent = `Trial stage: ${normalizeTrialStage(record.overdueTrialStage || nextHearingRecord?.trialStage || record.trialStage) || 'Not recorded'}`;
            details.append(date, stage);
            if (overdueAsOf) {
                const overdueDays = Math.max(0, indiaDayNumber(overdueAsOf) - indiaDayNumber(indiaDateKey(hearingDate)));
                const overdue = document.createElement('span');
                overdue.className = 'dashboard-kpi-hearing-overdue';
                overdue.textContent = `${fmt(overdueDays)} ${overdueDays === 1 ? 'day' : 'days'} overdue`;
                details.append(overdue);
            }
            row.append(identity, court, details);
            list.append(row);
        });
    };
    const renderTodayHearingDialog = result => {
        const hearingData = result?.todayHearings || { records: [], count: 0, date: currentIndiaDateKey() };
        const summary = dialogCopy.querySelector('[data-today-hearing-summary]');
        if (!summary) return;
        summary.textContent = `${fmt(hearingData.count)} ${hearingData.count === 1 ? 'hearing' : 'hearings'} scheduled for ${formatIndiaDate(hearingData.date)} (India date).`;
        renderHearingRows(dialogCopy.querySelector('[data-today-hearing-list]'), hearingData.records,
            'No active or pending court cases have a hearing scheduled today.');
    };
    const renderOverdueHearingDialog = result => {
        const hearingData = result?.overdueHearings || { records: [], count: 0, date: currentIndiaDateKey() };
        const summary = dialogCopy.querySelector('[data-overdue-hearing-summary]');
        if (!summary) return;
        summary.textContent = `${fmt(hearingData.count)} active/pending ${hearingData.count === 1 ? 'case has' : 'cases have'} a next hearing date before ${formatIndiaDate(hearingData.date)}.`;
        renderHearingRows(dialogCopy.querySelector('[data-overdue-hearing-list]'), hearingData.records,
            'No active/pending case has a next hearing date before today.', hearingData.date);
    };
    const calculateTotalDialogResult = filter => calculateDashboardKpis({
        records,
        firSummaries: getFirSummaries(records),
        stationId: filter.station,
        totalYear: filter.totalYear,
        activeYear: 'all',
        disposedBasis: 'disposal',
        disposedYear: yearNow(),
        poYear: 'all'
    });
    const showDialogDonutTooltip = (status, count, percentage, color, x, y) => {
        if (!dialogDonutTooltip) {
            dialogDonutTooltip = document.createElement('div');
            dialogDonutTooltip.className = 'donut-tooltip';
            dialogDonutTooltip.setAttribute('role', 'tooltip');
            dialogDonutTooltip.innerHTML = '<div class="tooltip-label"><i></i><span></span></div><div class="tooltip-row"><strong>FIRs</strong><span data-tooltip-count></span></div><div class="tooltip-row"><strong>Percentage</strong><span data-tooltip-percentage></span></div>';
            dialog.append(dialogDonutTooltip);
        }
        dialogDonutTooltip.style.setProperty('--tooltip-accent', color);
        dialogDonutTooltip.querySelector('.tooltip-label i').style.cssText = `background:${color};color:${color}`;
        dialogDonutTooltip.querySelector('.tooltip-label span').textContent = status;
        dialogDonutTooltip.querySelector('[data-tooltip-count]').textContent = fmt(count);
        dialogDonutTooltip.querySelector('[data-tooltip-percentage]').textContent = `${percentage}%`;
        dialogDonutTooltip.classList.add('show');
        const bounds = dialogDonutTooltip.getBoundingClientRect();
        const edge = 10;
        const gap = 14;
        let left = x + bounds.width + gap > window.innerWidth - edge ? x - bounds.width - gap : x + gap;
        let top = y + bounds.height + gap > window.innerHeight - edge ? y - bounds.height - gap : y + gap;
        left = Math.max(edge, Math.min(left, window.innerWidth - bounds.width - edge));
        top = Math.max(edge, Math.min(top, window.innerHeight - bounds.height - edge));
        dialogDonutTooltip.style.left = `${left}px`;
        dialogDonutTooltip.style.top = `${top}px`;
    };
    const hideDialogDonutTooltip = () => dialogDonutTooltip?.classList.remove('show');
    const renderFirDonut = (container, breakdown, totalFirs, selectedYear, breakdownLabel = 'FIR status') => {
        if (!container) return;
        container.replaceChildren();
        const entries = Object.entries(breakdown || {}).filter(([, count]) => Number(count) > 0).sort((a, b) => Number(b[1]) - Number(a[1]));
        const countTotal = entries.reduce((sum, [, count]) => sum + Number(count), 0);
        const svgNS = 'http://www.w3.org/2000/svg';
        const wrap = document.createElement('div');
        wrap.className = 'dashboard-kpi-dialog-donut-wrap';
        const donut = document.createElement('div');
        donut.className = 'dashboard-kpi-dialog-donut';
        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('viewBox', '0 0 100 100');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', `${breakdownLabel} donut chart for ${selectedYear}: ${fmt(totalFirs)} total`);
        let angle = -90;
        const polar = (degrees, radius) => {
            const rad = (degrees - 90) * Math.PI / 180;
            return { x: 50 + radius * Math.cos(rad), y: 50 + radius * Math.sin(rad) };
        };
        entries.forEach(([status, count], index) => {
            const share = Number(count) / countTotal;
            const endAngle = angle + share * 360;
            const color = statusColor(status, index);
            const path = document.createElementNS(svgNS, 'path');
            if (share >= 0.999999) {
                path.setAttribute('d', 'M 50 0 A 50 50 0 1 1 50 100 A 50 50 0 1 1 50 0 Z M 50 19.5 A 30.5 30.5 0 1 0 50 80.5 A 30.5 30.5 0 1 0 50 19.5 Z');
            } else {
                const outerStart = polar(angle, 50); const outerEnd = polar(endAngle, 50);
                const innerEnd = polar(endAngle, 30.5); const innerStart = polar(angle, 30.5);
                const largeArc = endAngle - angle > 180 ? 1 : 0;
                path.setAttribute('d', `M ${outerStart.x} ${outerStart.y} A 50 50 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y} L ${innerEnd.x} ${innerEnd.y} A 30.5 30.5 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y} Z`);
            }
            path.setAttribute('fill', color);
            path.setAttribute('fill-rule', 'evenodd');
            path.classList.add('dashboard-kpi-dialog-donut-slice');
            const percentage = (share * 100).toFixed(1);
            path.setAttribute('tabindex', '0');
            path.setAttribute('role', 'img');
            path.setAttribute('aria-label', `${status}: ${fmt(count)} FIRs (${percentage}%)`);
            path.addEventListener('pointerenter', event => showDialogDonutTooltip(status, count, percentage, color, event.clientX, event.clientY));
            path.addEventListener('pointermove', event => showDialogDonutTooltip(status, count, percentage, color, event.clientX, event.clientY));
            path.addEventListener('pointerleave', hideDialogDonutTooltip);
            path.addEventListener('focus', () => { const bounds = path.getBoundingClientRect(); showDialogDonutTooltip(status, count, percentage, color, bounds.left + bounds.width / 2, bounds.top + bounds.height / 2); });
            path.addEventListener('blur', hideDialogDonutTooltip);
            const mid = (angle + endAngle) / 2;
            path.style.setProperty('--slice-x', `${Math.cos((mid - 90) * Math.PI / 180) * 2.3}px`);
            path.style.setProperty('--slice-y', `${Math.sin((mid - 90) * Math.PI / 180) * 2.3}px`);
            svg.append(path);
            angle = endAngle;
        });
        if (!entries.length) {
            const track = document.createElementNS(svgNS, 'circle');
            track.setAttribute('cx', '50'); track.setAttribute('cy', '50'); track.setAttribute('r', '40');
            track.setAttribute('fill', 'none'); track.setAttribute('stroke', '#2a3f5a'); track.setAttribute('stroke-width', '19');
            svg.append(track);
        }
        const center = document.createElement('div');
        center.className = 'dashboard-kpi-dialog-donut-inner';
        const value = document.createElement('b'); value.textContent = fmt(totalFirs);
        const label = document.createElement('small'); label.textContent = selectedYear;
        center.append(value, label);
        donut.append(svg, center);
        wrap.append(donut);
        const legend = document.createElement('ul');
        legend.className = 'dashboard-kpi-chart-legend';
        entries.forEach(([status, count], index) => {
            const value = Number(count);
            const fraction = value / countTotal;
            const color = statusColor(status, index);
            const item = document.createElement('li');
            const swatch = document.createElement('span');
            swatch.className = 'dashboard-kpi-chart-swatch'; swatch.style.backgroundColor = color; swatch.setAttribute('aria-hidden', 'true');
            const name = document.createElement('span'); name.textContent = status;
            const amount = document.createElement('strong'); amount.textContent = `${fmt(value)} (${(fraction * 100).toFixed(1)}%)`;
            item.append(swatch, name, amount); legend.append(item);
        });
        if (!entries.length) {
            const empty = document.createElement('li'); empty.className = 'dashboard-kpi-chart-empty'; empty.textContent = 'No status breakdown available'; legend.append(empty);
        }
        container.append(wrap, legend);
    };
    const renderGroupedBarChart = (container, yearData, filter, itemLabel) => {
        if (!container) return;
        container.replaceChildren();
        const years = yearData.map(item => item.year);
        const statuses = [...new Set(yearData.flatMap(item => Object.keys(item.breakdown || {})))];
        if (!years.length || !statuses.length) {
            const empty = document.createElement('p');
            empty.className = 'dashboard-kpi-chart-empty';
            empty.textContent = `No year-by-${itemLabel.toLowerCase()} data available`;
            container.append(empty);
            return;
        }
        const colors = Object.fromEntries(statuses.map((status, index) => [status, statusColor(status, index)]));
        const maxValue = Math.max(1, ...yearData.flatMap(item => statuses.map(status => Number(item.breakdown?.[status] || 0))));
        const tickStep = Math.max(1, Math.ceil(maxValue / 4));
        const scaleMax = tickStep * 4;
        const margin = { top: 18, right: 12, bottom: 38, left: 40 };
        const slotWidth = 96;
        const width = Math.max(440, margin.left + margin.right + years.length * slotWidth);
        const height = 250;
        const plotWidth = width - margin.left - margin.right;
        const plotHeight = height - margin.top - margin.bottom;
        const svgNS = 'http://www.w3.org/2000/svg';
        const wrap = document.createElement('div');
        wrap.className = 'dashboard-kpi-bar-scroll';
        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
        svg.setAttribute('width', String(width));
        svg.setAttribute('height', String(height));
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', `${itemLabel} by year and category for ${filter.station ? (stations.find(item => item.id === filter.station)?.name || 'selected station') : 'all authorized stations'}`);
        const addText = (x, y, value, className = '') => {
            const textEl = document.createElementNS(svgNS, 'text');
            textEl.setAttribute('x', String(x)); textEl.setAttribute('y', String(y));
            textEl.setAttribute('text-anchor', 'middle');
            if (className) textEl.setAttribute('class', className);
            textEl.textContent = value;
            svg.append(textEl);
        };
        for (let tick = 0; tick <= 4; tick += 1) {
            const value = tick * tickStep;
            const y = margin.top + plotHeight - (value / scaleMax) * plotHeight;
            const line = document.createElementNS(svgNS, 'line');
            line.setAttribute('x1', String(margin.left)); line.setAttribute('x2', String(width - margin.right));
            line.setAttribute('y1', String(y)); line.setAttribute('y2', String(y));
            line.setAttribute('class', 'dashboard-kpi-bar-gridline'); svg.append(line);
            addText(margin.left - 8, y + 4, String(value), 'dashboard-kpi-bar-axis-label');
        }
        const groupWidth = Math.min(slotWidth * .76, plotWidth / Math.max(years.length, 1) * .76);
        const barGap = statuses.length > 1 ? 3 : 0;
        const barWidth = Math.max(3, Math.min(22, (groupWidth - barGap * (statuses.length - 1)) / statuses.length));
        yearData.forEach((item, yearIndex) => {
            const centerX = margin.left + (yearIndex + .5) * (plotWidth / yearData.length);
            const totalForYear = statuses.reduce((sum, status) => sum + Number(item.breakdown?.[status] || 0), 0);
            const clusterWidth = barWidth * statuses.length + barGap * (statuses.length - 1);
            statuses.forEach((status, statusIndex) => {
                const count = Number(item.breakdown?.[status] || 0);
                const barHeight = (count / scaleMax) * plotHeight;
                const x = centerX - clusterWidth / 2 + statusIndex * (barWidth + barGap);
                const y = margin.top + plotHeight - barHeight;
                const rect = document.createElementNS(svgNS, 'rect');
                rect.setAttribute('x', String(x)); rect.setAttribute('y', String(y));
                rect.setAttribute('width', String(barWidth)); rect.setAttribute('height', String(Math.max(count ? 1 : 0, barHeight)));
                rect.setAttribute('rx', '3'); rect.setAttribute('fill', colors[status]);
                rect.setAttribute('class', 'dashboard-kpi-bar');
                rect.setAttribute('tabindex', '0');
                rect.setAttribute('aria-label', `${item.year}, ${status}: ${fmt(count)} ${itemLabel}`);
                if (count) {
                    const percentage = totalForYear ? (count / totalForYear * 100).toFixed(1) : '0.0';
                    rect.addEventListener('pointerenter', event => showDialogDonutTooltip(status, count, percentage, colors[status], event.clientX, event.clientY));
                    rect.addEventListener('pointermove', event => showDialogDonutTooltip(status, count, percentage, colors[status], event.clientX, event.clientY));
                    rect.addEventListener('pointerleave', hideDialogDonutTooltip);
                    rect.addEventListener('focus', () => { const bounds = rect.getBoundingClientRect(); showDialogDonutTooltip(status, count, percentage, colors[status], bounds.left + bounds.width / 2, bounds.top + bounds.height / 2); });
                    rect.addEventListener('blur', hideDialogDonutTooltip);
                }
                svg.append(rect);
                if (count && barWidth >= 14) addText(x + barWidth / 2, y - 4, fmt(count), 'dashboard-kpi-bar-value');
            });
            addText(centerX, height - 10, item.year, 'dashboard-kpi-bar-year');
        });
        wrap.append(svg);
        const legend = document.createElement('ul');
        legend.className = 'dashboard-kpi-bar-legend';
        statuses.forEach(status => {
            const item = document.createElement('li');
            const swatch = document.createElement('span');
            swatch.className = 'dashboard-kpi-bar-swatch';
            swatch.style.backgroundColor = colors[status];
            swatch.setAttribute('aria-hidden', 'true');
            const label = document.createElement('span'); label.textContent = status;
            item.append(swatch, label); legend.append(item);
        });
        container.append(wrap, legend);
    };
    const recordFirYear = record => {
        const stored = String(record.firYear || '');
        return /^\d{4}$/.test(stored) ? stored : parseKpiDateYear(record.firDate) || '';
    };
    const activeCaseStage = record => normalizeTrialStage(record.trialStage || record.caseStage || '') || 'Stage not recorded';
    const activeStageBreakdown = activeRecords => activeRecords.reduce((counts, record) => {
        const stage = activeCaseStage(record);
        counts[stage] = (counts[stage] || 0) + 1;
        return counts;
    }, {});
    const renderFirBarChart = (container, filter) => {
        const firSummaries = getFirSummaries(records);
        const years = [...new Set(firSummaries.map(recordFirYear).filter(Boolean))].sort((a, b) => Number(a) - Number(b));
        const yearData = years.map(year => ({
            year,
            breakdown: calculateTotalDialogResult({ ...filter, totalYear: year }).firStatusBreakdown
        }));
        renderGroupedBarChart(container, yearData, filter, 'FIRs');
    };
    const renderActiveBarChart = (container, filter) => {
        const scopedRecords = records.filter(record => !filter.station || record.policeStationId === filter.station);
        const years = [...new Set(scopedRecords.map(recordFirYear).filter(Boolean))].sort((a, b) => Number(a) - Number(b));
        const firSummaries = getFirSummaries(records);
        const yearData = years.map(year => {
            const result = calculateDashboardKpis({ records, firSummaries, stationId: filter.station, activeYear: year });
            return { year, breakdown: activeStageBreakdown(result.activeProceedingRecords) };
        });
        renderGroupedBarChart(container, yearData, filter, 'active cases');
    };
    const render = () => {
        if (!ready || failed) return;
        const filter = prefs();
        activeResult = calculateDashboardKpis({ records, firSummaries: getFirSummaries(records), stationId: '', totalYear: yearNow(), activeYear: filter.activeYear, disposedBasis: filter.disposedBasis, disposedYear: filter.disposedYear, poYear: filter.poYear });
        setValue('total', fmt(activeResult.totalFirs));
        root.querySelector('[data-kpi-total-year]').textContent = yearNow();
        const currentMonth = new Date();
        const monthFull = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Kolkata', month: 'long' }).format(currentMonth);
        const monthShort = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Kolkata', month: 'short' }).format(currentMonth);
        root.querySelector('[data-kpi-month-full]').textContent = monthFull;
        root.querySelector('[data-kpi-month-short]').textContent = monthShort;
        setValue('active', fmt(activeResult.activeProceedings));
        setValue('disposed', fmt(activeResult.disposedThisMonthProceedings));
        setValue('today', fmt(activeResult.todayHearings.count));
        setValue('overdue', fmt(activeResult.overdueHearings.count));
        setValue('po', fmt(activeResult.poRecords));
        if (dialog.open) updateStationContext(activeDialogKey);
        if (activeDialogKey === 'total' && dialog.open) {
            const totalDialogResult = calculateTotalDialogResult(filter);
            renderFirDonut(dialogCopy.querySelector('[data-kpi-fir-chart]'), totalDialogResult.firStatusBreakdown, totalDialogResult.totalFirs, filter.totalYear === 'all' ? 'All years' : filter.totalYear);
            renderFirBarChart(dialogCopy.querySelector('[data-kpi-fir-bar-chart]'), filter);
        }
        if (activeDialogKey === 'active' && dialog.open) {
            const activeDialogResult = calculateDashboardKpis({ records, firSummaries: getFirSummaries(records), stationId: filter.station, activeYear: filter.activeYear });
            renderFirDonut(dialogCopy.querySelector('[data-kpi-active-pie-chart]'), activeStageBreakdown(activeDialogResult.activeProceedingRecords), activeDialogResult.activeProceedings, filter.activeYear === 'all' ? 'All years' : filter.activeYear, 'Trial stage');
            renderActiveBarChart(dialogCopy.querySelector('[data-kpi-active-bar-chart]'), filter);
        }
        if (activeDialogKey === 'today' && dialog.open) renderTodayHearingDialog(activeResult);
        if (activeDialogKey === 'overdue' && dialog.open) renderOverdueHearingDialog(activeResult);
    };
    const renderLoading = () => {
        ready = false; failed = false;
        root.querySelectorAll('[data-kpi-value]').forEach(el => el.textContent = '—');
    };
    const showDialog = (key, button) => {
        const filter = prefs();
        const result = key === 'total' ? calculateTotalDialogResult(filter)
            : key === 'active' ? calculateDashboardKpis({ records, firSummaries: getFirSummaries(records), stationId: filter.station, activeYear: filter.activeYear })
                : activeResult || {};
        const indexYear = key === 'active' ? filter.activeYear : key === 'disposed' && filter.disposedBasis === 'registration' ? filter.disposedYear : filter.totalYear;
        const indexHref = `fir-index.html${/^\d{4}$/.test(indexYear) ? `?year=${encodeURIComponent(indexYear)}` : ''}`;
        const caseParams = new URLSearchParams();
        if (key === 'active') { if (/^\d{4}$/.test(filter.activeYear)) caseParams.set('year', filter.activeYear); caseParams.set('kpiStatus', 'UT'); }
        if (key === 'disposed' && filter.disposedBasis === 'registration' && /^\d{4}$/.test(filter.disposedYear)) { caseParams.set('year', filter.disposedYear); caseParams.set('kpiStatus', 'Disposed'); }
        const casesHref = `cases.html${caseParams.size ? `?${caseParams}` : ''}`;
        const statusYear = /^\d{4}$/.test(indexYear) ? indexYear : yearNow();
        const stationId = filter.station || (role === 'operator' ? stations[0]?.id : '');
        const statusParams = new URLSearchParams({ year: statusYear });
        if (stationId) statusParams.set('station', stationId);
        const poParams = new URLSearchParams(); if (/^\d{4}$/.test(filter.poYear)) poParams.set('poYear', filter.poYear);
        const indexLink = `<a href="${indexHref}">View FIR Index</a>`;
        const statusLink = `<a href="fir-statusmap.html?${statusParams}">View Status Map (${statusYear})</a>`;
        const casesLink = `<a href="${casesHref}">View matching All Cases</a>`;
        const disposedLink = `<a href="disposed-cases.html">View Disposed Cases</a>`;
        const poLink = `<a href="po-cases.html${poParams.size ? `?${poParams}` : ''}">View PO Cases</a>`;
        const bodies = {
            total: `<div class="dashboard-kpi-pie-breakdown" data-kpi-fir-chart></div><div class="dashboard-kpi-bar-chart" data-kpi-fir-bar-chart hidden></div><p class="dashboard-kpi-links dashboard-kpi-links-total">${indexLink}${statusLink}</p>`,
            active: `<div class="dashboard-kpi-pie-breakdown" data-kpi-active-pie-chart></div><div class="dashboard-kpi-bar-chart" data-kpi-active-bar-chart hidden></div><p class="dashboard-kpi-links dashboard-kpi-links-total">${indexLink}${casesLink}</p>`,
            disposed: `<p>${fmt(result.fullyDisposedFirs)} FIRs are fully disposed; ${fmt(result.disposedProceedings)} linked court cases have final Disposed status. Selected basis: ${escapeHtml(result.disposedBasis || 'disposal')} year.</p><ul>${Object.entries(result.disposalTypeBreakdown || {}).map(([type, count]) => `<li>${escapeHtml(type)}: ${fmt(count)}</li>`).join('')}</ul><p class="dashboard-kpi-links">${indexLink}${disposedLink}</p>`,
            today: '<p data-today-hearing-summary></p><ul class="dashboard-kpi-hearing-list" data-today-hearing-list></ul>',
            overdue: '<p data-overdue-hearing-summary></p><ul class="dashboard-kpi-hearing-list" data-overdue-hearing-list></ul>',
            po: `<p>${fmt(result.poFirs)} unique FIRs, ${fmt(result.poRecords)} distinct FIR-wise PO accused records and an estimated ${fmt(result.estimatedPoPersons)} people across the authorized station scope. Exact normalized name and father name are used for the estimate; incomplete identities count separately. Declaration year comes from PO date.</p><p class="dashboard-kpi-links">${indexLink}${poLink}</p>`
        };
        dialogOrigin = button;
        activeDialogKey = key;
        const titleText = key === 'po' ? 'Proclaimed Offenders' : ({ total: 'Total FIRs', active: 'Active Cases', disposed: 'Disposed Cases', today: "Today's Hearings", overdue: 'Overdue Hearings' })[key];
        dialogTitle.textContent = titleText;
        dialog.classList.toggle('dashboard-kpi-dialog-charts', ['total', 'active'].includes(key));
        chartSwitch.hidden = !['total', 'active'].includes(key);
        chartSwitch.querySelectorAll('[data-kpi-chart-mode]').forEach(item => item.setAttribute('aria-pressed', String(item.dataset.kpiChartMode === 'pie')));
        updateStationContext(key);
        dialogCopy.innerHTML = bodies[key] || '';
        if (key === 'total') {
            renderFirDonut(dialogCopy.querySelector('[data-kpi-fir-chart]'), result.firStatusBreakdown, result.totalFirs, filter.totalYear === 'all' ? 'All years' : filter.totalYear);
            renderFirBarChart(dialogCopy.querySelector('[data-kpi-fir-bar-chart]'), filter);
        }
        if (key === 'active') {
            renderFirDonut(dialogCopy.querySelector('[data-kpi-active-pie-chart]'), activeStageBreakdown(result.activeProceedingRecords), result.activeProceedings, filter.activeYear === 'all' ? 'All years' : filter.activeYear, 'Trial stage');
            renderActiveBarChart(dialogCopy.querySelector('[data-kpi-active-bar-chart]'), filter);
        }
        if (key === 'today') renderTodayHearingDialog(result);
        if (key === 'overdue') renderOverdueHearingDialog(result);
        dialog.querySelectorAll('[data-filter-group]').forEach(label => { label.hidden = label.dataset.filterGroup !== key; });
        dialog.showModal();
        (['total', 'active'].includes(key) && stations.length > 1 ? selectors.station : dialog.querySelector('[data-filter-group]:not([hidden]) select') || dialog.querySelector('[data-kpi-close]')).focus();
    };
    dialog.addEventListener('change', event => { if (event.target.matches('[data-kpi-filter]')) { savePrefs(); render(); } });
    chartSwitch.addEventListener('click', event => {
        const button = event.target.closest('[data-kpi-chart-mode]');
        if (!button) return;
        const mode = button.dataset.kpiChartMode;
        const pieSelector = activeDialogKey === 'active' ? '[data-kpi-active-pie-chart]' : '[data-kpi-fir-chart]';
        const barSelector = activeDialogKey === 'active' ? '[data-kpi-active-bar-chart]' : '[data-kpi-fir-bar-chart]';
        dialogCopy.querySelector(pieSelector).hidden = mode !== 'pie';
        dialogCopy.querySelector(barSelector).hidden = mode !== 'bar';
        chartSwitch.querySelectorAll('[data-kpi-chart-mode]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        const activeChart = dialogCopy.querySelector(mode === 'pie' ? pieSelector : barSelector);
        activeChart.classList.remove('dashboard-kpi-chart-entering');
        void activeChart.offsetWidth;
        activeChart.classList.add('dashboard-kpi-chart-entering');
        window.setTimeout(() => activeChart.classList.remove('dashboard-kpi-chart-entering'), 180);
    });
    root.addEventListener('click', event => {
        const card = event.target.closest('[data-kpi-card]');
        if (card) showDialog(card.dataset.kpiCard, card);
    });
    root.addEventListener('keydown', event => { if (['Enter', ' '].includes(event.key) && event.target.matches('[data-kpi-card]')) { event.preventDefault(); showDialog(event.target.dataset.kpiCard, event.target); } });
    dialog?.querySelector('[data-kpi-close]')?.addEventListener('click', () => dialog.close());
    dialog?.addEventListener('click', event => {
        const firButton = event.target.closest('[data-kpi-hearing-case]');
        if (!firButton) return;
        const recordsForDialog = activeDialogKey === 'today'
            ? activeResult?.todayHearings?.records
            : activeDialogKey === 'overdue' ? activeResult?.overdueHearings?.records : null;
        const caseItem = recordsForDialog?.[Number(firButton.dataset.kpiHearingIndex)];
        if (caseItem && typeof window.openNotificationDateDialog === 'function') {
            void window.openNotificationDateDialog(caseItem);
        }
    });
    dialog?.addEventListener('close', () => { hideDialogDonutTooltip(); dialogOrigin?.focus(); });
    dialog?.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    window.addEventListener('dashboardKpiLoading', renderLoading);
    window.addEventListener('dashboardKpiData', event => {
        records = Array.isArray(event.detail?.records) ? event.detail.records : [];
        stations = Array.isArray(event.detail?.stations) ? event.detail.stations : [];
        role = event.detail?.role || '';
        preferenceKey = `casetrack-dashboard-kpi-filters:${event.detail?.uid || 'guest'}`;
        ready = true; failed = false; rebuildFilters(); render();
    });
    window.addEventListener('dashboardKpiError', () => {
        failed = true; ready = false;
        root.querySelectorAll('[data-kpi-value]').forEach(el => el.textContent = '—');
    });
    window.addEventListener('dashboardKpiSignedOut', () => { records = []; stations = []; role = ''; renderLoading(); });
}
