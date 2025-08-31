/**
 * main.js
 * * Core application logic for the Environmental Dashboard.
 * Handles tab switching, content loading, and dynamic rendering of data and charts.
 * * Refactored for modularity and maintainability.
 */

// ===================================================================================
// CHART MANAGER
// Manages the lifecycle of Chart.js instances to prevent memory leaks.
// ===================================================================================
const chartManager = {
    instances: {},

    // Creates a new chart or updates an existing one
    create(id, config) {
        const ctx = document.getElementById(id)?.getContext('2d');
        if (!ctx) {
            console.error(`Canvas element with id "${id}" not found.`);
            return;
        }
        // Destroy existing chart on this canvas before creating a new one
        this.destroy(id);
        this.instances[id] = new Chart(ctx, config);
    },

    // Destroys a specific chart instance
    destroy(id) {
        if (this.instances[id]) {
            this.instances[id].destroy();
            delete this.instances[id];
        }
    },

    // Destroys all currently managed chart instances
    destroyAll() {
        Object.keys(this.instances).forEach(id => this.destroy(id));
    }
};


// ===================================================================================
// COMPONENT RENDERERS
// Smaller functions responsible for rendering specific parts of a tab.
// ===================================================================================

// --- Real-Time Tab Components ---
const renderRealTimeKPIs = () => {
    document.getElementById('kpi-high').innerHTML = `
        <p class="text-sm text-gray-500">All-Time High</p>
        <div class="flex items-center gap-2">
            <p class="text-4xl font-bold font-heading text-dark-gray">${realTimeData.allTimeHigh}</p>
            <i data-feather="arrow-up-circle" class="text-green-500 w-6 h-6"></i>
        </div>`;
    document.getElementById('kpi-low').innerHTML = `
        <p class="text-sm text-gray-500">All-Time Low</p>
        <div class="flex items-center gap-2">
            <p class="text-4xl font-bold font-heading text-dark-gray">${realTimeData.allTimeLow}</p>
            <i data-feather="arrow-down-circle" class="text-red-500 w-6 h-6"></i>
        </div>`;
    document.getElementById('kpi-cumulative').innerHTML = `
        <p class="text-sm text-gray-500">Real-Time Cumulative</p>
        <p class="text-4xl font-bold font-heading" style="color: var(--color-primary-accent);">${realTimeData.cumulative.toLocaleString()}</p>
        <p class="text-xs text-gray-400 mt-1">Updated just now</p>`;
};

const renderRealTimeFeed = () => {
    const liveFeedContainer = document.getElementById('live-feed');
    liveFeedContainer.innerHTML = realTimeData.liveFeed.map(item => `
        <div class="flex items-center justify-between text-sm p-2 rounded-md hover:bg-gray-50">
            <div class="flex items-center gap-2">
                <span class="w-2 h-2 rounded-full ${item.inputType === 'API' ? 'bg-blue-500' : 'bg-green-500'}"></span>
                <span>${item.value}</span>
            </div>
            <span class="text-gray-400 text-xs">${item.time.toLocaleTimeString()}</span>
        </div>
    `).join('');
};


const renderEmissionTable = () => {
    const tableBody = document.getElementById('emissions-table-body');
    tableBody.innerHTML = emissionData.activities.map(act => `
        <tr class="border-b hover:bg-gray-50">
            <td class="p-2">${act.name}</td>
            <td class="p-2">${act.category}</td>
            <td class="p-2">Scope ${act.scope}</td>
            <td class="p-2 font-semibold">${act.emissions.toLocaleString()}</td>
        </tr>
    `).join('');
};

