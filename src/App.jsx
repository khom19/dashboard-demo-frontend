import { useState, useEffect, useRef, useMemo } from "react";
import Chart from "chart.js/auto";
import "./App.css";
import AlertsView from "./view/AlertView";
import LostView from "./view/LostView";
import Overview from "./view/Overview";
import Banner from "./component/Banner";
import Sitebar from "./component/Sitebar";
import Topbar from "./component/Topbar";
import { buildEmployeeMap } from "../mockdata/mockEmployeeData.js";
import {
  getDeviceProfile,
  getDevicesInprofile,
  getLastTelemetry,
  subscribeToDeviceUpdates,
} from "../services/endpoints";

function App() {
  const [allProfiles, setAllProfiles] = useState([]);
  const [allDevices, setAllDevices] = useState({});
  const [currentSite, setCurrentSite] = useState("");
  const [currentTime, setCurrentTime] = useState(
    new Date().toLocaleTimeString("th-TH", { hour12: false }),
  );
  const [showAlerts, setShowAlerts] = useState(false);
  const [showLost, setShowLost] = useState(false);
  const [sosDismissed, setSosDismissed] = useState(new Set());
  const [lostDismissed, setLostDismissed] = useState(new Set());
  const pendingScrollRef = useRef(null);

  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const isOlderThanOneHour = (iso) => {
    try {
      const inputMs = new Date(iso).getTime();

      if (isNaN(inputMs)) return false;

      const oneHourInMs = 1 * 60 * 60 * 1000; // Hours * Minutes * Seconds * Milliseconds

      return nowMs - inputMs > oneHourInMs;
    } catch {
      return false;
    }
  };

  const devs = useMemo(
    () => allDevices[currentSite] || [],
    [allDevices, currentSite],
  );
  const sosDev = devs.filter(
    (d) => d.sos_active && !sosDismissed.has(d.devEUI),
  );
  const lostDev = devs.filter(
    (d) => isOlderThanOneHour(d.gatewayTime) && !lostDismissed.has(d.devEUI),
  );
  const totalSos = Object.values(allDevices)
    .flat()
    .filter((d) => d.sos_active).length;
  const totalLost = Object.values(allDevices)
    .flat()
    .filter((d) => isOlderThanOneHour(d.gatewayTime)).length;
  const allMode = [
    "standby",
    "motion tracking",
    "permanent tracking",
    "motion start/end tracking",
    "activity tracking",
    "off",
  ];

  const allSosDevices = Object.entries(allDevices).flatMap(([site, devices]) =>
    devices.filter((d) => d.sos_active).map((d) => ({ ...d, site })),
  );
  const allLostDevices = Object.entries(allDevices).flatMap(([site, devices]) =>
    devices
      .filter((d) => isOlderThanOneHour(d.gatewayTime))
      .map((d) => ({ ...d, site })),
  );
  const allDeviceNames = useMemo(() => {
    return Object.values(allDevices)
      .flat()
      .map((d) => d.deviceName);
  }, [allDevices]);

  const employeeMap = useMemo(() => {
    if (allDeviceNames.length === 0) return {};
    return buildEmployeeMap(allDeviceNames);
  }, [allDeviceNames]);

  const battCls = (p) => (p > 50 ? "high" : p > 20 ? "mid" : "low");
  const battColor = (p) =>
    p > 50 ? "#3b82f6" : p > 20 ? "#f59e0b" : "#ef4444";
  const fmtTime = (iso) => {
    try {
      return new Date(iso).toLocaleString("th-TH", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      });
    } catch {
      return iso;
    }
  };

  const scrollToDevice = (devEUI, site) => {
    setShowAlerts(false);
    setShowLost(false);
    if (site !== currentSite) {
      pendingScrollRef.current = devEUI;
      setCurrentSite(site);
    } else {
      setTimeout(() => {
        document
          .getElementById(devEUI)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 50);
    }
  };

  const onClearAllSos = (site) => {
    const newSiteDevices = allDevices[site]?.map((d) =>
      d.sos_active === true ? { ...d, sos_active: false } : d,
    );
    setAllDevices((s) => ({
      ...s,
      [site]: newSiteDevices,
    }));
  };
  const onClearSos = (devEUI, site) => {
    const newSiteDevices = allDevices[site]?.map((d) =>
      d.devEUI === devEUI ? { ...d, sos_active: false } : d,
    );
    setAllDevices((s) => ({
      ...s,
      [site]: newSiteDevices,
    }));
  };

  const onDismissedSos = (site) => {
    setSosDismissed((p) => {
      const next = new Set(p);
      allDevices[site]
        .filter((d) => d.sos_active)
        .forEach((d) => next.add(d.devEUI));
      return next;
    });
  };
  const onDismissedLost = (site) => {
    setLostDismissed((p) => {
      const next = new Set(p);
      allDevices[site]
        .filter((d) => isOlderThanOneHour(d.gatewayTime))
        .forEach((d) => next.add(d.devEUI));
      return next;
    });
  };

  useEffect(() => {
    if (pendingScrollRef.current) {
      const id = pendingScrollRef.current;
      pendingScrollRef.current = null;
      setTimeout(() => {
        document
          .getElementById(id)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 100);
    }
  }, [currentSite]);

  useEffect(() => {
    const clockTimer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString("th-TH", { hour12: false }));
    }, 1000);

    return () => clearInterval(clockTimer);
  }, []);

  useEffect(() => {
    if (chartRef.current) {
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }

      const labels = devs.map((d) => d.deviceName);
      const data = devs.map((d) => d.battery_percent);
      const colors = data.map(battColor);

      chartInstance.current = new Chart(chartRef.current, {
        type: "bar",
        data: {
          labels,
          datasets: [
            {
              label: "Battery %",
              data,
              backgroundColor: colors.map((c) => c + "33"),
              borderColor: colors,
              borderWidth: 2,
              borderRadius: 7,
              borderSkipped: false,
              hoverBackgroundColor: colors.map((c) => c + "66"),
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: "#444444",
              titleColor: "#f8fafc",
              bodyColor: "#f8fafc",
              borderColor: "#334155",
              borderWidth: 1,
              padding: 10,
              cornerRadius: 8,
              displayColors: false,
              callbacks: {
                label: (ctx) => `Battery: ${ctx.parsed.y}%`,
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: {
                font: { family: "'Plus Jakarta Sans'", size: 12 },
                color: "#94a3b8",
              },
            },
            y: {
              max: 100,
              grid: { color: "#f1f5f9" },
              ticks: {
                font: { family: "'Plus Jakarta Sans'", size: 11 },
                color: "#94a3b8",
                callback: (v) => v + "%",
              },
              border: { display: false },
            },
          },
        },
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
    setShowAlerts(false);
  };

  useEffect(() => {
    getDeviceProfile(true)
      .then((data) => {
        setAllProfiles(
          data.filter(
            (pData) =>
              pData.name !== "default" && pData.name !== "WisGate Edge Pro",
          ),
        );
      })
      .catch((err) => {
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
              .filter((tbDevice) => !tbDevice.name.includes("Gateway"))
              .map(async (tbDevice) => {
                const lTData = await getLastTelemetry(
                  tbDevice.id.entityType,
                  tbDevice.id.id,
                );

                //const mockSOS = ['true', 'false'];

                return {
                  deviceName: tbDevice.name || "Unknown",
                  devEUI: lTData.devEUI?.[0]?.value ?? null,
                  sos_active: lTData.sos_active === "true",
                  is_moving: lTData.is_moving?.[0]?.value === "true",
                  operating_mode: lTData.operating_mode?.[0]?.value ?? null,
                  battery_percent:
                    Number(lTData.battery_percent?.[0]?.value) || 0,
                  temperature: Number(lTData.temperature?.[0]?.value) || 0,
                  gatewayTime: lTData.gatewayTime?.[0]?.value
                    ? new Date(lTData.gatewayTime[0].value).toISOString()
                    : null,
                };
              }),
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

  useEffect(() => {
    const unsubscribe = subscribeToDeviceUpdates((data) => {
      const time = data.telemetry.gatewayTime?.[0]?.[1];

      if (data.telemetry.sos_active?.[0]?.[1] === "true")
        setSosDismissed(new Set());
      if (
        time !== undefined &&
        Date.now() - new Date(time).getTime() > 60 * 60 * 1000
      )
        setLostDismissed(new Set());

      setAllDevices((p) => {
        const newAllDevices = { ...p };
        for (const site in newAllDevices) {
          newAllDevices[site] = newAllDevices[site].map((d) => {
            if (d.devEUI === data.telemetry?.devEUI?.[0]?.[1]) {
              return {
                ...d,
                battery_percent: Number(
                  data.telemetry.battery_percent?.[0]?.[1],
                ),
                temperature: Number(data.telemetry.temperature?.[0]?.[1]),
                is_moving: data.telemetry.is_moving?.[0]?.[1] === "true",
                sos_active: data.telemetry.sos_active?.[0]?.[1] === "true",
                operating_mode: data.telemetry.operating_mode?.[0]?.[1],
                gatewayTime: new Date(
                  data.telemetry.gatewayTime?.[0]?.[1],
                ).toISOString(),
                deviceName: data.telemetry.deviceName?.[0]?.[1],
              };
            }
            return d;
          });
        }
        return newAllDevices;
      });
    });

    return () => {
      unsubscribe();
    };
  }, []);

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
              onDismissedSos={onDismissedSos}
              scrollToDevice={scrollToDevice}
              lostDev={lostDev}
              onDismissedLost={onDismissedLost}
              currentSite={currentSite}
              employeeMap={employeeMap}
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
  );
}

export default App;
