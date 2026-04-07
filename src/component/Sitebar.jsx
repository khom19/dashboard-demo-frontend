export default function Sitebar({
    showAlerts,
    showLost,
    setShowAlerts,
    setShowLost,
    totalSos,
    allLostDevices
}) {
    return(
        <aside className="sidebar">
            <div className="sidebar-logo">
                <div className="logo-name">IoT Monitor</div>
            </div>
            <div className="nav-section">
                <div className="nav-label">MONITORING</div>
                <button 
                    className={`nav-item ${!showAlerts && !showLost ? 'active' : ''}`}
                    onClick={() => { setShowAlerts(false); setShowLost(false); }}
                >
                    Overviews
                </button>
                <button 
                    className={`nav-item ${showAlerts ? 'active' : ''}`}
                    onClick={() => { setShowAlerts(true); setShowLost(false); }}
                >
                    Alerts
                    {totalSos > 0 && <span className="nav-badge red">{totalSos}</span>}
                </button>
                <button
                    className={`nav-item ${showLost ? 'active' : ''}`}
                    onClick={() => { setShowLost(true); setShowAlerts(false); }}
                >
                    Lost
                    {allLostDevices.length > 0 
                    && 
                    <span className="nav-badge amber" >
                        {allLostDevices.length}
                    </span>}
                </button>
            </div>
        </aside>
    );
}