export default function Banner({
    sosDev,
    onDismissedSos,
    scrollToDevice,
    lostDev,
    onDismissedLost,
    currentSite,
    employeeMap
}) {
    return(
        <>
            {sosDev.length > 0 && (
                <div className="sos-banner show">
                <div className="sos-banner-head">
                    <div>
                    <div className="sos-banner-title">SOS Alert — Immediate Response Required</div>
                    <div className="sos-banner-sub">{sosDev.length} device{sosDev.length !== 1 ? 's' : ''} need attention</div>
                    </div>
                    <button className="sos-close-btn" onClick={() => onDismissedSos(currentSite)}>Dismiss</button>
                </div>
                <div className="sos-tags">
                    {sosDev.map((d, idx) => {
                        const emp = employeeMap?.[d.deviceName];
                        return(
                            <span
                                key={idx}
                                className="sos-tag"
                                style={{ cursor: 'pointer' }}
                                onClick={() => scrollToDevice(d.devEUI, currentSite)}
                            >
                                {d.deviceName} · {emp?.current?.name || 'Unassigned'} · {d.devEUI?.slice(0, 12)}…
                            </span>
                        )})
                    }
                </div>
                </div>
            )}

            {lostDev.length > 0 && (
                <div className="lost-banner show">
                <div className="lost-banner-head">
                    <div>
                    <div className="lost-banner-title">Lost Device Alert — No Signal for Over 1 Hour</div>
                    <div className="lost-banner-sub" style={{ color: '#f59e0b' }}>
                        {lostDev.length} device{lostDev.length !== 1 ? 's' : ''} have not reported recently
                    </div>
                    </div>
                    <button className="lost-close-btn" onClick={() => onDismissedLost(currentSite)}>Dismiss</button>
                </div>
                <div className="lost-tags">
                    {lostDev.map((d, idx) => {
                        const emp = employeeMap?.[d.deviceName];
                        return(
                            <span
                                key={idx}
                                className="lost-tag"
                                style={{ cursor: 'pointer' }}
                                onClick={() => scrollToDevice(d.devEUI, currentSite)}
                            >
                                {d.deviceName} · {emp?.current?.name || 'Unassigned'} · {d.devEUI?.slice(0, 12)}…
                            </span>
                        )})
                    }
                </div>
                </div> 
            )}
        </>
    );
}