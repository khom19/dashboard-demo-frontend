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
  const [showAlerts, setShowAlerts] = useState(false);
  const pendingScrollRef = useRef(null);
  
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  const devs = allDevices[currentSite] || [];
  const sosDev = devs.filter(d => d.sos_active);
  const totalSos = Object.values(allDevices).flat().filter(d => d.sos_active).length;
  const allMode = ['standby', 'motion tracking', 'permanent tracking', 'motion start/end tracking', 'activity tracking', 'off'];

  const allSosDevices = Object.entries(allDevices).flatMap(([site, devices]) =>
    devices.filter(d => d.sos_active).map(d => ({ ...d, site }))
  );


  const battCls = p => p > 50 ? 'high' : p > 20 ? 'mid' : 'low';
  const battColor = p => p > 50 ? '#3b82f6' : p > 20 ? '#f59e0b' : '#ef4444';
  const fmtTime = (iso) => {
    try {
      return new Date(iso).toLocaleString('th-TH', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    } catch { return iso; }
  };

  const scrollToDevice = (devEUI, site) => {
    setShowAlerts(false);
    if (site !== currentSite) {
      pendingScrollRef.current = devEUI;
      setCurrentSite(site);
      setSosDismissed(false);
    } else {
      setSosDismissed(false);
      setTimeout(() => {
        document.getElementById(devEUI)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
    }
  };

  useEffect(() => {
    if (pendingScrollRef.current) {
      const id = pendingScrollRef.current;
      pendingScrollRef.current = null;
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }, [currentSite]);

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
        data: { labels, datasets: [{ 
          label: 'Battery %', 
          data, 
          backgroundColor: colors.map(c => c + '33'), 
          borderColor: colors, 
          borderWidth: 2, 
          borderRadius: 7, 
          borderSkipped: false, 
          hoverBackgroundColor: colors.map(c => c + '66') 
        }] },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { 
            legend: { display: false },
            tooltip: {
              backgroundColor: '#444444',
              titleColor: '#f8fafc',
              bodyColor: '#f8fafc',
              borderColor: '#334155', 
              borderWidth: 1,
              padding: 10,
              cornerRadius: 8,
              displayColors: false,
              callbacks: {
                label: (ctx) => `Battery: ${ctx.parsed.y}%`,
              }
            }
          },
          scales: {
            x: { grid: { display: false }, ticks: { font: { family: "'Plus Jakarta Sans'", size: 12 }, color: '#94a3b8' } },
            y: { max: 100, grid: { color: '#f1f5f9' }, ticks: { font: { family: "'Plus Jakarta Sans'", size: 11 }, color: '#94a3b8', callback: v => v + '%' }, border: { display: false } }
          }
        }
      });

      return () => {
        if (chartInstance.current) {
          chartInstance.current.destroy();
          chartInstance.current = null;
        }
      };
    }
  }, [devs, showAlerts]);

  const switchSite = (site) => {
    setCurrentSite(site);
    setSosDismissed(false);
    setShowAlerts(false);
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
          <button 
            className={`nav-item ${!showAlerts ? 'active' : ''}`}
            onClick={() => setShowAlerts(false)}
          >
            Overviews
          </button>
          <button 
            className={`nav-item ${showAlerts ? 'active' : ''}`}
            onClick={() => setShowAlerts(true)}
          >
            Alerts
            {totalSos > 0 && <span className="nav-badge red">{totalSos}</span>}
          </button>
        </div>
      </aside>

      <div className="main">
        <div className="topbar">
          <div>
            <div className="topbar-title">
              {showAlerts ? 'All Alerts' : `${currentSite} — Overview`}
            </div>
            <div className="topbar-sub">
              {showAlerts
                ? `${allSosDevices.length} device${allSosDevices.length !== 1 ? 's' : ''} with active SOS`
                : `${devs.length} device${devs.length !== 1 ? 's' : ''} online`}
            </div>
          </div>
          <button className={`sos-global-btn ${totalSos > 0 ? 'show' : ''}`}>SOS ACTIVE</button>
          <div className="clock-chip">
            <div className="clock-dot"></div>
            <span>{currentTime}</span>
          </div>
        </div>
 
        {!showAlerts && (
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
        )}
 
        {showAlerts ? (
          <div className="content">
            {allSosDevices.length === 0 ? (
              <div className="table-card">
                <div className="empty-state" style={{ padding: '60px' }}>
                  No active SOS alerts across all sites
                </div>
              </div>
            ) : (
              Object.entries(
                allSosDevices.reduce((acc, d) => {
                  (acc[d.site] = acc[d.site] || []).push(d);
                  return acc;
                }, {})
              ).map(([site, siteDevices]) => (
                <div key={site} className="table-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '16px 20px 10px' }}>
                    <div className="card-title" style={{ padding: 0 }}>{site}</div>
                    <span className="nav-badge red" style={{ position: 'static' }}>{siteDevices.length}</span>
                  </div>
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
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {siteDevices.map((d) => (
                          <tr 
                            key={d.devEUI}
                            style={d.sos_active ? { background: '#fff5f5' } : {}}
                          >
                            <td style={{ fontWeight: 'bold' }}>{d.deviceName}</td>
                            <td style={{ fontFamily: 'var(--mono)', fontSize: 11 }}>{d.devEUI}</td>
                            <td><span className={`pill ${d.sos_active ? 'pill-sos' : 'pill-clear'}`}>{d.sos_active ? '⚠ ACTIVE' : '✔ CLEAR'}</span></td>
                            <td>
                              <span className={`pill ${d.is_moving ? 'pill-moving' : 'pill-static'}`}>
                                {d.is_moving ? '▶ Moving' : '■ Static'}
                              </span>
                            </td>
                            <td>{allMode[d.operating_mode]}</td>
                            <td>{Math.round(d.battery_percent)}%</td>
                            <td>{d.temperature.toFixed(1)}°C</td>
                            <td style={{ fontFamily: 'var(--mono)', fontSize: 11 }}>{fmtTime(d.gatewayTime)}</td>
                            <td>
                              <button
                                onClick={() => scrollToDevice(d.devEUI, site)}
                                style={{
                                  background: 'var(--blue-soft)', color: 'var(--blue-1)',
                                  border: 'none', borderRadius: 7, padding: '5px 12px',
                                  fontSize: 12, fontWeight: 700, cursor: 'pointer',
                                  fontFamily: 'var(--font)', whiteSpace: 'nowrap'
                                }}
                              >
                                View →
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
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
                    <span
                      key={idx}
                      className="sos-tag"
                      style={{ cursor: 'pointer' }}
                      onClick={() => scrollToDevice(d.devEUI, currentSite)}
                    >
                      {d.deviceName} · {d.devEUI?.slice(0, 12)}…
                    </span>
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
              <div className="card-title" style={{ padding: "20px 20px 10px" }}>Device Details</div>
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
                      devs.map((d) => (
                        <tr
                          key={d.devEUI}
                          id={d.devEUI}
                          style={d.sos_active ? { background: '#fff5f5' } : {}}
                        >
                          <td style={{ fontWeight: 'bold' }}>{d.deviceName}</td>
                          <td>{d.devEUI}<br />{d.applicationID}</td>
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
        )}
      </div>
    </div>
  )
}

export default App