// --- Reduction Tab Components ---
const renderProjectDetails = (project) => {
    const detailView = document.getElementById('project-detail-view');
    let methodologyCard = '';

    if (project.methodology === 'M1') {
        methodologyCard = `
            <h4 class="font-semibold text-gray-700 mb-3">Calculation Methodology (M1)</h4>
            <div class="grid grid-cols-3 gap-4 text-center">
                <div><p class="text-xs text-gray-500">Baseline (BE)</p><p class="text-xl font-bold">${project.data.BE}</p></div>
                <div><p class="text-xs text-gray-500">Project (PE)</p><p class="text-xl font-bold">${project.data.PE}</p></div>
                <div><p class="text-xs text-gray-500">Leakage (LE)</p><p class="text-xl font-bold">${project.data.LE}</p></div>
            </div>`;
    } else { // Methodology M2
        methodologyCard = `
            <h4 class="font-semibold text-gray-700 mb-2">Calculation Methodology (M2)</h4>
            <div class="bg-gray-100 p-3 rounded-md text-center font-mono text-sm mb-3">${project.data.formula}</div>
            <div class="text-xs space-y-1">
                ${project.data.variables.map(v => `<p><strong class="font-mono">${v.name}:</strong> ${v.value} (${v.desc})</p>`).join('')}
            </div>`;
    }

    detailView.innerHTML = `
        <h3 class="font-heading text-xl font-bold">${project.projectName}</h3>
        <p class="text-sm text-gray-500 mb-4">Category: ${project.category} | Scope: ${project.scope}</p>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="border p-4 rounded-lg">${methodologyCard}</div>
            <div class="border p-4 rounded-lg">
                 <h4 class="font-semibold text-gray-700 mb-3">Net Reduction Trend</h4>
                 <canvas id="reductionTrendChart"></canvas>
            </div>
        </div>`;

    chartManager.create('reductionTrendChart', {
        type: 'line',
        data: {
            labels: project.trend.map(d => d.date),
            datasets: [{
                data: project.trend.map(d => d.value),
                borderColor: 'var(--color-secondary-accent-1)',
                backgroundColor: 'rgba(0, 162, 122, 0.1)',
                fill: true,
                tension: 0.1
            }]
        },
        options: {
            responsive: true,
            scales: { x: { type: 'time', time: { unit: 'month' } } },
            plugins: { legend: { display: false } }
        }
    });
    feather.replace();
};





// ===================================================================================
// TAB RENDERERS
// High-level functions to orchestrate the rendering of each tab.
// ===================================================================================

const setupRealTimeTab = () => {
    renderRealTimeKPIs();
    renderRealTimeFeed();
    
    const gradient = document.getElementById('cumulativeTrendChart').getContext('2d').createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(0, 209, 178, 0.5)');
    gradient.addColorStop(1, 'rgba(0, 209, 178, 0)');

    chartManager.create('cumulativeTrendChart', {
        type: 'line',
        data: {
            labels: realTimeData.trend.map(d => d.time),
            datasets: [{
                data: realTimeData.trend.map(d => d.value),
                borderColor: 'var(--color-primary-accent)',
                backgroundColor: gradient,
                fill: true,
                pointRadius: 0,
                tension: 0.4
            }]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { x: { type: 'time', time: { unit: 'hour' } } }, plugins: { legend: { display: false } } }
    });

    chartManager.create('rangeChart', {
        type: 'line',
        data: {
            labels: realTimeData.trend.slice(-30).map(d => d.time),
            datasets: [
                { data: realTimeData.trend.slice(-30).map(d => d.high), borderColor: 'rgba(239, 68, 68, 0.7)', pointRadius: 0 },
                { data: realTimeData.trend.slice(-30).map(d => d.low), borderColor: 'rgba(34, 197, 94, 0.7)', backgroundColor: 'rgba(229, 231, 235, 0.5)', fill: '-1', pointRadius: 0 }
            ]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { x: { type: 'time', time: { unit: 'minute' } } }, plugins: { legend: { display: false } } }
    });
};

// ==================================================================================
// EMISSIONS TAB COMPONENTS  
// ==================================================================================

// Setup Emissions Tab
const setupEmissionsTab = () => {
    renderEmissionKPIs();
    renderEmissionsChart();
    renderEmissionsTrendChart();
    renderEmissionActivities();
    setupEmissionInteractions();
};

// Render Emission KPIs
const renderEmissionKPIs = () => {
    const { totalEmissions, byScope } = emissionData;
    
    // Check if elements exist before updating
    const totalEmissionsEl = document.getElementById('total-emissions-kpi');
    if (totalEmissionsEl) {
        const valueEl = totalEmissionsEl.querySelector('.emission-value .value-main');
        const trendEl = totalEmissionsEl.querySelector('.trend-indicator span:last-child');
        if (valueEl) valueEl.textContent = totalEmissions.value.toLocaleString();
        if (trendEl) trendEl.textContent = `${totalEmissions.change}% increase`;
    }
    
    // Update floating header if exists
    const headerEmissions = document.getElementById('total-emissions-header');
    const headerChange = document.getElementById('emission-change');
    if (headerEmissions) headerEmissions.textContent = (totalEmissions.value / 1000).toFixed(1) + 'K';
    if (headerChange) headerChange.textContent = `+${totalEmissions.change}%`;
    
    // Update scope cards
    const updateScopeCard = (id, value, percentage) => {
        const card = document.getElementById(id);
        if (card) {
            const valueEl = card.querySelector('.scope-value');
            const percentEl = card.querySelector('.scope-percentage');
            if (valueEl) valueEl.textContent = value.toLocaleString();
            if (percentEl) percentEl.textContent = `${percentage.toFixed(1)}%`;
        }
    };
    
    const total = totalEmissions.value;
    updateScopeCard('scope1-emissions-kpi', byScope.scope1, (byScope.scope1 / total) * 100);
    updateScopeCard('scope2-emissions-kpi', byScope.scope2, (byScope.scope2 / total) * 100);
    updateScopeCard('scope3-emissions-kpi', byScope.scope3, (byScope.scope3 / total) * 100);
};

