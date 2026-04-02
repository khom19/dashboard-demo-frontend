//All API endpoints
export {
    loginThingsBoard,
    getDeviceProfile //parameters: activeOnly
};

const BASE_URL = import.meta.env.VITE_BASE_URL;
const USERNAME = import.meta.env.VITE_TB_USERNAME;
const PASSWORD = import.meta.env.VITE_TB_PASSWORD;
let currentToken = null;

const loginThingsBoard = async() => {
    try{
        const response = await fetch(`${BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                username: USERNAME,
                password: PASSWORD
            })
        })
        if (!response.ok) {
            throw new Error(`Login failed! status: ${response.status}`);
        }

        const data = await response.json();
        currentToken = data.token;
        
        return currentToken;
    }catch (error) {
        console.error("Error logging in to ThingsBoard:", error);
        throw error;
    }
};

const getDeviceProfile = async(activeOnly) => {
    try{
        if(!currentToken){
            await loginThingsBoard();
        }

        const response = await fetch(`${BASE_URL}/api/deviceProfile/names?activeOnly=${activeOnly}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            }
        });

        if (response.status === 401) {
            await loginThingsBoard();
            const retryResponse = await fetch(`${BASE_URL}/api/deviceProfile/names?activeOnly=${activeOnly}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${currentToken}`
                }
            });
            return await retryResponse.json();
        }

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();

    }catch(error){
        console.error("Error fetching device profiles:", error);
        throw error;
    }
}