import { authorize, refresh } from 'react-native-app-auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MS_CLIENT_ID } from '@env';

const AUTH_STORAGE_KEY = '@ms_auth_state';

const AUTH_CONFIG = {
  clientId: MS_CLIENT_ID,
  redirectUrl: 'msauth://com.mscalendarapp/callback',
  scopes: [
    'openid',
    'profile',
    'email',
    'offline_access',
    'Calendars.Read',
    'Calendars.ReadWrite',
  ],
  serviceConfiguration: {
    authorizationEndpoint:
      'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    tokenEndpoint:
      'https://login.microsoftonline.com/common/oauth2/v2.0/token',
  },
  additionalParameters: {
    prompt: 'select_account',
  },
};

const persistAuth = async (authResult) => {
  try {
    await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authResult));
  } catch (e) {
    console.warn('Failed to persist auth state:', e.message);
  }
};

export const loadStoredAuth = async () => {
  try {
    const stored = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch (e) {
    console.warn('Failed to load stored auth:', e.message);
    return null;
  }
};

export const signIn = async () => {
  try {
    const result = await authorize(AUTH_CONFIG);
    await persistAuth(result);
    return result;
  } catch (error) {
    throw new Error(`Sign in failed: ${error.message}`);
  }
};

export const refreshToken = async (refreshTokenValue) => {
  try {
    const result = await refresh(AUTH_CONFIG, {
      refreshToken: refreshTokenValue,
    });
    await persistAuth(result);
    return result;
  } catch (error) {
    throw new Error(`Token refresh failed: ${error.message}`);
  }
};

export const signOut = async () => {
  try {
    await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
  } catch (e) {
    console.warn('Failed to clear auth state on sign out:', e.message);
  }
};

export const isTokenExpired = (tokenExpirationDate) => {
  if (!tokenExpirationDate) return true;
  return new Date(tokenExpirationDate) <= new Date(Date.now() + 60_000);
};