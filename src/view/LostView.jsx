import { useState } from 'react';
import EmployeeHistoryModal from '../component/EmployeeHistory';

export default function LostView({
    allLostDevices,
    fmtTime,
    scrollToDevice,
    isOlderThanOneHour,
    allMode,
    employeeMap,
    onClearLost,
    onClearAllLost
}) {
    const [modalDevice, setModalDevice] = useState(null);

    return(
        <div className="content">
            {allLostDevices.length === 0 ? (
                <div className="table-card">
                <div className="empty-state" style={{ padding: '60px' }}>
                    All devices have reported within the last hour
                </div>
                </div>
            ) : (
                Object.entries(
                allLostDevices.reduce((acc, d) => {
                    (acc[d.site] = acc[d.site] || []).push(d);
                    return acc;
                }, {})
                ).map(([site, siteDevices]) => (
                <div key={site} className="table-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '16px 20px 10px' }}>
                        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 0}}>
                            {site}<span className="nav-badge red">{siteDevices.length}</span>
                        </div>
                        <button
                            className='c-all-btn'
                            onClick={() => onClearAllLost(site)}
                        >
                            Clear All
                        </button>
                    </div>
                    <div className="table-wrap">
                    <table>
                        <thead>
                        <tr>
                            <th>Device</th>
                            <th>EUI</th>
                            <th>Employee</th>
                            <th>Status</th>
                            <th>Mode</th>
                            <th>Battery</th>
                            <th>Temp</th>
                            <th>Last Seen</th>
                            <th></th>
                        </tr>
                        </thead>
                        <tbody>
                        {siteDevices.map((d) => {
                            const rec = employeeMap?.[d.deviceName];
                            return (
                            <tr key={d.devEUI}>
                                <td style={{ fontWeight: 'bold' }}>{d.deviceName}</td>
                                <td>{d.devEUI}</td>
                                {/* Employee cell */}
                                <td>
                                  {rec?.current ? (
                                    <div className="emp-cell">
                                      <div className="emp-cell-avatar">{rec.current.name.charAt(0)}</div>
                                      <div className="emp-cell-info">
                                        <div className="emp-cell-name">{rec.current.name}</div>
                                        <div className="emp-cell-id">{rec.current.empId} · {rec.current.dept}</div>
                                      </div>
                                      <button
                                        className="emp-history-btn"
                                        onClick={() => setModalDevice(d)}
                                      >⏱︎</button>
                                    </div>
                                  ) : (
                                    <div className="emp-cell">
                                      <span className="emp-none">Unassigned</span>
                                      <button
                                        className="emp-history-btn"
                                        onClick={() => setModalDevice(d)}
                                      >⏱︎</button>
                                    </div>
                                  )}
                                </td>
                                <td>
                                    <span className={`pill ${isOlderThanOneHour(d.gatewayTime) ? 'pill-lost' : 'pill-clear'}`}>
                                    {isOlderThanOneHour(d.gatewayTime) 
                                        ? 'LOST'
                                        : d.is_moving 
                                        ? 'Moving' 
                                        : 'Static'
                                    }
                                    </span>
                                </td>
                                <td>{allMode[d.operating_mode]}</td>
                                <td>{Math.round(d.battery_percent)}%</td>
                                <td>{d.temperature.toFixed(1)}°C</td>
                                <td>{fmtTime(d.gatewayTime)}</td>
                                <td>
                                    <button 
                                    className='c-btn' 
                                    onClick={() => onClearLost(d.devEUI, site)}
                                    >
                                    Clear
                                    </button>
                                    <button
                                    className='v-btn'
                                    onClick={() => scrollToDevice(d.devEUI, site)}
                                    >
                                    View →
                                    </button>
                                </td>
                            </tr>
                            );
                        })}
                        </tbody>
                    </table>
                    </div>
                </div>
                ))
            )}

            {modalDevice && (
              <EmployeeHistoryModal
                device={modalDevice}
                record={employeeMap?.[modalDevice.deviceName]}
                onClose={() => setModalDevice(null)}
              />
            )}
        </div>
    );
}