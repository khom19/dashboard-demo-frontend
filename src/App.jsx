import { useState, useEffect, useRef, useMemo } from 'react'
import Chart from 'chart.js/auto';
import './App.css';
import AlertsView from './view/AlertView';
import LostView from './view/LostView';
import Overview from './view/Overview';
import Banner from './component/Banner';
import Sitebar from './component/Sitebar';
import Topbar from './component/Topbar';
import { buildEmployeeMap } from '../mockdata/mockEmployeeData';
import { getDeviceProfile, getDevicesInprofile, getLastTelemetry } from '../services/endpoints';

function App() {
  const [allProfiles, setAllProfiles] = useState([]);
  const [allDevices, setAllDevices] = useState({});
  const [currentSite, setCurrentSite] = useState('');
  const [sosDismissed, setSosDismissed] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString('th-TH', { hour12: false }));
  const [showAlerts, setShowAlerts] = useState(false);
  const [showLost, setShowLost] = useState(false);
  const [lostDismissed, setLostDismissed] = useState(false);
  const pendingScrollRef = useRef(null);
  
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  const isOlderThanOneHour = (iso) => {
    try {
      const inputMs = new Date(iso).getTime();
      
      if (isNaN(inputMs)) return false; 

      const nowMs = Date.now();
      const oneHourInMs = 1 * 60 * 60 * 1000; // Hours * Minutes * Seconds * Milliseconds

      return (nowMs - inputMs) > oneHourInMs; 
    } catch { 
      return false; 
    }
  };

  const devs = allDevices[currentSite] || [];
  const sosDev = devs.filter(d => d.sos_active);
  const lostDev = devs.filter(d => isOlderThanOneHour(d.gatewayTime));
  const totalSos = Object.values(allDevices).flat().filter(d => d.sos_active).length;
  const totalLost = Object.values(allDevices).flat().filter(d => isOlderThanOneHour(d.gatewayTime)).length;
  const allMode = ['standby', 'motion tracking', 'permanent tracking', 'motion start/end tracking', 'activity tracking', 'off'];

  const allSosDevices = Object.entries(allDevices).flatMap(([site, devices]) =>
    devices.filter(d => d.sos_active).map(d => ({ ...d, site }))
  );
  const allLostDevices = Object.entries(allDevices).flatMap(([site, devices]) => 
    devices.filter(d => isOlderThanOneHour(d.gatewayTime)).map(d => ({ ...d, site}))
  );
  const allDeviceNames = useMemo(() => {
    return Object.values(allDevices).flat().map(d => d.deviceName);
  }, [allDevices]);
 
  const employeeMap = useMemo(() => {
    if (allDeviceNames.length === 0) return {};
    return buildEmployeeMap(allDeviceNames);
  }, [allDeviceNames]);

  const battCls = p => p > 50 ? 'high' : p > 20 ? 'mid' : 'low';
  const battColor = p => p > 50 ? '#3b82f6' : p > 20 ? '#f59e0b' : '#ef4444';
  const fmtTime = (iso) => {
    try {
      return new Date(iso).toLocaleString('th-TH', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    } catch { return iso; }
  };

  const scrollToDevice = (devEUI, site) => {
    setShowAlerts(false);
    setShowLost(false);
    if (site !== currentSite) {
      pendingScrollRef.current = devEUI;
      setCurrentSite(site);
      setSosDismissed(false);
      setLostDismissed(false);
    } else {
      setSosDismissed(false);
      setLostDismissed(false);
      setTimeout(() => {
        document.getElementById(devEUI)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
    }
  };

  const onClearAllSos = (site) => {
    const newSiteDevices = allDevices[site]?.map(d => 
      d.sos_active === true ? {...d, sos_active: false} : d
    );
    setAllDevices(s => ({
      ...s,
      [site]: newSiteDevices
    }));
  };
  const onClearAllLost = (site) => {
    const newSiteDevices = allDevices[site]?.map(d => 
      isOlderThanOneHour(d.gatewayTime) ? {...d, gatewayTime: new Date().toISOString()} : d
    );
    setAllDevices(s => ({
      ...s,
      [site]: newSiteDevices
    }));
  };

  const onClearSos = (devEUI, site) => {
    const newSiteDevices = allDevices[site]?.map(d => 
      d.devEUI === devEUI ? { ...d, sos_active: false } : d
    );
    setAllDevices(s => ({
      ...s,
      [site]: newSiteDevices
    }));
  };
  const onClearLost = (devEUI, site) => {
    const newSiteDevices = allDevices[site]?.map(d => 
      d.devEUI === devEUI ? { ...d, gatewayTime: new Date().toISOString() } : d
    );
    setAllDevices(s => ({
      ...s,
      [site]: newSiteDevices
    }));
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
  }, [devs, showAlerts, showLost]);

  const switchSite = (site) => {
    setCurrentSite(site);
    setSosDismissed(false);
    setLostDismissed(false);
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

            const mockSOS = ['true', 'false'];
            
            return {
              deviceName: tbDevice.name || "Unknown",
              devEUI: lTData.devEUI?.[0]?.value ?? null,
              sos_active: mockSOS[Math.random() > 0.15 ? 1 : 0] === 'true',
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
      <Sitebar
        showAlerts={showAlerts}
        showLost={showLost}
        setShowAlerts={setShowAlerts}
        setShowLost={setShowLost}
        totalSos={totalSos}
        allLostDevices={allLostDevices}
      />
      <div className="main">
        <Topbar
          showLost={showLost}
          showAlerts={showAlerts}
          currentSite={currentSite}
          allLostDevices={allLostDevices}
          allSosDevices={allSosDevices}
          devs={devs}
          totalSos={totalSos}
          totalLost={totalLost}
          currentTime={currentTime}
          allDevices={allDevices}
          isOlderThanOneHour={isOlderThanOneHour}
          switchSite={switchSite}
        />
        {showLost ? (
          <LostView
            allLostDevices={allLostDevices}
            fmtTime={fmtTime}
            scrollToDevice={scrollToDevice}
            isOlderThanOneHour={isOlderThanOneHour}
            allMode={allMode}
            employeeMap={employeeMap}
            onClearLost={onClearLost}
            onClearAllLost={onClearAllLost}
          />
        ) : showAlerts ? (
          <AlertsView 
            allSosDevices={allSosDevices} 
            allMode={allMode} 
            fmtTime={fmtTime} 
            scrollToDevice={scrollToDevice}
            employeeMap={employeeMap}
            onClearSos={onClearSos}
            onClearAllSos={onClearAllSos}
          />
        ) : (
          <div className="content">
            <Banner
              sosDev={sosDev}
              sosDismissed={sosDismissed}
              setSosDismissed={setSosDismissed}
              scrollToDevice={scrollToDevice}
              lostDev={lostDev}
              lostDismissed={lostDismissed}
              allLostDevices={allLostDevices}
              setLostDismissed={setLostDismissed}
              currentSite={currentSite}
            />            
            <Overview
              devs={devs}
              sosDev={sosDev}
              chartRef={chartRef}
              battCls={battCls}
              isOlderThanOneHour={isOlderThanOneHour}
              allMode={allMode}
              fmtTime={fmtTime}
              employeeMap={employeeMap}
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default App