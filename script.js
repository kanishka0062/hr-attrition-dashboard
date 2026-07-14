let rawData = [];
let filteredData = [];

// Configuration
const COLORS = {
    primary: '#004d4d',
    accent: '#ff5a5f',
    neutral: '#e0e0e0',
    grid: '#f0f0f0'
};

const PLOT_LAYOUT_DEFAULTS = {
    font: { family: 'Segoe UI, sans-serif' },
    margin: { t: 20, b: 40, l: 60, r: 20 },
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: 'rgba(0,0,0,0)',
    yaxis: { gridcolor: COLORS.grid, zeroline: false },
    xaxis: { gridcolor: COLORS.grid, zeroline: false }
};

// Load Data
window.addEventListener('DOMContentLoaded', () => {
    Papa.parse('hr.csv', {
        download: true,
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: function(results) {
            rawData = results.data;
            initDashboard();
            document.getElementById('loading').style.display = 'none';
        },
        error: function(err) {
            console.error("Error parsing CSV:", err);
            document.getElementById('loading').innerText = "Error loading data. Please ensure hr.csv is in the root directory.";
        }
    });
});

function initDashboard() {
    populateFilters();
    setupEventListeners();
    updateDashboard();
}

function populateFilters() {
    const depts = [...new Set(rawData.map(d => d.Department))].sort();
    const roles = [...new Set(rawData.map(d => d.JobRole))].sort();

    const deptSelect = document.getElementById('dept-filter');
    const roleSelect = document.getElementById('role-filter');

    depts.forEach(dept => {
        const opt = document.createElement('option');
        opt.value = dept;
        opt.innerText = dept;
        deptSelect.appendChild(opt);
    });

    roles.forEach(role => {
        const opt = document.createElement('option');
        opt.value = role;
        opt.innerText = role;
        roleSelect.appendChild(opt);
    });
}

function setupEventListeners() {
    document.getElementById('dept-filter').addEventListener('change', updateDashboard);
    document.getElementById('role-filter').addEventListener('change', updateDashboard);
    document.getElementById('reset-filters').addEventListener('click', () => {
        document.getElementById('dept-filter').value = 'All';
        document.getElementById('role-filter').value = 'All';
        // Reset multi-selects
        Array.from(document.querySelectorAll('select option')).forEach(opt => {
            opt.selected = opt.value === 'All';
        });
        updateDashboard();
    });
}

function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    
    document.getElementById(tabId).classList.add('active');
    event.currentTarget.classList.add('active');
    
    // Trigger plotly resize for charts in newly visible tab
    window.dispatchEvent(new Event('resize'));
}

function updateDashboard() {
    applyFilters();
    renderKPIs();
    renderOverviewCharts();
    renderDriverCharts();
    renderRoleRiskCharts();
}

function applyFilters() {
    const selectedDepts = Array.from(document.getElementById('dept-filter').selectedOptions).map(o => o.value);
    const selectedRoles = Array.from(document.getElementById('role-filter').selectedOptions).map(o => o.value);

    filteredData = rawData.filter(d => {
        const deptMatch = selectedDepts.includes('All') || selectedDepts.includes(d.Department);
        const roleMatch = selectedRoles.includes('All') || selectedRoles.includes(d.JobRole);
        return deptMatch && roleMatch;
    });
}

function computeAttritionRate(data) {
    if (data.length === 0) return 0;
    const attritionCount = data.filter(d => d.Attrition === 'Yes').length;
    return (attritionCount / data.length) * 100;
}

function renderKPIs() {
    const rate = computeAttritionRate(filteredData);
    document.getElementById('attrition-rate-kpi').innerText = rate.toFixed(1) + '%';
    document.getElementById('total-employees-kpi').innerText = filteredData.length.toLocaleString();
}

