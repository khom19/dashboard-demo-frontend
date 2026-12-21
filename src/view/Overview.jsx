import { useState } from "react";
import EmployeeHistoryModal from "../component/EmployeeHistory";

export default function Overview({
  devs,
  sosDev,
  chartRef,
  battCls,
  isOlderThanOneHour,
  allMode,
  fmtTime,
  employeeMap,
}) {
  const [modalDevice, setModalDevice] = useState(null);

  const openHistory = (d) => setModalDevice(d);
  const closeModal = () => setModalDevice(null);

  return (
    <>
      <div className="stat-row">
        <div className="stat-card">
          <div className="stat-label">Total Devices</div>
          <div className="stat-value">{devs.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Moving Devices</div>
          <div className="stat-value">
            {devs.filter((d) => d.is_moving).length}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">SOS Active</div>
          <div className="stat-value">{sosDev.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Low Battery</div>
          <div className="stat-value">
            {devs.filter((d) => d.battery_percent < 20).length}
          </div>
        </div>
      </div>

      <div className="mid-row">
        <div className="chart-card">
          <div className="card-title">Battery Overview</div>
          <div style={{ position: "relative", height: "220px", width: "100%" }}>
            <canvas ref={chartRef} height="130"></canvas>
          </div>
        </div>
        <div className="chart-card">
          <div className="card-title">Battery Level</div>
          <div className="batt-mini-list">
            {devs
              .sort((a, b) => a.deviceName.localeCompare(b.deviceName))
              .map((d) => (
                <div key={d.devEUI} className="batt-row">
                  <div className="batt-name">{d.deviceName}</div>
                  <div className="batt-bar-wrap">
                    <div
                      className={`batt-bar batt-${battCls(d.battery_percent)}`}
                      style={{ width: `${d.battery_percent}%` }}
                    ></div>
                  </div>
                  <div className="batt-pct">
                    {Math.round(d.battery_percent)}%
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      <div className="table-card">
        <div className="card-title" style={{ padding: "20px 20px 10px" }}>
          Device Details
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Device</th>
                <th>EUI</th>
                <th>Employee</th>
                <th>SOS</th>
                <th>Status</th>
                <th>Mode</th>
                <th>Battery</th>
                <th>Temp</th>
                <th>Last Seen</th>
              </tr>
            </thead>
            <tbody>
              {devs.length === 0 ? (
                <tr>
                  <td colSpan="9" className="empty-state">
                    No devices
                  </td>
                </tr>
              ) : (
                devs.map((d) => {
                  const rec = employeeMap?.[d.deviceName];
                  return (
                    <tr key={d.devEUI} id={d.devEUI}>
                      <td style={{ fontWeight: "bold" }}>{d.deviceName}</td>
                      <td>
                        {d.devEUI}
                        <br />
                        {d.applicationID}
                      </td>
                      <td>
                        {rec?.current ? (
                          <div className="emp-cell">
                            <div className="emp-cell-avatar">
                              {rec.current.name.charAt(0)}
                            </div>
                            <div className="emp-cell-info">
                              <div className="emp-cell-name">
                                {rec.current.name}
                              </div>
                              <div className="emp-cell-id">
                                {rec.current.empId} · {rec.current.dept}
                              </div>
                            </div>
                            <button
                              className="emp-history-btn"
                              onClick={() => openHistory(d)}
                            >
                              ⏱︎
                            </button>
                          </div>
                        ) : (
                          <div className="emp-cell">
                            <span className="emp-none">Unassigned</span>
                            <button
                              className="emp-history-btn"
                              onClick={() => openHistory(d)}
                            >
                              ⏱︎
                            </button>
                          </div>
                        )}
                      </td>
                      <td>
                        <span
                          className={`pill ${d.sos_active ? "pill-sos" : "pill-clear"}`}
                        >
                          {d.sos_active ? "ACTIVE" : "CLEAR"}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`pill ${
                            isOlderThanOneHour(d.gatewayTime)
                              ? "pill-lost"
                              : d.is_moving
                                ? "pill-moving"
                                : "pill-static"
                          }`}
                        >
                          {isOlderThanOneHour(d.gatewayTime)
                            ? "LOST"
                            : d.is_moving
                              ? "Moving"
                              : "Static"}
                        </span>
                      </td>
                      <td>{allMode[d.operating_mode]}</td>
                      <td>{Math.round(d.battery_percent)}%</td>
                      <td>{d.temperature.toFixed(1)}°C</td>
                      <td>{fmtTime(d.gatewayTime)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* History Modal */}
      {modalDevice && (
        <EmployeeHistoryModal
          device={modalDevice}
          record={employeeMap?.[modalDevice.deviceName]}
          onClose={closeModal}
        />
      )}
    </>
  );
}
