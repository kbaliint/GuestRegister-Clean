export const isDemo = import.meta.env.VITE_DEMO_MODE === 'true';
export const isMockAuth = isDemo && import.meta.env.VITE_AUTH_MODE !== 'keycloak';
