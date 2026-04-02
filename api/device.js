const BASE_URL = import.meta.env.BASE_URL
const BEARER_TOKEN = import.meta.env.BEARER_TOKEN

//All API endpoints for devices
export {
    getDeviceProfile //parameters: activeOnly
};

const getDeviceProfile = async(activeOnly) => {
    try{
        const response = fetch(`${BASE_URL}/api/deviceProfile/names?activeOnly={$activeOnly}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${BEARER_TOKEN}`
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();

    }catch(error){
        console.error("Error fetching device profiles:", error);
        throw error;
    }
}