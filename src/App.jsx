import { useState, useEffect, useRef } from 'react'
import Chart from 'chart.js/auto';
import './App.css'
import { getDeviceProfile, getDevicesInprofile, getLastTelemetry } from '../services/endpoints';

function App() {
  const [allProfiles, setAllProfiles] = useState([]);
  const [allDevices, setAllDevices] = useState({});
  const [currentSite, setCurrentSite] = useState('');
  const [sosDismissed, setSosDismissed] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString('th-TH', { hour12: false }));
  
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  const devs = allDevices[currentSite] || [];
  const sosDev = devs.filter(d => d.sos_active);
  const totalSos = Object.values(allDevices).flat().filter(d => d.sos_active).length;
  const allMode = ['standby', 'motion tracking', 'permanent tracking', 'motion start/end tracking', 'activity tracking', 'off'];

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

    return () => clearInterval(clockTimer);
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

  useEffect(() => {
      getDeviceProfile(true)
          .then(data => {
              setAllProfiles(data.filter(pData => pData.name !== 'default')); 
          })
          .catch(err => {
              console.error("Error fetching profiles:", err);
          });
  }, []);

  useEffect(() => {
    if (!allProfiles || allProfiles.length === 0) return;

    const fetchPromises = allProfiles.map((val) => {
        return getDevicesInprofile(100, 0, val.name, val.id.id);
    });

    Promise.all(fetchPromises)
      .then((results) => {
        const profilePromises = allProfiles.map(async (profile, index) => {
        const fetchedDevices = results[index].data || [];

        const devicesWithTelemetry = await Promise.all(
          fetchedDevices
            .filter(tbDevice => !tbDevice.name.includes('Gateway'))
            .map(async (tbDevice) => {
            const lTData = await getLastTelemetry(
              tbDevice.id.entityType,
              tbDevice.id.id
            );

            return {
              deviceName: tbDevice.name || "Unknown",
              devEUI: lTData.devEUI?.[0]?.value ?? null,
              sos_active: lTData.sos_active?.[0]?.value === 'true',
              is_moving: lTData.is_moving?.[0]?.value === 'true',
              operating_mode: lTData.operating_mode?.[0]?.value ?? null,
              battery_percent: Number(lTData.battery_percent?.[0]?.value) || 0,
              temperature: Number(lTData.temperature?.[0]?.value) || 0,
              gatewayTime: lTData.gatewayTime?.[0]?.value
                ? new Date(lTData.gatewayTime[0].value).toISOString()
                : null,
            };
          })
        );

        return { profileName: profile.name, devices: devicesWithTelemetry };
      });

      return Promise.all(profilePromises);
    })
    .then((profileResults) => {
      const newDevicesState = {};
      profileResults.forEach(({ profileName, devices }) => {
        newDevicesState[profileName] = devices;
      });

      setAllDevices(newDevicesState);

      if (Object.keys(newDevicesState).length > 0) {
        setCurrentSite(Object.keys(newDevicesState)[0]);
      }
    })
    .catch((err) => console.error("Error fetching all devices:", err));
  }, [allProfiles]);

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
            <div className="topbar-title">{currentSite} — Overview</div>
            <div className="topbar-sub">{devs.length} device{devs.length !== 1 ? 's' : ''} online</div>
          </div>
          <button className={`sos-global-btn ${totalSos > 0 ? 'show' : ''}`}>SOS ACTIVE</button>
          <div className="clock-chip">
            <div className="clock-dot"></div>
            <span>{currentTime}</span>
          </div>
        </div>

        <div className="site-tabs-bar">
          {Object.keys(allDevices).map(siteName => (
            <button 
              key={siteName}
              className={`site-tab ${currentSite === siteName ? 'active' : ''} ${allDevices[siteName].some(d => d.sos_active) ? 'tab-sos' : ''}`} 
              onClick={() => switchSite(siteName)}
            >
              {siteName} <span className="site-count">{allDevices[siteName].length}</span>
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
                {devs.sort((a, b) => a.deviceName.localeCompare(b.deviceName)).map(d => (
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
                    <th>EUI</th>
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
                        <td style={{fontWeight: 'bold'}}>{d.deviceName}</td>
                        <td>{d.devEUI}<br/>{d.applicationID}</td>
                        <td><span className={`pill ${d.sos_active ? 'pill-sos' : 'pill-clear'}`}>{d.sos_active ? '⚠ ACTIVE' : '✔ CLEAR'}</span></td>
                        <td><span className={`pill ${d.is_moving ? 'pill-moving' : 'pill-static'}`}>{d.is_moving ? '▶ Moving' : '■ Static'}</span></td>
                        <td>{allMode[d.operating_mode]}</td>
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