// Render Emissions Distribution Chart
const renderEmissionsChart = () => {
    const chartElement = document.getElementById('emissionsDistributionChart');
    if (!chartElement) {
        console.warn('emissionsDistributionChart element not found');
        return;
    }
    
    const { byScope } = emissionData;
    
    chartManager.create('emissionsDistributionChart', {
        type: 'doughnut',
        data: {
            labels: ['Scope 1: Direct', 'Scope 2: Indirect', 'Scope 3: Value Chain'],
            datasets: [{
                data: [byScope.scope1, byScope.scope2, byScope.scope3],
                backgroundColor: [
                    'rgba(245, 158, 11, 0.8)',
                    'rgba(59, 130, 246, 0.8)',
                    'rgba(139, 92, 246, 0.8)'
                ],
                borderColor: [
                    '#f59e0b',
                    '#3b82f6',
                    '#8b5cf6'
                ],
                borderWidth: 3,
                hoverOffset: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const percentage = ((context.raw / emissionData.totalEmissions.value) * 100).toFixed(1);
                            return `${context.label}: ${context.raw.toLocaleString()} tCO₂e (${percentage}%)`;
                        }
                    }
                }
            },
            animation: {
                animateRotate: true,
                duration: 2000
            }
        }
    });
};

// Render Emissions Trend Chart
const renderEmissionsTrendChart = () => {
    const chartElement = document.getElementById('emissionsTrendChart');
    if (!chartElement) {
        console.warn('emissionsTrendChart element not found');
        return;
    }
    
    // Generate mock trend data
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    const trendData = months.map((month, i) => ({
        month,
        scope1: 42000 + (Math.random() * 6000),
        scope2: 58000 + (Math.random() * 8000),
        scope3: 19000 + (Math.random() * 4000)
    }));
    
    chartManager.create('emissionsTrendChart', {
        type: 'line',
        data: {
            labels: months,
            datasets: [
                {
                    label: 'Scope 1',
                    data: trendData.map(d => d.scope1),
                    borderColor: '#f59e0b',
                    backgroundColor: 'rgba(245, 158, 11, 0.1)',
                    borderWidth: 3,
                    tension: 0.4,
                    fill: false
                },
                {
                    label: 'Scope 2',
                    data: trendData.map(d => d.scope2),
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    borderWidth: 3,
                    tension: 0.4,
                    fill: false
                },
                {
                    label: 'Scope 3',
                    data: trendData.map(d => d.scope3),
                    borderColor: '#8b5cf6',
                    backgroundColor: 'rgba(139, 92, 246, 0.1)',
                    borderWidth: 3,
                    tension: 0.4,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(0, 0, 0, 0.05)'
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            },
            animation: {
                duration: 2000,
                easing: 'easeInOutQuart'
            }
        }
    });
};

// Render Emission Activities
const renderEmissionActivities = () => {
    const container = document.getElementById('emissions-activities-grid');
    if (!container) {
        console.warn('emissions-activities-grid element not found');
        return;
    }
    
    const getScopeIcon = (scope) => {
        const icons = { 1: 'zap', 2: 'flash', 3: 'truck' };
        return icons[scope] || 'activity';
    };
    
    container.innerHTML = emissionData.activities.map((activity, index) => `
        <div class="activity-card" data-scope="${activity.scope}" style="animation-delay: ${index * 0.1}s">
            <div class="activity-content">
                <div class="activity-header">
                    <div class="activity-icon scope-${activity.scope}-bg">
                        <i data-feather="${getScopeIcon(activity.scope)}" class="w-4 h-4"></i>
                    </div>
                    <div class="activity-info">
                        <div class="activity-name">${activity.name}</div>
                        <div class="activity-category">${activity.category}</div>
                    </div>
                    <div class="activity-scope">
                        <span class="scope-badge scope-${activity.scope}">Scope ${activity.scope}</span>
                    </div>
                </div>
                <div class="activity-details">
                    <div class="activity-emissions">
                        <span class="emissions-value">${activity.emissions.toLocaleString()}</span>
                        <span class="emissions-unit">tCO₂e</span>
                    </div>
                    <div class="activity-meta">
                        <div class="meta-item">
                            <i data-feather="map-pin" class="w-3 h-3"></i>
                            <span>${activity.location}</span>
                        </div>
                        <div class="meta-item">
                            <i data-feather="users" class="w-3 h-3"></i>
                            <span>${activity.department}</span>
                        </div>
                    </div>
                </div>
            </div>
            <div class="activity-progress">
                <div class="progress-bar">
                    <div class="progress-fill scope-${activity.scope}-bg" style="width: ${Math.min((activity.emissions / 70000) * 100, 100)}%"></div>
                </div>
            </div>
        </div>
    `).join('');
    
    // Re-initialize feather icons
    setTimeout(() => feather.replace(), 100);
};

// Setup Emission Interactions
const setupEmissionInteractions = () => {
    // View selector for distribution chart
    const viewButtons = document.querySelectorAll('.view-btn');
    viewButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelector('.view-btn.active')?.classList.remove('active');
            e.target.classList.add('active');
            
            const view = e.target.dataset.view;
            updateChartView(view);
        });
    });
    
    // Filter buttons for activities
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelector('.filter-btn.active')?.classList.remove('active');
            e.target.classList.add('active');
            
            const filter = e.target.dataset.filter;
            filterActivities(filter);
        });
    });
    
    // Trend period buttons
    const trendButtons = document.querySelectorAll('.trend-btn');
    trendButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelector('.trend-btn.active')?.classList.remove('active');
            e.target.classList.add('active');
            
            const period = e.target.dataset.period;
            updateTrendPeriod(period);
        });
    });
};

