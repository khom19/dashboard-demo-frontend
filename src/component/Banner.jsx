export default function Banner({
    sosDev,
    sosDismissed,
    setSosDismissed,
    scrollToDevice,
    lostDev,
    lostDismissed,
    allLostDevices,
    setLostDismissed,
    currentSite
}) {
    return(
        <>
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

            {lostDev.length > 0 && !lostDismissed && (
                <div className="lost-banner show">
                <div className="lost-banner-head">
                    <div>
                    <div className="lost-banner-title">Lost Device Alert — No Signal for Over 1 Hour</div>
                    <div className="lost-banner-sub" style={{ color: '#f59e0b' }}>
                        {allLostDevices.length} device{allLostDevices.length !== 1 ? 's' : ''} have not reported recently
                    </div>
                    </div>
                    <button className="lost-close-btn" onClick={() => setLostDismissed(true)}>Dismiss</button>
                </div>
                <div className="lost-tags">
                    {lostDev.map((d, idx) => (
                    <span
                        key={idx}
                        className="lost-tag"
                        style={{ cursor: 'pointer' }}
                        onClick={() => scrollToDevice(d.devEUI, currentSite)}
                    >
                        {d.deviceName} · {d.devEUI?.slice(0, 12)}…
                    </span>
                    ))}
                </div>
                </div> 
            )}
        </>
    );
}