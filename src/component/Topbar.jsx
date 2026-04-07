export default function Topbar({
    showLost,
    showAlerts,
    currentSite,
    allLostDevices,
    allSosDevices,
    devs,
    totalSos,
    totalLost,
    currentTime,
    allDevices,
    isOlderThanOneHour,
    switchSite
}) {
    return(
        <>
            <div className="topbar">
                <div>
                    <div className="topbar-title">
                        {showLost ? 'Lost Devices' : showAlerts ? 'All Alerts' : `${currentSite} — Overview`}
                    </div>
                    <div className="topbar-sub">
                        {showLost
                        ? `${allLostDevices.length} device${allLostDevices.length !== 1 ? 's' : ''} not seen in over 1 hour`
                        : showAlerts
                        ? `${allSosDevices.length} device${allSosDevices.length !== 1 ? 's' : ''} with active SOS`
                        : `${devs.length} device${devs.length !== 1 ? 's' : ''} online`}
                    </div>
                </div>
                <button className={`sos-global ${totalSos > 0 ? 'show' : ''}`}>SOS ALERT</button>
                <button className={`lost-global ${totalLost > 0 ? 'show' : ''}`}>LOST DEVICE</button>
                <div className="clock-chip">
                    <div className="clock-dot"></div>
                    <span>{currentTime}</span>
                </div>
            </div>
            
            {!showAlerts && !showLost && (
                <div className="site-tabs-bar">
                    {Object.keys(allDevices).map(siteName => (
                    <button
                        key={siteName}
                        className={`site-tab ${currentSite === siteName ? 'active' : ''} 
                                    ${allDevices[siteName].some(d => d.sos_active) 
                                    ? 'tab-sos' 
                                    : allDevices[siteName].some(d => isOlderThanOneHour(d.gatewayTime)) 
                                    ? 'tab-lost'
                                    : ''}`}
                        onClick={() => switchSite(siteName)}
                    >
                        {siteName} 
                        <span className="site-count">
                            {allDevices[siteName].length}
                        </span>
                    </button>
                    ))}
                </div>
            )}
        </>
    );
}