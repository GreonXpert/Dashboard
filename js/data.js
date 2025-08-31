// Mock Data for the Environmental Dashboard

// Tab 1: Real-Time Data
const realTimeData = {
    allTimeHigh: 1598.7,
    allTimeLow: 12.3,
    cumulative: 87540.2,
    trend: Array.from({ length: 24 * 12 }, (_, i) => { // Data every 5 minutes for 24 hours
        const date = new Date(Date.now() - (24 * 12 - i) * 5 * 60 * 1000);
        const value = 86000 + i * 2.5 + Math.random() * 50 - 25;
        const high = value + Math.random() * 20;
        const low = value - Math.random() * 20;
        return { time: date, value: parseFloat(value.toFixed(2)), high: parseFloat(high.toFixed(2)), low: parseFloat(low.toFixed(2)) };
    }),
    liveFeed: [
        { time: new Date(Date.now() - 5000), value: 15.2, inputType: 'API' },
        { time: new Date(Date.now() - 25000), value: 21.8, inputType: 'Manual' },
        { time: new Date(Date.now() - 45000), value: 18.1, inputType: 'API' },
        { time: new Date(Date.now() - 65000), value: 25.0, inputType: 'API' },
        { time: new Date(Date.now() - 85000), value: 12.5, inputType: 'Manual' },
    ]
};

// Tab 2: Emission Data
const emissionData = {
    totalEmissions: {
        value: 125430, // tCO₂e
        change: 5.2 // % change
    },
    byScope: {
        scope1: 45200,
        scope2: 60100,
        scope3: 20130
    },
    activities: [
        { name: 'Fleet Vehicles', category: 'Mobile Combustion', scope: 1, emissions: 15200, location: 'New York', department: 'Logistics' },
        { name: 'Purchased Electricity', category: 'Energy', scope: 2, emissions: 60100, location: 'Global', department: 'Operations' },
        { name: 'Natural Gas Usage', category: 'Stationary Combustion', scope: 1, emissions: 30000, location: 'London', department: 'Facilities' },
        { name: 'Business Travel', category: 'Travel', scope: 3, emissions: 12000, location: 'Global', department: 'Sales' },
        { name: 'Waste Disposal', category: 'Waste', scope: 3, emissions: 8130, location: 'New York', department: 'Facilities' },
        { name: 'Data Center Power', category: 'Energy', scope: 2, emissions: 0, location: 'London', department: 'IT' }, // Example for multiple locations
    ]
};
// Enhanced emission data with more details
emissionData.monthlyTrends = [
    { month: 'Jan', scope1: 42000, scope2: 58000, scope3: 19000 },
    { month: 'Feb', scope1: 44000, scope2: 61000, scope3: 20000 },
    { month: 'Mar', scope1: 46000, scope2: 59000, scope3: 21000 },
    { month: 'Apr', scope1: 43000, scope2: 62000, scope3: 19500 },
    { month: 'May', scope1: 45200, scope2: 60100, scope3: 20130 },
    { month: 'Jun', scope1: 47000, scope2: 63000, scope3: 21500 }
];

emissionData.targets = {
    scope1Target: 40000,
    scope2Target: 55000,
    scope3Target: 18000
};


// Tab 3: Reduction Data
const reductionData = [
    {
        id: 'proj001',
        projectName: 'Solar Panel Installation',
        category: 'Renewable Energy',
        scope: 2,
        commissioningDate: '2023-01-15',
        methodology: 'M1', // Gauge-based
        data: {
            BE: 1500, // Baseline Emissions
            PE: 50,   // Project Emissions
            LE: 10,   // Leakage Emissions
            netReduction: 1440
        },
        summary: [
            { location: 'New York', netReduction: 800 },
            { location: 'London', netReduction: 640 },
        ],
        trend: [
            { date: '2023-03-31', value: 360 },
            { date: '2023-06-30', value: 720 },
            { date: '2023-09-30', value: 1080 },
            { date: '2023-12-31', value: 1440 },
        ]
    },
    {
        id: 'proj002',
        projectName: 'Fleet Electrification',
        category: 'Transport Efficiency',
        scope: 1,
        commissioningDate: '2022-06-01',
        methodology: 'M2', // Formula-based
        data: {
            formula: 'ER = (EF_baseline * D_baseline) - (EF_project * D_project)',
            variables: [
                { name: 'EF_baseline', value: '0.15 kgCO2e/km', desc: 'Baseline Emission Factor' },
                { name: 'D_baseline', value: '1,000,000 km', desc: 'Baseline Distance' },
                { name: 'EF_project', value: '0.05 kgCO2e/km', desc: 'Project Emission Factor' },
                { name: 'D_project', value: '1,000,000 km', desc: 'Project Distance' },
            ],
            netReduction: 2100
        },
        summary: [
            { location: 'New York', netReduction: 2100 }
        ],
        trend: [
            { date: '2022-12-31', value: 1050 },
            { date: '2023-12-31', value: 2100 },
        ]
    }
];

// Tab 4: Decarbonization Data
const decarbonizationData = {
    target: {
        type: 'Near-Term',
        method: 'Absolute Contraction',
        baseYear: 2020,
        targetYear: 2030,
        baseYearEmissions: 150000,
        targetYearEmissions: 90000,
        requiredReduction: 40 // %
    },
    trajectory: [
        { year: 2020, actual: 150000, target: 150000 },
        { year: 2021, actual: 145000, target: 144000 },
        { year: 2022, actual: 139000, target: 138000 },
        { year: 2023, actual: 132000, target: 132000 },
        { year: 2024, actual: 127500, target: 126000 },
        { year: 2025, actual: null, target: 120000 },
        { year: 2026, actual: null, target: 114000 },
        { year: 2027, actual: null, target: 108000 },
        { year: 2028, actual: null, target: 102000 },
        { year: 2029, actual: null, target: 96000 },
        { year: 2030, actual: null, target: 90000 },
    ],
    latestCumulativeEmissions: 127500, // As of end of 2024
};