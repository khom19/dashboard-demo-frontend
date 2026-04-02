//All functions
export {
    getDeviceProfile //parameter: activeOnly 
};

const URL = import.meta.env.VITE_BACKEND_URL;

const getDeviceProfile = async (activeOnly) => {
    try {
        const response = await fetch(`${URL}/api/devices-profiles?activeOnly=${activeOnly}`);
        
        if (!response.ok) throw new Error("Network response was not ok");
        
        return await response.json();
    } catch (error) {
        console.error("Error fetching from my backend:", error);
        throw error;
    }
};