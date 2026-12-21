import { useEffect } from "react";
import "../css/EmployeeHistory.css";

export default function EmployeeHistoryModal({ device, record, onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!device || !record) return null;

  const allHistory = [...record.history].reverse();

  return (
    <div className="emp-modal-backdrop" onClick={onClose}>
      <div className="emp-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="emp-modal-header">
          <div>
            <div className="emp-modal-title">Assignment History</div>
            <div className="emp-modal-device">{device.deviceName}</div>
            {device.devEUI && (
              <div className="emp-modal-eui">{device.devEUI}</div>
            )}
          </div>
          <button className="emp-modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        {/* Current assignee */}
        <div className="emp-current-section">
          <div className="emp-section-label">Current User</div>
          {record.current ? (
            <div className="emp-current-card">
              <div className="emp-avatar">{record.current.name.charAt(0)}</div>
              <div className="emp-current-info">
                <div className="emp-current-name">{record.current.name}</div>
                <div className="emp-current-meta">
                  <span className="emp-id-chip">{record.current.empId}</span>
                  <span className="emp-dept-chip">{record.current.dept}</span>
                </div>
                <div className="emp-since">Since {record.current.since}</div>
              </div>
            </div>
          ) : (
            <div className="emp-unassigned-card">
              <div className="emp-unassigned-icon">—</div>
              <div className="emp-unassigned-text">Unassigned</div>
            </div>
          )}
        </div>

        {/* History timeline */}
        <div className="emp-history-section">
          <div className="emp-section-label">
            Previous History ({allHistory.length} records)
          </div>
          {allHistory.length === 0 ? (
            <div className="emp-history-empty">No history available</div>
          ) : (
            <div className="emp-timeline">
              {allHistory.map((h, i) => (
                <div key={i} className="emp-timeline-item">
                  <div className="emp-timeline-dot"></div>
                  {i < allHistory.length - 1 && (
                    <div className="emp-timeline-line"></div>
                  )}
                  <div className="emp-timeline-content">
                    <div className="emp-timeline-name">{h.name}</div>
                    <div className="emp-timeline-meta">
                      <span className="emp-id-chip small">{h.empId}</span>
                      <span className="emp-dept-chip small">{h.dept}</span>
                    </div>
                    <div className="emp-timeline-period">
                      {h.from} → {h.to}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
