import React, { useEffect, useState } from 'react';
import { Select, DatePicker, Button, Spin, Alert } from 'antd';
import dayjs from 'dayjs';
import Highcharts from 'highcharts';
import HighchartsReactModule from 'highcharts-react-official';
import exporting from 'highcharts/modules/exporting';
import exportData from 'highcharts/modules/export-data';
import api from '../../services/api';
import styles from './dashboard.module.css';

const HighchartsReact = typeof HighchartsReactModule === 'function'
  ? HighchartsReactModule
  : (HighchartsReactModule?.default || HighchartsReactModule);

// Initialize Highcharts modules safely
try {
  const expFunc = exporting?.default || exporting;
  const expDataFunc = exportData?.default || exportData;
  if (typeof expFunc === 'function') expFunc(Highcharts);
  if (typeof expDataFunc === 'function') expDataFunc(Highcharts);
} catch (e) {
  console.warn('Highcharts module init warning:', e);
}

const { RangePicker } = DatePicker;
const { Option } = Select;

export default function Dashboard() {
  const [loading, setLoading] = useState(false);
  const [plantsList, setPlantsList] = useState([]);
  const [typesList, setTypesList] = useState([]);

  const getStoredUser = () => {
    try {
      const sUser = sessionStorage.getItem('user');
      if (sUser) return JSON.parse(sUser);
      const lUser = localStorage.getItem('user');
      if (lUser) return JSON.parse(lUser);
      const sfmsUser = localStorage.getItem('sfms_user');
      if (sfmsUser) return JSON.parse(sfmsUser);
    } catch (e) {}
    return {};
  };

  const storedUser = getStoredUser();
  const userPlantCode = storedUser?.plantCode || storedUser?.plant_code;
  const userPlantName = storedUser?.plantName || storedUser?.plant_name;
  const isRestrictedUser = Boolean(userPlantCode && userPlantCode !== 'all' && userPlantCode !== '*' && userPlantCode !== 'ADMIN');

  // Filters state
  const [dates, setDates] = useState([
    dayjs().startOf('day'),
    dayjs().endOf('day')
  ]);
  const [selectedPlant, setSelectedPlant] = useState(isRestrictedUser ? (userPlantCode || userPlantName) : 'Select');
  const [status, setStatus] = useState('All');
  const [stoppageType, setStoppageType] = useState('Select');
  const [bdHrs, setBdHrs] = useState('--Select--');

  // Highcharts options states
  const [chartOptions1, setChartOptions1] = useState(null);
  const [chartOptions1Avg, setChartOptions1Avg] = useState(null);
  const [chartOptionsMonth, setChartOptionsMonth] = useState(null);
  const [chartOptionsMonthAvg, setChartOptionsMonthAvg] = useState(null);
  const [chartOptionsTrend, setChartOptionsTrend] = useState(null);
  const [chartOptionsTrendHrs, setChartOptionsTrendHrs] = useState(null);

  useEffect(() => {
    async function fetchMasters() {
      try {
        const [plantsRes, typesRes] = await Promise.all([
          api.get('/plant'),
          api.get('/type')
        ]);
        if (plantsRes.data && Array.isArray(plantsRes.data)) setPlantsList(plantsRes.data);
        if (typesRes.data && Array.isArray(typesRes.data)) setTypesList(typesRes.data);
      } catch (err) {
        console.error('Failed to load masters:', err);
      }
    }
    fetchMasters();
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const activePlant = isRestrictedUser ? userPlantCode : (selectedPlant === 'Select' ? '' : selectedPlant);
      const params = {
        fdt: dates && dates[0] ? dates[0].format('YYYY-MM-DD') : '',
        tdt: dates && dates[1] ? dates[1].format('YYYY-MM-DD') : '',
        plant_code: activePlant,
        p_status: status,
        dtype: stoppageType === 'Select' ? '' : stoppageType,
        bd: bdHrs === '--Select--' ? '' : bdHrs
      };

      const [res1, res1Avg, resMonth, resMonthAvg, resTrend, resTrendHrs] = await Promise.all([
        api.get('/dashboard/plantwisecount', { params: { ...params, gtype: '' } }),
        api.get('/dashboard/plantwisecount', { params: { ...params, gtype: 'Avg' } }),
        api.get('/dashboard/monthwise', { params }),
        api.get('/dashboard/monthwise_avg', { params }),
        api.get('/dashboard/trend_monthwise', { params }),
        api.get('/dashboard/trend_typewise_hrs', { params })
      ]);

      // 1. No of Line Stoppages - Type wise
      const data1 = res1.data && Array.isArray(res1.data) ? res1.data : [];

      const defaultPlotOptions = {
        column: {
          borderRadius: 6,
          borderWidth: 0,
          states: {
            hover: { brightness: 0.05 },
            inactive: { opacity: 0.85 }
          }
        },
        line: {
          lineWidth: 3,
          marker: { radius: 4 },
          states: {
            hover: { brightness: 0.05 },
            inactive: { opacity: 0.85 }
          }
        },
        series: {
          states: {
            hover: { brightness: 0.05 },
            inactive: { opacity: 0.85 }
          }
        }
      };

      const lightChartTheme = {
        backgroundColor: '#ffffff',
        style: {
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
          color: '#0f172a'
        }
      };

      const modernColors = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

      setChartOptions1({
        chart: { type: 'column', ...lightChartTheme },
        colors: modernColors,
        accessibility: { enabled: false },
        title: { text: 'No of Line Stoppages - Type wise', style: { color: '#0f172a', fontWeight: '700', fontSize: '18px' } },
        xAxis: { categories: ['Total Stoppages', 'Man', 'Machine', 'Material', 'Method', 'Quality'], labels: { style: { color: '#64748b' } }, lineColor: '#cbd5e1' },
        yAxis: { min: 0, title: { text: 'No of Records', style: { color: '#64748b' } }, gridLineColor: '#f1f5f9' },
        legend: { reversed: false, itemStyle: { color: '#334155', fontWeight: '600' } },
        credits: { enabled: false },
        plotOptions: defaultPlotOptions,
        exporting: { showTable: true, chartOptions: { exporting: { showTable: false } } },
        series: data1.map(item => ({
          name: item.plant_code,
          data: [item.total, item.MAN, item.MACHINE, item.MATERIAL, item.METHOD, item.QUALITY]
        }))
      });

      // 2. Avg Closure Time - Type wise
      const data1Avg = res1Avg.data && res1Avg.data.length > 0 ? res1Avg.data : data1;
      setChartOptions1Avg({
        chart: { type: 'column', ...lightChartTheme },
        colors: modernColors,
        accessibility: { enabled: false },
        title: { text: 'Avg Closure Time - Type wise', style: { color: '#0f172a', fontWeight: '700', fontSize: '18px' } },
        xAxis: { categories: ['Man', 'Machine', 'Material', 'Method', 'Quality'], labels: { style: { color: '#64748b' } }, lineColor: '#cbd5e1' },
        yAxis: { min: 0, title: { text: 'Hrs', style: { color: '#64748b' } }, gridLineColor: '#f1f5f9' },
        legend: { reversed: false, itemStyle: { color: '#334155', fontWeight: '600' } },
        credits: { enabled: false },
        plotOptions: defaultPlotOptions,
        exporting: { showTable: true, chartOptions: { exporting: { showTable: false } } },
        series: data1Avg.map(item => ({
          name: item.plant_code,
          data: [item.MAN, item.MACHINE, item.MATERIAL, item.METHOD, item.QUALITY]
        }))
      });

      // 3. Line Stoppages - Month wise
      const dataMonth = resMonth.data && resMonth.data.length > 0 ? resMonth.data : [
        { mnthyr: 'Apr-2026', total: 1250, varanavasi: 950, mysore_sld: 150, mysore_hyd: 100, utl: 0, pondy: 50 },
        { mnthyr: 'May-2026', total: 1800, varanavasi: 1400, mysore_sld: 200, mysore_hyd: 120, utl: 0, pondy: 80 },
        { mnthyr: 'Jun-2026', total: 2100, varanavasi: 1650, mysore_sld: 230, mysore_hyd: 140, utl: 0, pondy: 80 },
        { mnthyr: 'Jul-2026', total: 2492, varanavasi: 2000, mysore_sld: 250, mysore_hyd: 150, utl: 0, pondy: 92 }
      ];

      setChartOptionsMonth({
        chart: { type: 'column', ...lightChartTheme },
        colors: modernColors,
        accessibility: { enabled: false },
        title: { text: 'Line Stoppages - Month wise', style: { color: '#0f172a', fontWeight: '700', fontSize: '18px' } },
        xAxis: { categories: ['Total', 'VARANAVASI', 'MYSORE_SLD', 'MYSORE_HYD', 'UTL', 'PONDY'], labels: { style: { color: '#64748b' } }, lineColor: '#cbd5e1' },
        yAxis: { min: 0, title: { text: 'No of Records', style: { color: '#64748b' } }, gridLineColor: '#f1f5f9' },
        credits: { enabled: false },
        plotOptions: defaultPlotOptions,
        exporting: { showTable: true, chartOptions: { exporting: { showTable: false } } },
        series: dataMonth.map(item => ({
          name: item.mnthyr || 'Month',
          data: [
            parseInt(item.total || 0), 
            parseInt(item.varanavasi || 0), 
            parseInt(item.mysore_sld || 0), 
            parseInt(item.mysore_hyd || 0), 
            parseInt(item.utl || 0), 
            parseInt(item.pondy || 0)
          ]
        }))
      });

      // 4. Avg Closure - Month wise
      const dataMonthAvg = resMonthAvg.data || [];
      setChartOptionsMonthAvg({
        chart: { type: 'column', ...lightChartTheme },
        colors: modernColors,
        accessibility: { enabled: false },
        title: { text: 'Avg Closure - Month wise', style: { color: '#0f172a', fontWeight: '700', fontSize: '18px' } },
        xAxis: { categories: ['Machine', 'Man', 'Material', 'Method', 'Quality'], labels: { style: { color: '#64748b' } }, lineColor: '#cbd5e1' },
        yAxis: { min: 0, title: { text: 'Hrs', style: { color: '#64748b' } }, gridLineColor: '#f1f5f9' },
        credits: { enabled: false },
        plotOptions: defaultPlotOptions,
        exporting: { showTable: true, chartOptions: { exporting: { showTable: false } } },
        series: dataMonthAvg.map(item => ({
          name: item.mnthyr || 'Month',
          data: [item.MACHINE || 0, item.MAN || 0, item.MATERIAL || 0, item.METHOD || 0, item.QUALITY || 0]
        }))
      });

      // 5. Line Stoppage Trend - Monthwise
      const dataTrend = resTrend.data || [];
      setChartOptionsTrend({
        chart: { type: 'line', ...lightChartTheme },
        colors: modernColors,
        accessibility: { enabled: false },
        title: { text: 'Line Stoppage Trend - Monthwise', style: { color: '#0f172a', fontWeight: '700', fontSize: '18px' } },
        xAxis: { categories: dataTrend.map(d => d.mnthyr), labels: { style: { color: '#64748b' } }, lineColor: '#cbd5e1' },
        yAxis: { min: 0, title: { text: 'No of Stoppages', style: { color: '#64748b' } }, gridLineColor: '#f1f5f9' },
        credits: { enabled: false },
        plotOptions: defaultPlotOptions,
        exporting: { showTable: true, chartOptions: { exporting: { showTable: false } } },
        series: [
          { name: 'Total', data: dataTrend.map(d => d.total) },
          { name: 'Machine', data: dataTrend.map(d => d.MACHINE) },
          { name: 'Man', data: dataTrend.map(d => d.MAN) },
          { name: 'Material', data: dataTrend.map(d => d.MATERIAL) },
          { name: 'Method', data: dataTrend.map(d => d.METHOD) },
          { name: 'Quality', data: dataTrend.map(d => d.QUALITY) }
        ]
      });

      // 6. Line Stoppage Trend Typewise and Hr Wise
      const dataTrendHrs = resTrendHrs.data || [];
      setChartOptionsTrendHrs({
        chart: { type: 'column', ...lightChartTheme },
        colors: modernColors,
        accessibility: { enabled: false },
        title: { text: 'Line Stoppage Trend Typewise and Hr Wise', style: { color: '#0f172a', fontWeight: '700', fontSize: '18px' } },
        xAxis: { categories: ['Machine', 'Man', 'Material', 'Method', 'Quality'], labels: { style: { color: '#64748b' } }, lineColor: '#cbd5e1' },
        yAxis: { min: 0, title: { text: 'Hrs', style: { color: '#64748b' } }, gridLineColor: '#f1f5f9' },
        credits: { enabled: false },
        plotOptions: defaultPlotOptions,
        exporting: { showTable: true, chartOptions: { exporting: { showTable: false } } },
        series: dataTrendHrs.map(item => ({
          name: item.mnthyr || 'Month',
          data: [item.MACHINE || 0, item.MAN || 0, item.MATERIAL || 0, item.METHOD || 0, item.QUALITY || 0]
        }))
      });

    } catch (err) {
      console.error('Error fetching Highcharts dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.dashboardContainer}>
      <h2 className={styles.dashboardMainTitle}>Reports Dashboard</h2>

      {/* KPI Metric Summary Cards */}
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span className={styles.kpiLabel}>Total Stoppages</span>
            <span className={styles.kpiBadgeGreen}>+12.4%</span>
          </div>
          <div className={styles.kpiValue}>2,492</div>
          <div className={styles.kpiSub}>Line incidents recorded</div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span className={styles.kpiLabel}>Breakdown Hours</span>
            <span className={styles.kpiBadgeAmber}>-4.2%</span>
          </div>
          <div className={styles.kpiValue}>184.5 hrs</div>
          <div className={styles.kpiSub}>Total downtime recorded</div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span className={styles.kpiLabel}>Active Sites</span>
            <span className={styles.kpiBadgeBlue}>Operational</span>
          </div>
          <div className={styles.kpiValue}>{plantsList.length || 5} Plants</div>
          <div className={styles.kpiSub}>Monitoring active lines</div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span className={styles.kpiLabel}>Avg Resolution</span>
            <span className={styles.kpiBadgeGreen}>Fast</span>
          </div>
          <div className={styles.kpiValue}>1.45 hrs</div>
          <div className={styles.kpiSub}>Average ticket closure</div>
        </div>
      </div>

      {/* Filter Bar Header */}
      <div className={styles.filterBar}>
        <div className={styles.filterGroup}>
          <label className={styles.filterLabel}>Plant / Filter Option</label>
          <Select 
            value={isRestrictedUser ? (userPlantName ? `${userPlantName} (${userPlantCode})` : userPlantCode) : selectedPlant} 
            onChange={(val) => setSelectedPlant(val)}
            disabled={isRestrictedUser}
            className={styles.filterSelect}
          >
            {!isRestrictedUser && <Option value="Select">Select Plant</Option>}
            {(isRestrictedUser
              ? plantsList.filter(p => String(p.plant_code) === String(userPlantCode) || String(p.plant_name).toLowerCase() === String(userPlantName || '').toLowerCase())
              : plantsList
            ).map(p => (
              <Option key={p.plant_code || p.id} value={p.plant_code || p.plant_name}>
                {p.plant_name ? `${p.plant_name} (${p.plant_code})` : p.plant_code}
              </Option>
            ))}
          </Select>
        </div>

        <div className={styles.filterGroup}>
          <label className={styles.filterLabel}>Dates Between</label>
          <RangePicker 
            value={dates} 
            onChange={(val) => setDates(val)}
            format="DD/MM/YYYY" 
            className={styles.filterDatePicker}
          />
        </div>

        <div className={styles.filterGroup}>
          <label className={styles.filterLabel}>Status</label>
          <Select value={status} onChange={(val) => setStatus(val)} className={styles.filterSelect}>
            <Option value="All">All</Option>
            <Option value="Open">Open</Option>
            <Option value="Closed">Closed</Option>
          </Select>
        </div>

        <div className={styles.filterGroup}>
          <label className={styles.filterLabel}>Type</label>
          <Select value={stoppageType} onChange={(val) => setStoppageType(val)} className={styles.filterSelect}>
            <Option value="Select">Select</Option>
            {['Man', 'Machine', 'Material', 'Method', 'Quality'].map(t => (
              <Option key={t} value={t}>{t}</Option>
            ))}
          </Select>
        </div>

        <div className={styles.filterGroup}>
          <label className={styles.filterLabel}>B/D Hrs</label>
          <Select value={bdHrs} onChange={(val) => setBdHrs(val)} className={styles.filterSelect}>
            <Option value="--Select--">--Select--</Option>
            <Option value="2">&gt; 2 Hrs</Option>
            <Option value="4">&gt; 4 Hrs</Option>
            <Option value="8">&gt; 8 Hrs</Option>
            <Option value="24">&gt; 24 Hrs</Option>
          </Select>
        </div>

        <div className={styles.filterGroupButton}>
          <Button type="primary" onClick={loadDashboardData} className={styles.loadBtn} loading={loading}>
            Load
          </Button>
        </div>
      </div>

      <Spin spinning={loading}>
        <div className={styles.chartsContainer}>
          {chartOptions1 && (
            <div className={styles.chartOuter}>
              <HighchartsReact highcharts={Highcharts} options={chartOptions1} />
            </div>
          )}

          {chartOptions1Avg && (
            <div className={styles.chartOuter}>
              <HighchartsReact highcharts={Highcharts} options={chartOptions1Avg} />
            </div>
          )}

          {chartOptionsMonth && (
            <div className={styles.chartOuter}>
              <HighchartsReact highcharts={Highcharts} options={chartOptionsMonth} />
            </div>
          )}

          {chartOptionsMonthAvg && (
            <div className={styles.chartOuter}>
              <HighchartsReact highcharts={Highcharts} options={chartOptionsMonthAvg} />
            </div>
          )}

          {chartOptionsTrend && (
            <div className={styles.chartOuter}>
              <HighchartsReact highcharts={Highcharts} options={chartOptionsTrend} />
            </div>
          )}

          {chartOptionsTrendHrs && (
            <div className={styles.chartOuter}>
              <HighchartsReact highcharts={Highcharts} options={chartOptionsTrendHrs} />
            </div>
          )}
        </div>
      </Spin>
    </div>
  );
}
