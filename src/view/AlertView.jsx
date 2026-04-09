export default function AlertsView({
    allSosDevices, 
    allMode, 
    fmtTime, 
    scrollToDevice
}) {
    return (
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
                          <th>Mode</th>
                          <th>Battery</th>
                          <th>Temp</th>
                          <th>Gateway Time</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {siteDevices.map((d) => (
                          <tr key={d.devEUI}>
                            <td style={{ fontWeight: 'bold' }}>{d.deviceName}</td>
                            <td>{d.devEUI}</td>
                            <td><span className={`pill ${d.sos_active ? 'pill-sos' : 'pill-clear'}`}>{d.sos_active ? '\u26A0\uFE0E ACTIVE' : '\u2714\uFE0E CLEAR'}</span></td>
                            <td>{allMode[d.operating_mode]}</td>
                            <td>{Math.round(d.battery_percent)}%</td>
                            <td>{d.temperature.toFixed(1)}°C</td>
                            <td>{fmtTime(d.gatewayTime)}</td>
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
    );
}