function renderOverviewCharts() {
    // Attrition by Department
    const depts = [...new Set(filteredData.map(d => d.Department))];
    const deptRates = depts.map(dept => {
        const deptData = filteredData.filter(d => d.Department === dept);
        return computeAttritionRate(deptData);
    });

    const data = [{
        x: depts,
        y: deptRates,
        type: 'bar',
        marker: { color: COLORS.primary }
    }];

    const layout = {
        ...PLOT_LAYOUT_DEFAULTS,
        xaxis: { title: 'Department' },
        yaxis: { title: 'Attrition Rate (%)', range: [0, Math.max(...deptRates, 10) + 5] }
    };

    Plotly.newPlot('dept-attrition-chart', data, layout, {responsive: true});
}

function renderDriverCharts() {
    // 1. Overtime
    const otGroups = ['Yes', 'No'];
    const otRates = otGroups.map(ot => {
        const groupData = filteredData.filter(d => d.OverTime === ot);
        return computeAttritionRate(groupData);
    });

    Plotly.newPlot('overtime-chart', [{
        x: otGroups,
        y: otRates,
        type: 'bar',
        marker: { color: otRates.map(r => r > 20 ? COLORS.accent : COLORS.primary) }
    }], {
        ...PLOT_LAYOUT_DEFAULTS,
        xaxis: { title: 'Overtime' },
        yaxis: { title: 'Rate (%)' }
    }, {responsive: true});

    // 2. Tenure Buckets
    const tenureData = filteredData.map(d => {
        if (d.YearsAtCompany <= 2) return '0-2 yrs';
        if (d.YearsAtCompany <= 5) return '3-5 yrs';
        return '6+ yrs';
    });
    const tenureGroups = ['0-2 yrs', '3-5 yrs', '6+ yrs'];
    const tenureRates = tenureGroups.map(g => {
        const groupData = filteredData.filter((d, i) => tenureData[i] === g);
        return computeAttritionRate(groupData);
    });

    Plotly.newPlot('tenure-chart', [{
        x: tenureGroups,
        y: tenureRates,
        type: 'bar',
        marker: { color: COLORS.primary }
    }], {
        ...PLOT_LAYOUT_DEFAULTS,
        xaxis: { title: 'Tenure' },
        yaxis: { title: 'Rate (%)' }
    }, {responsive: true});

    // 3. Job Satisfaction
    const satGroups = [1, 2, 3, 4];
    const satRates = satGroups.map(s => {
        const groupData = filteredData.filter(d => d.JobSatisfaction === s);
        return computeAttritionRate(groupData);
    });

    Plotly.newPlot('satisfaction-chart', [{
        x: satGroups.map(s => 'Level ' + s),
        y: satRates,
        type: 'bar',
        marker: { color: COLORS.primary }
    }], {
        ...PLOT_LAYOUT_DEFAULTS,
        xaxis: { title: 'Satisfaction Level' },
        yaxis: { title: 'Rate (%)' }
    }, {responsive: true});
}

function renderRoleRiskCharts() {
    const roles = [...new Set(filteredData.map(d => d.JobRole))];
    const roleStats = roles.map(role => {
        const roleData = filteredData.filter(d => d.JobRole === role);
        return {
            role: role,
            rate: computeAttritionRate(roleData)
        };
    }).sort((a, b) => a.rate - b.rate); // Sort for horizontal bar (descending will be top)

    const colors = roleStats.map((s, i) => 
        (i >= roleStats.length - 2) ? COLORS.accent : COLORS.primary
    );

    const data = [{
        y: roleStats.map(s => s.role),
        x: roleStats.map(s => s.rate),
        type: 'bar',
        orientation: 'h',
        marker: { color: colors },
        text: roleStats.map(s => s.rate.toFixed(1) + '%'),
        textposition: 'auto',
    }];

    const layout = {
        ...PLOT_LAYOUT_DEFAULTS,
        margin: { t: 20, b: 40, l: 180, r: 40 },
        xaxis: { title: 'Attrition Rate (%)' },
        yaxis: { title: '' }
    };

    Plotly.newPlot('role-risk-chart', data, layout, {responsive: true});
}