// Update chart view
const updateChartView = (view) => {
    const chart = chartManager.instances.emissionsDistributionChart;
    if (chart) {
        if (view === 'bar') {
            chart.config.type = 'bar';
        } else {
            chart.config.type = 'doughnut';
        }
        chart.update();
    }
};

// Filter activities
const filterActivities = (filter) => {
    const activities = document.querySelectorAll('.activity-card');
    activities.forEach(card => {
        if (filter === 'all') {
            card.style.display = 'block';
        } else {
            const scope = card.dataset.scope;
            card.style.display = filter === `scope${scope}` ? 'block' : 'none';
        }
    });
};

// Update trend period
const updateTrendPeriod = (period) => {
    renderEmissionsTrendChart();
};




const setupReductionTab = () => {
    document.getElementById('total-reduction').textContent = `${reductionData.reduce((sum, p) => sum + p.data.netReduction, 0).toLocaleString()} tCO₂e`;
    document.getElementById('project-list').innerHTML = reductionData.map(p => `
        <div data-project-id="${p.id}" class="project-item cursor-pointer p-3 rounded-lg border border-transparent hover:bg-teal-50 hover:border-teal-200">
            <p class="font-semibold">${p.projectName}</p><p class="text-sm text-green-700">${p.data.netReduction.toLocaleString()} tCO₂e reduction</p>
        </div>
    `).join('');

    document.querySelectorAll('.project-item').forEach(item => {
        item.addEventListener('click', () => {
            document.querySelectorAll('.project-item').forEach(i => i.classList.remove('bg-teal-100', 'border-teal-300'));
            item.classList.add('bg-teal-100', 'border-teal-300');
            renderProjectDetails(reductionData.find(p => p.id === item.dataset.projectId));
        });
    });
};

// ==================================================================================
// DECARBONIZATION TAB COMPONENTS  
// ==================================================================================

// Setup Decarbonization Tab
const setupDecarbonizationTab = () => {
    renderDecarbonizationKPIs();
    renderDecarbonizationChart();
    setupDecarbonizationInteractions();
    initializeProgressGauge();
    startAIInsights();
    setupScenarioModeler();
};

// Render Decarbonization KPIs
const renderDecarbonizationKPIs = () => {
    const { target, trajectory, latestCumulativeEmissions } = decarbonizationData;
    
    // Update target reduction percentage
    const targetReductionEl = document.getElementById('target-reduction');
    if (targetReductionEl) {
        animateCounter(targetReductionEl, 0, target.requiredReduction, 2000, '%');
    }
    
    // Update progress gauge
    updateProgressGauge();
    
    // Update AI predictions
    updateAIPredictions();
};

