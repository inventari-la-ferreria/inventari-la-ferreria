export const API_URL = "https://gery.myqnapcloud.com/api";

export const checkApiHealth = async (): Promise<boolean> => {
    try {
        const response = await fetch(`${API_URL}/test`);
        return response.ok;
    } catch (error) {
        console.error("Health check failed:", error);
        return false;
    }
};
