import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, StatusBar, Alert, ScrollView,
} from 'react-native';
import { fetchEvents } from '../services/graphService';
import { refreshToken, signOut, isTokenExpired } from '../services/authService';
import EventCard from '../components/EventCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EventDetailScreen from './EventDetailScreen';
import { theme } from '../theme/theme';

const EventsScreen = ({ authState, setAuthState, onCreateEvent, onSignOut }) => {
  const [events, setEvents]               = useState([]);
  const [loading, setLoading]             = useState(true);
  const [refreshing, setRefreshing]       = useState(false);
  const [error, setError]                 = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Always read latest authState without stale closure
  const authStateRef = useRef(authState);
  useEffect(() => { authStateRef.current = authState; }, [authState]);

  const getValidToken = useCallback(async () => {
    const current = authStateRef.current;
    if (isTokenExpired(current.accessTokenExpirationDate)) {
      const refreshed = await refreshToken(current.refreshToken);
      setAuthState(refreshed);
      authStateRef.current = refreshed;
      return refreshed.accessToken;
    }
    return current.accessToken;
  }, [setAuthState]);

  const loadEvents = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const token = await getValidToken();
      const data  = await fetchEvents(token);
      setEvents(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [getValidToken]);

  useEffect(() => { loadEvents(); }, [loadEvents]);

  // Pass a refresh callback to CreateEventScreen so list updates after create
  const handleCreateEvent = useCallback(() => {
    onCreateEvent(() => loadEvents(true));
  }, [onCreateEvent, loadEvents]);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out', style: 'destructive',
        onPress: async () => { await signOut(); onSignOut(); },
      },
    ]);
  };

  if (selectedEvent) {
    return (
      <EventDetailScreen
        event={selectedEvent}
        authState={authState}
        setAuthState={setAuthState}
        onBack={() => setSelectedEvent(null)}
        onDeleted={() => { setSelectedEvent(null); loadEvents(true); }}
        onUpdated={() => { setSelectedEvent(null); loadEvents(true); }}
      />
    );
  }

  if (loading) return <LoadingSpinner message="Loading your calendar..." />;

  const refreshControl = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={() => loadEvents(true)}
      colors={[theme.colors.primary]}
      tintColor={theme.colors.primary}
    />
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={theme.colors.primaryDark} />

      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>My Calendar</Text>
          <Text style={styles.headerSub}>Upcoming events</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.addButton} onPress={handleCreateEvent}>
            <Text style={styles.addButtonText}>+</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
            <Text style={styles.signOutText}>↪</Text>
          </TouchableOpacity>
        </View>
      </View>

      {error ? (
        <ScrollView contentContainerStyle={styles.centerContent} refreshControl={refreshControl}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => loadEvents()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </ScrollView>
      ) : events.length === 0 ? (
        <ScrollView contentContainerStyle={styles.centerContent} refreshControl={refreshControl}>
          <Text style={styles.emptyIcon}>📭</Text>
          <Text style={styles.emptyTitle}>No upcoming events</Text>
          <Text style={styles.emptySubtitle}>
            Your next 30 days are clear.{'\n'}Tap + to create an event.{'\n\n'}Pull down to refresh.
          </Text>
        </ScrollView>
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <EventCard event={item} onPress={(ev) => setSelectedEvent(ev)} />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
          ListHeaderComponent={
            <Text style={styles.eventCount}>
              {events.length} event{events.length !== 1 ? 's' : ''} coming up
            </Text>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    backgroundColor: theme.colors.primary, paddingTop: 52,
    paddingBottom: theme.spacing.lg, paddingHorizontal: theme.spacing.lg,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end',
  },
  headerTitle: { fontSize: 28, fontWeight: '700', color: theme.colors.white, letterSpacing: -0.5 },
  headerSub:   { fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  headerActions: { flexDirection: 'row', gap: theme.spacing.sm, alignItems: 'center' },
  addButton: {
    width: 40, height: 40, borderRadius: theme.radius.full,
    backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center',
  },
  addButtonText: { fontSize: 24, color: theme.colors.white, lineHeight: 28, fontWeight: '300' },
  signOutBtn: {
    width: 40, height: 40, borderRadius: theme.radius.full,
    backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center',
  },
  signOutText:  { fontSize: 18, color: theme.colors.white },
  listContent:  { paddingTop: theme.spacing.md, paddingBottom: theme.spacing.xl },
  eventCount: {
    fontSize: 12, color: theme.colors.textMuted, paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.sm, textTransform: 'uppercase', letterSpacing: 0.8, fontWeight: '600',
  },
  centerContent: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: theme.spacing.xl, paddingVertical: theme.spacing.xxl,
  },
  emptyIcon:     { fontSize: 56, marginBottom: theme.spacing.lg },
  emptyTitle:    { fontSize: 20, fontWeight: '600', color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
  emptySubtitle: { fontSize: 14, color: theme.colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  errorIcon:     { fontSize: 48, marginBottom: theme.spacing.md },
  errorText:     { fontSize: 14, color: theme.colors.error, textAlign: 'center', marginBottom: theme.spacing.lg },
  retryBtn: {
    backgroundColor: theme.colors.primary, paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.sm, borderRadius: theme.radius.full,
  },
  retryText: { color: theme.colors.white, fontWeight: '600' },
});

export default EventsScreen;