// Enhanced Decarbonization Chart with Futuristic Design
const renderDecarbonizationChart = () => {
    const canvas = document.getElementById('decarbonizationChart');
    if (!canvas) return;
    
    const { trajectory } = decarbonizationData;
    
    chartManager.create('decarbonizationChart', {
        type: 'line',
        data: {
            labels: trajectory.map(d => d.year),
            datasets: [
                {
                    label: 'Actual Emissions',
                    data: trajectory.map(d => d.actual),
                    borderColor: '#00d1b2',
                    backgroundColor: 'rgba(0, 209, 178, 0.1)',
                    borderWidth: 4,
                    tension: 0.4,
                    fill: true,
                    pointBackgroundColor: '#00d1b2',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 3,
                    pointRadius: 6,
                    pointHoverRadius: 8,
                    pointHoverBorderWidth: 4
                },
                {
                    label: 'Target Trajectory',
                    data: trajectory.map(d => d.target),
                    borderColor: '#ffffff',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    borderWidth: 2,
                    borderDash: [8, 4],
                    tension: 0.3,
                    fill: false,
                    pointRadius: 0,
                    pointHoverRadius: 6
                },
                {
                    label: 'AI Prediction',
                    data: trajectory.map((d, i) => {
                        if (d.actual) return null;
                        // Generate AI prediction curve
                        const currentIndex = trajectory.findIndex(t => t.actual === null);
                        if (i < currentIndex) return null;
                        
                        const startValue = trajectory[currentIndex - 1]?.actual || trajectory[currentIndex - 1]?.target;
                        const endValue = trajectory[trajectory.length - 1].target;
                        const progress = (i - currentIndex) / (trajectory.length - 1 - currentIndex);
                        
                        return startValue - (startValue - endValue) * Math.pow(progress, 0.8);
                    }),
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    borderWidth: 3,
                    tension: 0.4,
                    fill: false,
                    pointBackgroundColor: '#10b981',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        color: '#ffffff',
                        font: { size: 12, weight: 500 },
                        usePointStyle: true,
                        padding: 20
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    titleColor: '#ffffff',
                    bodyColor: '#ffffff',
                    borderColor: '#00d1b2',
                    borderWidth: 1,
                    cornerRadius: 12,
                    displayColors: true
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)',
                        drawBorder: false
                    },
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.7)',
                        font: { size: 11 },
                        callback: function(value) {
                            return (value / 1000).toFixed(0) + 'K';
                        }
                    },
                    title: {
                        display: true,
                        text: 'Emissions (tCO₂e)',
                        color: 'rgba(255, 255, 255, 0.8)',
                        font: { size: 12, weight: 600 }
                    }
                },
                x: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)',
                        drawBorder: false
                    },
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.7)',
                        font: { size: 11 }
                    }
                }
            },
            animation: {
                duration: 2000,
                easing: 'easeInOutQuart'
            },
            interaction: {
                intersect: false,
                mode: 'index'
            }
        }
    });
};

// Update Progress Gauge
const updateProgressGauge = () => {
    const { target, latestCumulativeEmissions } = decarbonizationData;
    const totalReduction = target.baseYearEmissions - target.targetYearEmissions;
    const achievedReduction = target.baseYearEmissions - latestCumulativeEmissions;
    const progressPercentage = Math.min((achievedReduction / totalReduction) * 100, 100);
    
    // Update gauge percentage text
    const gaugePercentageEl = document.getElementById('gauge-percentage');
    if (gaugePercentageEl) {
        animateCounter(gaugePercentageEl, 0, progressPercentage, 2000, '%');
    }
    
    // Update SVG progress path
    const gaugeProgressPath = document.getElementById('gauge-progress-path');
    if (gaugeProgressPath) {
        const circumference = 251; // Approximate path length
        const offset = circumference - (progressPercentage / 100) * circumference;
        
        setTimeout(() => {
            gaugeProgressPath.style.strokeDashoffset = offset;
        }, 1000);
    }
};

// Update AI Predictions
const updateAIPredictions = () => {
    const { trajectory } = decarbonizationData;
    
    // Calculate projected net zero year based on current trend
    const actualData = trajectory.filter(d => d.actual !== null);
    if (actualData.length >= 2) {
        const recentData = actualData.slice(-2);
        const reductionRate = recentData[0].actual - recentData[1].actual;
        const remainingEmissions = recentData[1].actual - 90000; // Target is 90K
        const yearsToNetZero = remainingEmissions / reductionRate;
        const projectedYear = 2024 + yearsToNetZero;
        
        // Update prediction display
        const projectedYearEl = document.querySelector('.prediction-value');
        if (projectedYearEl) {
            projectedYearEl.textContent = Math.max(2025, projectedYear).toFixed(1);
        }
    }
};

