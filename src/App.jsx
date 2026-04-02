import { useState, useEffect, useRef } from 'react'
import Chart from 'chart.js/auto';
import './App.css'
import { getDeviceProfile } from '../services/endpoints';

const initialDevices = {
  A: [
    { applicationID: "APP-001", battery_percent: 87, devEUI: "A1B2C3D4E5F60001", deviceName: "Tracker-A01", event_name: "position_update", gatewayTime: "2025-03-31T08:14:22Z", is_moving: true, message_type: "uplink", operating_mode: "normal", raw_payload: "0A1B2C3D4E5F607080", sos_active: false, temperature: 28.4 },
    { applicationID: "APP-002", battery_percent: 12, devEUI: "A1B2C3D4E5F60002", deviceName: "Tracker-A02", event_name: "sos_triggered", gatewayTime: "2025-03-31T08:16:05Z", is_moving: false, message_type: "uplink", operating_mode: "alert", raw_payload: "FF0102030405060708", sos_active: true, temperature: 31.1 },
    { applicationID: "APP-003", battery_percent: 64, devEUI: "A1B2C3D4E5F60003", deviceName: "Tracker-A03", event_name: "heartbeat", gatewayTime: "2025-03-31T08:10:00Z", is_moving: false, message_type: "uplink", operating_mode: "sleep", raw_payload: "0102030405060708AB", sos_active: false, temperature: 26.7 },
  ],
  B: [
    { applicationID: "APP-011", battery_percent: 93, devEUI: "B1B2C3D4E5F60011", deviceName: "Tracker-B01", event_name: "position_update", gatewayTime: "2025-03-31T08:13:40Z", is_moving: true, message_type: "uplink", operating_mode: "normal", raw_payload: "1A2B3C4D5E6F708090", sos_active: false, temperature: 29.0 },
    { applicationID: "APP-012", battery_percent: 45, devEUI: "B1B2C3D4E5F60012", deviceName: "Tracker-B02", event_name: "sos_triggered", gatewayTime: "2025-03-31T08:15:22Z", is_moving: true, message_type: "uplink", operating_mode: "alert", raw_payload: "AABBCCDDEEFF001122", sos_active: true, temperature: 33.5 },
    { applicationID: "APP-013", battery_percent: 76, devEUI: "B1B2C3D4E5F60013", deviceName: "Tracker-B03", event_name: "heartbeat", gatewayTime: "2025-03-31T08:09:11Z", is_moving: false, message_type: "downlink", operating_mode: "normal", raw_payload: "112233445566778899", sos_active: false, temperature: 27.2 },
  ],
  C: [
    { applicationID: "APP-021", battery_percent: 55, devEUI: "C1B2C3D4E5F60021", deviceName: "Tracker-C01", event_name: "position_update", gatewayTime: "2025-03-31T08:17:00Z", is_moving: true, message_type: "uplink", operating_mode: "normal", raw_payload: "FFEEDDCCBBAA998877", sos_active: false, temperature: 30.8 },
    { applicationID: "APP-022", battery_percent: 7, devEUI: "C1B2C3D4E5F60022", deviceName: "Tracker-C02", event_name: "low_battery", gatewayTime: "2025-03-31T08:11:33Z", is_moving: false, message_type: "uplink", operating_mode: "power_save", raw_payload: "99887766554433221100", sos_active: false, temperature: 25.3 },
    { applicationID: "APP-023", battery_percent: 81, devEUI: "C1B2C3D4E5F60023", deviceName: "Tracker-C03", event_name: "heartbeat", gatewayTime: "2025-03-31T08:08:55Z", is_moving: false, message_type: "uplink", operating_mode: "normal", raw_payload: "ABCDEF0123456789AB", sos_active: false, temperature: 27.9 },
  ],
};

getDeviceProfile(true)
    .then(data => {
        console.log("data:", data);
    })
    .catch(err => {
        console.error("error:", err);
    });

