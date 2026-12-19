const KEY = 'token';
const USER = 'user';

export const getToken = () => localStorage.getItem(KEY);
export const setToken = (token) => localStorage.setItem(KEY, token);

export const getUser = () => {
    try {
        return JSON.parse(localStorage.getItem(USER));
    } catch {
        return null;
    }
};
export const setUser = (user) => localStorage.setItem(USER, JSON.stringify(user));
export const getRole = () => getUser()?.role ?? null;

export const clearAuth = () => {
    localStorage.removeItem(KEY);
    localStorage.removeItem(USER);
};