// Setup Decarbonization Interactions
const setupDecarbonizationInteractions = () => {
    // Trajectory view controls
    document.querySelectorAll('.control-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelector('.control-btn.active')?.classList.remove('active');
            e.target.closest('.control-btn').classList.add('active');
            
            const view = e.target.closest('.control-btn').dataset.view;
            switchTrajectoryView(view);
        });
    });
    
    // Chart overlay controls
    document.querySelectorAll('.overlay-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const action = e.target.closest('.overlay-btn').dataset.action;
            handleChartAction(action);
        });
    });
    
    // Action buttons
    document.querySelectorAll('.action-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const actionCard = e.target.closest('.action-card');
            const actionTitle = actionCard.querySelector('.action-title').textContent;
            const btnType = e.target.classList.contains('primary') ? 'primary' : 'secondary';
            
            handleActionClick(actionTitle, btnType);
        });
    });
    
    // Analytics filters
    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.addEventListener('click', (e) => {
            const filterGroup = e.target.parentElement;
            filterGroup.querySelector('.active')?.classList.remove('active');
            e.target.classList.add('active');
            
            const period = e.target.dataset.period;
            updateAnalytics(period);
        });
    });
};

// Switch trajectory view
const switchTrajectoryView = (view) => {
    const chart = chartManager.instances.decarbonizationChart;
    if (!chart) return;
    
    switch (view) {
        case 'trajectory':
            // Show actual vs target
            chart.data.datasets[0].hidden = false;
            chart.data.datasets[1].hidden = false;
            chart.data.datasets[2].hidden = true;
            break;
        case 'scenario':
            // Show multiple scenarios
            chart.data.datasets[0].hidden = false;
            chart.data.datasets[1].hidden = false;
            chart.data.datasets[2].hidden = false;
            break;
        case 'forecast':
            // Show AI forecast only
            chart.data.datasets[0].hidden = true;
            chart.data.datasets[1].hidden = false;
            chart.data.datasets[2].hidden = false;
            break;
    }
    
    chart.update('active');
};

// Handle chart actions
const handleChartAction = (action) => {
    switch (action) {
        case 'fullscreen':
            const chartContainer = document.querySelector('.chart-container-advanced');
            toggleFullscreen(chartContainer);
            break;
        case 'download':
            downloadChart();
            break;
        case 'share':
            shareChart();
            break;
    }
};

// Handle action clicks
const handleActionClick = (actionTitle, buttonType) => {
    if (buttonType === 'primary') {
        showNotification(`Initiating: ${actionTitle}`, 'success');
        // Add implementation logic here
    } else {
        showNotification(`Viewing details for: ${actionTitle}`, 'info');
        // Show details modal or panel
    }
};

// Update analytics based on period
const updateAnalytics = (period) => {
    // Simulate different metrics based on period
    const metrics = {
        ytd: { reduction: 15.2, velocity: 5.8, efficiency: 94.7 },
        quarterly: { reduction: 4.1, velocity: 5.2, efficiency: 92.3 },
        monthly: { reduction: 1.3, velocity: 6.1, efficiency: 96.1 }
    };
    
    const data = metrics[period] || metrics.ytd;
    
    // Update analytic values
    const analyticCards = document.querySelectorAll('.analytic-card');
    analyticCards[0].querySelector('.analytic-value').textContent = `${data.reduction}%`;
    analyticCards[1].querySelector('.analytic-value').textContent = `${data.velocity}K`;
    analyticCards[2].querySelector('.analytic-value').textContent = `${data.efficiency}%`;
};

// Start AI insights
const startAIInsights = () => {
    // Rotate through different AI insights
    const insights = [
        { text: "Target achievable by 2029 with current trajectory", confidence: 95 },
        { text: "Recommend accelerating renewable energy adoption", confidence: 87 },
        { text: "Smart grid optimization could reduce emissions by 8%", confidence: 92 },
        { text: "Carbon capture technology showing 94% efficiency", confidence: 89 }
    ];
    
    let currentInsight = 0;
    
    setInterval(() => {
        const insightBubble = document.querySelector('.insight-bubble');
        const insightText = insightBubble.querySelector('.insight-text');
        const insightConfidence = insightBubble.querySelector('.insight-confidence');
        
        if (insightText && insightConfidence) {
            // Fade out
            insightBubble.style.opacity = '0';
            
            setTimeout(() => {
                // Update content
                insightText.textContent = insights[currentInsight].text;
                insightConfidence.textContent = `${insights[currentInsight].confidence}% confidence`;
                
                // Fade in
                insightBubble.style.opacity = '1';
                
                currentInsight = (currentInsight + 1) % insights.length;
            }, 500);
        }
    }, 8000); // Change every 8 seconds
};

