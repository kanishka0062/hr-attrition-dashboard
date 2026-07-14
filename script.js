let rawData = [];
let filteredData = [];

// Configuration
const COLORS = {
    primary: '#0f172a',
    accent: '#0ea5e9',
    danger: '#ef4444',
    success: '#10b981',
    neutral: '#94a3b8',
    grid: '#f1f5f9',
    bg: 'rgba(0,0,0,0)'
};

const PLOT_LAYOUT_DEFAULTS = {
    font: { family: 'Inter, sans-serif', size: 12, color: '#64748b' },
    margin: { t: 10, b: 40, l: 50, r: 10 },
    paper_bgcolor: COLORS.bg,
    plot_bgcolor: COLORS.bg,
    yaxis: { 
        gridcolor: COLORS.grid, 
        zeroline: false,
        tickfont: { size: 11 }
    },
    xaxis: { 
        gridcolor: COLORS.grid, 
        zeroline: false,
        tickfont: { size: 11 }
    },
    hovermode: 'closest',
    showlegend: false
};

// Load Data
window.addEventListener('DOMContentLoaded', () => {
    // Use relative path but ensure it works on GH Pages
    const csvPath = 'hr.csv';
    
    Papa.parse(csvPath, {
        download: true,
        header: true,
        dynamicTyping: true,
        skipEmptyLines: 'greedy', // Better at skipping empty lines
        complete: function(results) {
            // Filter out any potential null or incomplete rows
            rawData = results.data.filter(row => row.Attrition !== undefined && row.Attrition !== null);
            
            console.log("CSV parsed successfully. Row count:", rawData.length);
            if (rawData.length === 0) {
                console.error("CSV is empty or could not be parsed correctly.");
                document.getElementById('loading-overlay').innerHTML = `<p style="color: var(--danger); padding: 20px;">Error: Dataset loaded but contains no valid records. Please check hr.csv format.</p>`;
                return;
            }
            
            initDashboard();
            setTimeout(() => {
                document.getElementById('loading-overlay').style.opacity = '0';
                setTimeout(() => {
                    document.getElementById('loading-overlay').style.display = 'none';
                }, 500);
            }, 800);
        },
        error: function(err) {
            console.error("Error parsing CSV:", err);
            document.getElementById('loading-overlay').innerHTML = `<p style="color: var(--danger)">Error loading data. Check console.</p>`;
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
        const selects = [document.getElementById('dept-filter'), document.getElementById('role-filter')];
        selects.forEach(select => {
            Array.from(select.options).forEach(opt => {
                opt.selected = opt.value === 'All';
            });
        });
        updateDashboard();
    });
}

function switchTab(tabId, element) {
    document.querySelectorAll('.content-section').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    
    document.getElementById(tabId).classList.add('active');
    element.classList.add('active');

    // Update Titles
    const titles = {
        'overview': ['Dashboard Overview', 'Summary of employee attrition and organizational health'],
        'drivers': ['Key Attrition Drivers', 'Analyzing factors influencing employee decisions to leave'],
        'role-risk': ['Role Risk Analysis', 'Identifying job roles with critical turnover probability']
    };
    
    document.getElementById('active-tab-title').innerText = titles[tabId][0];
    document.getElementById('active-tab-subtitle').innerText = titles[tabId][1];
    
    // Trigger plotly resize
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
    const avgTenure = filteredData.reduce((acc, curr) => acc + curr.YearsAtCompany, 0) / filteredData.length;
    
    document.getElementById('attrition-rate-kpi').innerText = rate.toFixed(1) + '%';
    document.getElementById('total-employees-kpi').innerText = filteredData.length.toLocaleString();
    document.getElementById('avg-tenure-kpi').innerText = avgTenure.toFixed(1);

    const kpiCard = document.querySelector('.kpi-card.warning');
    if (rate > 15) {
        kpiCard.classList.add('warning');
    } else {
        kpiCard.classList.remove('warning');
    }
}

function renderOverviewCharts() {
    const depts = [...new Set(filteredData.map(d => d.Department))];
    const deptRates = depts.map(dept => {
        const deptData = filteredData.filter(d => d.Department === dept);
        return computeAttritionRate(deptData);
    });

    const data = [{
        x: depts,
        y: deptRates,
        type: 'bar',
        marker: { 
            color: COLORS.accent,
            opacity: 0.8,
            line: { color: COLORS.accent, width: 1 }
        },
        hovertemplate: '<b>%{x}</b><br>Rate: %{y:.1f}%<extra></extra>'
    }];

    const layout = {
        ...PLOT_LAYOUT_DEFAULTS,
        xaxis: { ...PLOT_LAYOUT_DEFAULTS.xaxis, title: '' },
        yaxis: { ...PLOT_LAYOUT_DEFAULTS.yaxis, title: 'Rate (%)', range: [0, Math.max(...deptRates, 10) + 5] }
    };

    Plotly.newPlot('dept-attrition-chart', data, layout, {responsive: true, displayModeBar: false});
}

function renderDriverCharts() {
    // 1. Overtime
    const otGroups = ['Yes', 'No'];
    const otRates = otGroups.map(ot => computeAttritionRate(filteredData.filter(d => d.OverTime === ot)));

    Plotly.newPlot('overtime-chart', [{
        x: otGroups,
        y: otRates,
        type: 'bar',
        marker: { color: otRates.map(r => r > 20 ? COLORS.danger : COLORS.accent) },
        hovertemplate: 'Overtime: %{x}<br>Rate: %{y:.1f}%<extra></extra>'
    }], {
        ...PLOT_LAYOUT_DEFAULTS,
        yaxis: { ...PLOT_LAYOUT_DEFAULTS.yaxis, title: 'Rate (%)' }
    }, {responsive: true, displayModeBar: false});

    // 2. Tenure
    const tenureGroups = ['0-2 yrs', '3-5 yrs', '6+ yrs'];
    const tenureRates = tenureGroups.map(g => {
        const groupData = filteredData.filter(d => {
            if (g === '0-2 yrs') return d.YearsAtCompany <= 2;
            if (g === '3-5 yrs') return d.YearsAtCompany > 2 && d.YearsAtCompany <= 5;
            return d.YearsAtCompany > 5;
        });
        return computeAttritionRate(groupData);
    });

    Plotly.newPlot('tenure-chart', [{
        x: tenureGroups,
        y: tenureRates,
        type: 'bar',
        marker: { color: COLORS.accent },
        hovertemplate: 'Tenure: %{x}<br>Rate: %{y:.1f}%<extra></extra>'
    }], {
        ...PLOT_LAYOUT_DEFAULTS,
        yaxis: { ...PLOT_LAYOUT_DEFAULTS.yaxis, title: 'Rate (%)' }
    }, {responsive: true, displayModeBar: false});

    // 3. Satisfaction
    const satGroups = [1, 2, 3, 4];
    const satRates = satGroups.map(s => computeAttritionRate(filteredData.filter(d => d.JobSatisfaction === s)));

    Plotly.newPlot('satisfaction-chart', [{
        x: satGroups.map(s => 'Level ' + s),
        y: satRates,
        type: 'bar',
        marker: { color: COLORS.accent },
        hovertemplate: 'Satisfaction: %{x}<br>Rate: %{y:.1f}%<extra></extra>'
    }], {
        ...PLOT_LAYOUT_DEFAULTS,
        yaxis: { ...PLOT_LAYOUT_DEFAULTS.yaxis, title: 'Rate (%)' }
    }, {responsive: true, displayModeBar: false});
}

function renderRoleRiskCharts() {
    const roles = [...new Set(filteredData.map(d => d.JobRole))];
    const roleStats = roles.map(role => ({
        role: role,
        rate: computeAttritionRate(filteredData.filter(d => d.JobRole === role))
    })).sort((a, b) => a.rate - b.rate);

    const data = [{
        y: roleStats.map(s => s.role),
        x: roleStats.map(s => s.rate),
        type: 'bar',
        orientation: 'h',
        marker: { 
            color: roleStats.map((s, i) => (i >= roleStats.length - 2) ? COLORS.danger : COLORS.primary),
            opacity: 0.9
        },
        text: roleStats.map(s => s.rate.toFixed(1) + '%'),
        textposition: 'outside',
        hovertemplate: '<b>%{y}</b><br>Attrition: %{x:.1f}%<extra></extra>'
    }];

    const layout = {
        ...PLOT_LAYOUT_DEFAULTS,
        margin: { t: 10, b: 40, l: 180, r: 60 },
        xaxis: { ...PLOT_LAYOUT_DEFAULTS.xaxis, title: 'Attrition Rate (%)' },
        yaxis: { ...PLOT_LAYOUT_DEFAULTS.yaxis, title: '' }
    };

    Plotly.newPlot('role-risk-chart', data, layout, {responsive: true, displayModeBar: false});
}