function App() {
  const [allDevices, setAllDevices] = useState(initialDevices);
  const [currentSite, setCurrentSite] = useState('A');
  const [sosDismissed, setSosDismissed] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString('th-TH', { hour12: false }));
  
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  const devs = allDevices[currentSite] || [];
  const sosDev = devs.filter(d => d.sos_active);
  const totalSos = Object.values(allDevices).flat().filter(d => d.sos_active).length;

  const battCls = p => p > 50 ? 'high' : p > 20 ? 'mid' : 'low';
  const battColor = p => p > 50 ? '#3b82f6' : p > 20 ? '#f59e0b' : '#ef4444';
  const fmtTime = (iso) => {
    try {
      return new Date(iso).toLocaleString('th-TH', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    } catch { return iso; }
  };

  useEffect(() => {
    const clockTimer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString('th-TH', { hour12: false }));
    }, 1000);

    const dataTimer = setInterval(() => {
      setAllDevices(prev => {
        const newDevices = { ...prev };
        Object.keys(newDevices).forEach(key => {
          newDevices[key] = newDevices[key].map(d => ({
            ...d,
            battery_percent: Math.max(1, d.battery_percent - Math.random() * 0.3),
            temperature: d.temperature + (Math.random() - 0.5) * 0.2,
            gatewayTime: new Date().toISOString()
          }));
        });
        return newDevices;
      });
    }, 10000);

    return () => {
      clearInterval(clockTimer);
      clearInterval(dataTimer);
    };
  }, []);

  useEffect(() => {
    if (chartRef.current) {
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }
      
      const labels = devs.map(d => d.deviceName);
      const data = devs.map(d => d.battery_percent);
      const colors = data.map(battColor);

      chartInstance.current = new Chart(chartRef.current, {
        type: 'bar',
        data: { labels, datasets: [{ label: 'Battery %', data, backgroundColor: colors.map(c => c + '33'), borderColor: colors, borderWidth: 2, borderRadius: 7, borderSkipped: false }] },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { display: false }, ticks: { font: { family: "'Plus Jakarta Sans'", size: 12 }, color: '#94a3b8' } },
            y: { max: 100, grid: { color: '#f1f5f9' }, ticks: { font: { family: "'Plus Jakarta Sans'", size: 11 }, color: '#94a3b8', callback: v => v + '%' }, border: { display: false } }
          }
        }
      });
    }
  }, [devs]);

  const switchSite = (site) => {
    setCurrentSite(site);
    setSosDismissed(false);
  };

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-name">IoT Monitor</div>
        </div>
        <div className="nav-section">
          <div className="nav-label">MONITORING</div>
          <button className="nav-item">
            Alerts
            {totalSos > 0 && <span className="nav-badge red">{totalSos}</span>}
          </button>
        </div>
      </aside>

      <div className="main">
        <div className="topbar">
          <div>
            <div className="topbar-title">Site {currentSite} — Overview</div>
            <div className="topbar-sub">{devs.length} device{devs.length !== 1 ? 's' : ''} online</div>
          </div>
          <button className={`sos-global-btn ${totalSos > 0 ? 'show' : ''}`}>SOS ACTIVE</button>
          <div className="clock-chip">
            <div className="clock-dot"></div>
            <span>{currentTime}</span>
          </div>
        </div>

        <div className="site-tabs-bar">
          {['A', 'B', 'C'].map(site => (
            <button 
              key={site}
              className={`site-tab ${currentSite === site ? 'active' : ''} ${allDevices[site].some(d => d.sos_active) ? 'tab-sos' : ''}`} 
              onClick={() => switchSite(site)}
            >
              Site {site}<span className="site-count">{allDevices[site].length}</span>
            </button>
          ))}
        </div>

        <div className="content">
          {sosDev.length > 0 && !sosDismissed && (
            <div className="sos-banner show">
              <div className="sos-banner-head">
                <div>
                  <div className="sos-banner-title">SOS Alert — Immediate Response Required</div>
                  <div className="sos-banner-sub">{sosDev.length} device{sosDev.length !== 1 ? 's' : ''} need attention</div>
                </div>
                <button className="sos-close-btn" onClick={() => setSosDismissed(true)}>Dismiss</button>
              </div>
              <div className="sos-tags">
                {sosDev.map((d, idx) => (
                  <div key={idx} className="sos-tag">{d.deviceName} · {d.devEUI.slice(0, 12)}…</div>
                ))}
              </div>
            </div>
          )}

          <div className="stat-row">
            <div className="stat-card">
              <div className="stat-label">Total Devices</div>
              <div className="stat-value">{devs.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Moving Devices</div>
              <div className="stat-value">{devs.filter(d => d.is_moving).length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">SOS Active</div>
              <div className="stat-value">{sosDev.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Low Battery</div>
              <div className="stat-value">{devs.filter(d => d.battery_percent < 20).length}</div>
            </div>
          </div>

          <div className="mid-row">
            <div className="chart-card">
              <div className="card-title">Battery Overview</div>
              <div style={{ position: 'relative', height: '220px', width: '100%' }}>
                <canvas ref={chartRef} height="130"></canvas>
              </div>
            </div>
            <div className="chart-card">
              <div className="card-title">Battery Level</div>
              <div className="batt-mini-list">
                {devs.map(d => (
                  <div key={d.devEUI} className="batt-row">
                    <div className="batt-name">{d.deviceName}</div>
                    <div className="batt-bar-wrap">
                      <div className={`batt-bar batt-${battCls(d.battery_percent)}`} style={{ width: `${d.battery_percent}%` }}></div>
                    </div>
                    <div className="batt-pct">{Math.round(d.battery_percent)}%</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="table-card">
            <div className="card-title" style={{padding:"20px 20px 10px"}}>Device Details</div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Device</th>
                    <th>EUI / App ID</th>
                    <th>SOS</th>
                    <th>Status</th>
                    <th>Mode</th>
                    <th>Battery</th>
                    <th>Temp</th>
                    <th>Gateway Time</th>
                  </tr>
                </thead>
                <tbody>
                  {devs.length === 0 ? (
                    <tr><td colSpan="8" className="empty-state">No devices</td></tr>
                  ) : (
                    devs.map((d, i) => (
                      <tr key={d.devEUI}>
                        <td>{d.deviceName}</td>
                        <td>{d.devEUI}<br/>{d.applicationID}</td>
                        <td><span className={`pill ${d.sos_active ? 'pill-sos' : 'pill-clear'}`}>{d.sos_active ? '⚠ ACTIVE' : '✔ CLEAR'}</span></td>
                        <td><span className={`pill ${d.is_moving ? 'pill-moving' : 'pill-static'}`}>{d.is_moving ? '▶ Moving' : '■ Static'}</span></td>
                        <td>{d.operating_mode}</td>
                        <td>{Math.round(d.battery_percent)}%</td>
                        <td>{d.temperature.toFixed(1)}°C</td>
                        <td>{fmtTime(d.gatewayTime)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