// Setup Scenario Modeler
const setupScenarioModeler = () => {
    const sliders = document.querySelectorAll('.control-slider');
    
    sliders.forEach(slider => {
        slider.addEventListener('input', (e) => {
            const value = e.target.value;
            const valueDisplay = e.target.parentElement.querySelector('.slider-value');
            valueDisplay.textContent = `${value}%`;
            
            // Update scenario results in real-time
            updateScenarioResults();
        });
    });
    
    // Run simulation button
    const runBtn = document.getElementById('run-simulation');
    if (runBtn) {
        runBtn.addEventListener('click', () => {
            runScenarioSimulation();
        });
    }
};

// Update scenario results
const updateScenarioResults = () => {
    const renewableSlider = document.getElementById('renewable-slider');
    const efficiencySlider = document.getElementById('efficiency-slider');
    const captureSlider = document.getElementById('capture-slider');
    
    if (!renewableSlider || !efficiencySlider || !captureSlider) return;
    
    const renewable = parseInt(renewableSlider.value);
    const efficiency = parseInt(efficiencySlider.value);
    const capture = parseInt(captureSlider.value);
    
    // Calculate projected results based on slider values
    const baseYear = 2030;
    const impactFactor = (renewable * 0.4 + efficiency * 0.3 + capture * 0.6) / 100;
    const projectedYear = baseYear - (impactFactor * 2);
    const investment = 1.5 + (renewable + efficiency + capture) * 0.02;
    const successRate = Math.min(85 + impactFactor * 15, 99);
    
    // Update result displays
    const projectedYearEl = document.getElementById('projected-year');
    const investmentEl = document.getElementById('investment-required');
    const successEl = document.getElementById('success-probability');
    
    if (projectedYearEl) projectedYearEl.textContent = projectedYear.toFixed(1);
    if (investmentEl) investmentEl.textContent = `$${investment.toFixed(1)}B`;
    if (successEl) successEl.textContent = `${successRate.toFixed(1)}%`;
};

// Run scenario simulation
const runScenarioSimulation = () => {
    const btn = document.getElementById('run-simulation');
    const originalText = btn.innerHTML;
    
    // Show loading state
    btn.innerHTML = '<i data-feather="loader" class="w-4 h-4 animate-spin"></i><span>Running...</span>';
    btn.disabled = true;
    
    // Simulate processing time
    setTimeout(() => {
        updateScenarioResults();
        showNotification('Scenario simulation completed successfully!', 'success');
        
        // Reset button
        btn.innerHTML = originalText;
        btn.disabled = false;
        feather.replace();
    }, 3000);
};

// Initialize progress gauge
const initializeProgressGauge = () => {
    setTimeout(() => {
        updateProgressGauge();
    }, 1500);
};

// Utility functions
const downloadChart = () => {
    const chart = chartManager.instances.decarbonizationChart;
    if (chart) {
        const link = document.createElement('a');
        link.download = 'decarbonization-chart.png';
        link.href = chart.toBase64Image();
        link.click();
        showNotification('Chart downloaded successfully!', 'success');
    }
};

const shareChart = () => {
    if (navigator.share) {
        navigator.share({
            title: 'Decarbonization Trajectory',
            text: 'Check out our decarbonization progress!',
            url: window.location.href
        });
    } else {
        // Fallback: copy URL to clipboard
        navigator.clipboard.writeText(window.location.href).then(() => {
            showNotification('Chart link copied to clipboard!', 'success');
        });
    }
};

const toggleFullscreen = (element) => {
    if (document.fullscreenElement) {
        document.exitFullscreen();
    } else {
        element.requestFullscreen().catch(() => {
            // Fallback for browsers that don't support fullscreen
            element.style.position = 'fixed';
            element.style.top = '0';
            element.style.left = '0';
            element.style.width = '100vw';
            element.style.height = '100vh';
            element.style.zIndex = '9999';
            element.style.background = 'rgba(10, 10, 10, 0.98)';
        });
    }
};

