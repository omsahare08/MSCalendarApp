/**
 * App.jsx — Fixed
 *
 * LoginScreen owns the signIn() call and returns the full result via
 * onLoginSuccess(result). App.jsx just stores that result and navigates.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';

import { signOut, loadStoredAuth } from './src/services/authService';
import EventsScreen      from './src/screens/EventsScreen';
import CreateEventScreen from './src/screens/CreateEventScreen';
import LoginScreen       from './src/screens/LoginScreen';
import { theme }         from './src/theme/theme';

const SCREEN = {
  LOADING:      'LOADING',
  LOGIN:        'LOGIN',
  EVENTS:       'EVENTS',
  CREATE_EVENT: 'CREATE_EVENT',
};

export default function App() {
  const [screen, setScreen]       = useState(SCREEN.LOADING);
  const [authState, setAuthState] = useState(null);

  // Restore saved session from AsyncStorage on cold start
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const stored = await loadStoredAuth();
        if (stored?.accessToken) {
          setAuthState(stored);
          setScreen(SCREEN.EVENTS);
        } else {
          setScreen(SCREEN.LOGIN);
        }
      } catch {
        setScreen(SCREEN.LOGIN);
      }
    };
    restoreSession();
  }, []);

  // LoginScreen calls signIn() itself and passes back the full result
  const handleLoginSuccess = useCallback((result) => {
    setAuthState(result);
    setScreen(SCREEN.EVENTS);
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut();
    setAuthState(null);
    setScreen(SCREEN.LOGIN);
  }, []);

  const [createSuccessCallback, setCreateSuccessCallback] = useState(null);

  const handleCreateEvent = useCallback((onSuccessCallback) => {
    setCreateSuccessCallback(() => onSuccessCallback);
    setScreen(SCREEN.CREATE_EVENT);
  }, []);

  const handleCreateSuccess = useCallback(() => {
    setScreen(SCREEN.EVENTS);
    if (createSuccessCallback) {
      createSuccessCallback();
      setCreateSuccessCallback(null);
    }
  }, [createSuccessCallback]);

  const handleCreateCancel = useCallback(() => {
    setCreateSuccessCallback(null);
    setScreen(SCREEN.EVENTS);
  }, []);

  if (screen === SCREEN.LOADING) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (screen === SCREEN.LOGIN) {
    // Matches LoginScreen's expected prop: onLoginSuccess(result)
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  if (screen === SCREEN.CREATE_EVENT) {
    return (
      <CreateEventScreen
        authState={authState}
        setAuthState={setAuthState}
        onSuccess={handleCreateSuccess}
        onCancel={handleCreateCancel}
      />
    );
  }

  return (
    <EventsScreen
      authState={authState}
      setAuthState={setAuthState}
      onCreateEvent={handleCreateEvent}
      onSignOut={handleSignOut}
    />
  );
}

const styles = StyleSheet.create({
  centered: {
    flex:            1,
    alignItems:      'center',
    justifyContent:  'center',
    backgroundColor: theme.colors.background,
  },
});