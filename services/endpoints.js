import { io } from "socket.io-client";

//All functions
export {
    getDeviceProfile, //parameter: activeOnly 
    getDevicesInprofile, //parameters: pageSize,page,type,deviceProfileId,active,textSearch,sortProperty,sortOrder
    getLastTelemetry, //parameters: entityType,entityId,keys,useStrictDataTypes
    subscribeToDeviceUpdates
};

const BACKEND_URL = window.location.origin;
//import.meta.env.VITE_BACKEND_URL
//window.location.origin;

const socket = io(BACKEND_URL);

const subscribeToDeviceUpdates = (callback) => {
    socket.on("device-update", (data) => {
        callback(data);
        // data.device -> device name
        // data.telemetry -> device telemetry
    });

    return () => {
        socket.off("device-update");
    };
};

const getDeviceProfile = async (activeOnly) => {
    try {
        const response = await fetch(`${BACKEND_URL}/api/devices-profiles?activeOnly=${activeOnly}`);
        
        if (!response.ok) throw new Error("Network response was not ok");

        return await response.json();
    } catch (error) {
        console.error("Error fetching from my backend:", error);
        throw error;
    }
};

const getDevicesInprofile = async (pageSize, page, type, deviceProfileId, active, textSearch, sortProperty, sortOrder) => {
    const url = new URL(`${BACKEND_URL}/api/all-devices-in-profile`);

    url.searchParams.append('pageSize', pageSize);
    url.searchParams.append('page', page);

    if (type) url.searchParams.append('type', type);
    if (deviceProfileId) url.searchParams.append('deviceProfileId', deviceProfileId);
    if (active !== undefined) url.searchParams.append('active', active); 
    if (textSearch) url.searchParams.append('textSearch', textSearch);
    if (sortProperty) url.searchParams.append('sortProperty', sortProperty);
    if (sortOrder) url.searchParams.append('sortOrder', sortOrder);

    try {
        const response = await fetch(url.toString());

        if (!response.ok) throw new Error("Network response was not ok");
        return await response.json();
    } catch (error) {
        console.error("Error fetching from my backend:", error);
        throw error;
    }
}

const getLastTelemetry = async (entityType, entityId, keys, useStrictDataTypes) => {
    const url = new URL(`${BACKEND_URL}/api/last-telemetry`);

    url.searchParams.append('entityType', entityType);
    url.searchParams.append('entityId', entityId);

    if (keys) url.searchParams.append('keys', keys);
    if (useStrictDataTypes) url.searchParams.append('useStrictDataTypes', useStrictDataTypes);

    try{
        const response = await fetch(url.toString());

        if (!response.ok) throw new Error("Network response was not ok");
        return await response.json();
    }catch(error){
        console.error("Error fetching from my backend:", error);
        throw error;
    }
}