const animateCounter = (element, start, end, duration, suffix = '') => {
    let startTime = null;
    
    const step = (currentTime) => {
        if (!startTime) startTime = currentTime;
        const progress = Math.min((currentTime - startTime) / duration, 1);
        const current = start + (end - start) * progress;
        element.textContent = Math.round(current) + suffix;
        
        if (progress < 1) {
            requestAnimationFrame(step);
        }
    };
    
    requestAnimationFrame(step);
};

// Enhanced notification system with futuristic styling
const showNotification = (message, type = 'info') => {
    const notification = document.createElement('div');
    notification.className = `notification-futuristic ${type}`;
    notification.innerHTML = `
        <div class="notification-content-futuristic">
            <div class="notification-icon">
                <i data-feather="${type === 'success' ? 'check-circle' : 'info'}" class="w-4 h-4"></i>
            </div>
            <span class="notification-text">${message}</span>
            <div class="notification-glow"></div>
        </div>
    `;
    
    // Add futuristic notification styles if not already present
    if (!document.getElementById('notification-futuristic-styles')) {
        const styles = document.createElement('style');
        styles.id = 'notification-futuristic-styles';
        styles.innerHTML = `
            .notification-futuristic {
                position: fixed;
                top: 20px;
                right: 20px;
                background: rgba(0, 0, 0, 0.9);
                backdrop-filter: blur(20px);
                border: 1px solid rgba(0, 209, 178, 0.3);
                border-radius: 12px;
                padding: 16px 20px;
                z-index: 1001;
                animation: slideInNotificationFuturistic 0.4s ease-out;
                box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
                position: relative;
                overflow: hidden;
            }
            .notification-futuristic.success {
                border-color: rgba(16, 185, 129, 0.4);
            }
            .notification-futuristic .notification-glow {
                position: absolute;
                top: 0;
                left: -100%;
                width: 100%;
                height: 100%;
                background: linear-gradient(90deg, transparent, rgba(0, 209, 178, 0.2), transparent);
                animation: notificationGlow 2s ease-in-out infinite;
            }
            .notification-content-futuristic {
                display: flex;
                align-items: center;
                gap: 12px;
                color: #ffffff;
                font-size: 14px;
                font-weight: 500;
                position: relative;
                z-index: 2;
            }
            .notification-icon {
                color: #00d1b2;
            }
            @keyframes slideInNotificationFuturistic {
                from { transform: translateX(100%) scale(0.8); opacity: 0; }
                to { transform: translateX(0) scale(1); opacity: 1; }
            }
            @keyframes notificationGlow {
                0% { left: -100%; }
                100% { left: 100%; }
            }
        `;
        document.head.appendChild(styles);
    }
    
    document.body.appendChild(notification);
    feather.replace();
    
    setTimeout(() => {
        notification.style.transform = 'translateX(100%) scale(0.8)';
        notification.style.opacity = '0';
        setTimeout(() => notification.remove(), 400);
    }, 4000);
};


// ===================================================================================
// CORE APPLICATION LOGIC
// ===================================================================================
const tabRouter = {
    '1_real_time': setupRealTimeTab,
    '2_emission': setupEmissionsTab,
    '3_reduction': setupReductionTab,
    '4_decarbonization': setupDecarbonizationTab,
};

const loadTabContent = async (tabId) => {
    try {
        const response = await fetch(`tabs/${tabId}.html`);
        if (!response.ok) throw new Error(`Failed to load tab content for ${tabId}`);
        
        document.getElementById('content-area').innerHTML = await response.text();
        chartManager.destroyAll(); // Clean up old charts
        
        // Execute the setup function for the loaded tab
        const setupFunction = tabRouter[tabId];
        if (setupFunction) {
            setupFunction();
        }
        
        feather.replace(); // Re-initialize icons
    } catch (error) {
        console.error('Error loading tab:', error);
        document.getElementById('content-area').innerHTML = `<p class="text-red-500">Error: Could not load dashboard tab.</p>`;
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const tabsContainer = document.getElementById('tabs');

    tabsContainer.addEventListener('click', (event) => {
        const tabButton = event.target.closest('.tab-btn');
        if (tabButton) {
            const tabId = tabButton.dataset.tab;
            
            // Update active state
            tabsContainer.querySelector('.active').classList.remove('active');
            tabButton.classList.add('active');
            
            loadTabContent(tabId);
        }
    });

    // Load the default tab
    loadTabContent('1_real_time');
});