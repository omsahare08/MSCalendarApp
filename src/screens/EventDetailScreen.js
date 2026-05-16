import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, StatusBar, ActivityIndicator,
} from 'react-native';
import { deleteEvent } from '../services/graphService';
import { refreshToken, isTokenExpired } from '../services/authService';
import EditEventScreen from './EditEventScreen';
import { theme } from '../theme/theme';

const IST = 'Asia/Kolkata';

const parse = (str) => {
  if (!str) return null;
  const clean = str.replace(/Z$/, '').replace(/([+-]\d{2}:\d{2})$/, '');
  return new Date(clean + 'Z');
};

const formatFullDate = (str) => {
  const d = parse(str);
  if (!d) return '';
  return d.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    timeZone: IST,
  });
};

const formatTime = (str) => {
  const d = parse(str);
  if (!d) return '';
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric', minute: '2-digit', hour12: true, timeZone: IST,
  });
};

const InfoRow = ({ icon, label, value }) => (
  <View style={styles.infoRow}>
    <View style={styles.infoIcon}>
      <Text style={styles.infoIconText}>{icon}</Text>
    </View>
    <View style={styles.infoContent}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  </View>
);

const EventDetailScreen = ({ event, authState, setAuthState, onBack, onDeleted, onUpdated }) => {
  const [deleting, setDeleting]   = useState(false);
  const [showEdit, setShowEdit]   = useState(false);

  // Show EditEventScreen inline
  if (showEdit) {
    return (
      <EditEventScreen
        event={event}
        authState={authState}
        setAuthState={setAuthState}
        onSuccess={() => {
          setShowEdit(false);
          onUpdated(); // refresh list + go back
        }}
        onCancel={() => setShowEdit(false)}
      />
    );
  }

  const isAllDay  = !event.start?.dateTime;
  const startStr  = event.start?.dateTime || (event.start?.date ? event.start.date + 'T00:00:00' : null);
  const endStr    = event.end?.dateTime || null;

  const startDate = startStr ? formatFullDate(startStr) : '';
  const startTime = isAllDay ? 'All day' : (startStr ? formatTime(startStr) : '');
  const endTime   = isAllDay ? '' : (endStr ? formatTime(endStr) : '');

  const handleDelete = () => {
    Alert.alert(
      'Delete Event',
      `Are you sure you want to delete "${event.subject}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              let token = authState.accessToken;
              if (isTokenExpired(authState.accessTokenExpirationDate)) {
                const refreshed = await refreshToken(authState.refreshToken);
                setAuthState(refreshed);
                token = refreshed.accessToken;
              }
              await deleteEvent(token, event.id);
              onDeleted();
            } catch (err) {
              Alert.alert('Delete Failed', err.message);
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={theme.colors.primaryDark} />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>Event Details</Text>
        {/* Edit button in header */}
        <TouchableOpacity style={styles.editBtn} onPress={() => setShowEdit(true)}>
          <Text style={styles.editBtnText}>Edit</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        <View style={styles.titleCard}>
          <View style={styles.titleAccent} />
          <Text style={styles.eventTitle}>{event.subject}</Text>
          {event.organizer?.emailAddress?.name ? (
            <Text style={styles.organizer}>Organized by {event.organizer.emailAddress.name}</Text>
          ) : null}
        </View>

        <View style={styles.detailsCard}>
          <InfoRow icon="📅" label="Date"     value={startDate} />
          <View style={styles.divider} />
          <InfoRow icon="🕐" label="Time"
            value={isAllDay ? 'All day' : `${startTime}${endTime ? ` – ${endTime}` : ''}`}
          />
          {event.location?.displayName ? (
            <><View style={styles.divider} />
            <InfoRow icon="📍" label="Location" value={event.location.displayName} /></>
          ) : null}
          <View style={styles.divider} />
          <InfoRow icon="🌐" label="Timezone" value="India Standard Time (IST)" />
        </View>

        {event.bodyPreview ? (
          <View style={styles.detailsCard}>
            <InfoRow icon="📝" label="Description" value={event.bodyPreview} />
          </View>
        ) : null}

        {/* Action buttons */}
        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.editFullBtn} onPress={() => setShowEdit(true)} activeOpacity={0.8}>
            <Text style={styles.editFullBtnText}>Edit Event</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.deleteBtn, deleting && styles.btnDisabled]}
            onPress={handleDelete} disabled={deleting} activeOpacity={0.8}
          >
            {deleting
              ? <ActivityIndicator color={theme.colors.white} size="small" />
              : <Text style={styles.deleteBtnText}>Delete</Text>
            }
          </TouchableOpacity>
        </View>

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: theme.colors.background },
  header: {
    backgroundColor:   theme.colors.primary,
    paddingTop:        52, paddingBottom: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    flexDirection:     'row', alignItems: 'center', justifyContent: 'space-between',
  },
  backBtn:            { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backText:           { color: theme.colors.white, fontSize: 22 },
  headerTitle: {
    fontSize: 18, fontWeight: '600', color: theme.colors.white,
    flex: 1, textAlign: 'center', marginHorizontal: theme.spacing.sm,
  },
  editBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: theme.radius.full,
  },
  editBtnText:        { color: theme.colors.white, fontWeight: '600', fontSize: 14 },
  scroll:             { flex: 1 },
  scrollContent: {
    padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl, gap: theme.spacing.md,
  },
  titleCard: {
    backgroundColor: theme.colors.surface, borderRadius: theme.radius.lg,
    padding: theme.spacing.lg, paddingLeft: theme.spacing.xl,
    ...theme.shadow.sm, overflow: 'hidden',
  },
  titleAccent: {
    position: 'absolute', left: 0, top: 0, bottom: 0, width: 4,
    backgroundColor: theme.colors.primary,
    borderTopLeftRadius: theme.radius.lg, borderBottomLeftRadius: theme.radius.lg,
  },
  eventTitle:  { fontSize: 22, fontWeight: '700', color: theme.colors.textPrimary, marginBottom: 6, letterSpacing: -0.3 },
  organizer:   { fontSize: 13, color: theme.colors.textSecondary },
  detailsCard: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.lg, padding: theme.spacing.md, ...theme.shadow.sm },
  infoRow:     { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: theme.spacing.sm, paddingHorizontal: theme.spacing.xs },
  infoIcon:    { width: 36, height: 36, backgroundColor: theme.colors.primaryLight, borderRadius: theme.radius.md, alignItems: 'center', justifyContent: 'center', marginRight: theme.spacing.md },
  infoIconText:{ fontSize: 16 },
  infoContent: { flex: 1, justifyContent: 'center' },
  infoLabel:   { fontSize: 11, fontWeight: '600', color: theme.colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 3 },
  infoValue:   { fontSize: 15, color: theme.colors.textPrimary, fontWeight: '500', lineHeight: 22 },
  divider:     { height: 1, backgroundColor: theme.colors.border, marginHorizontal: theme.spacing.xs },
  actionsRow:  { flexDirection: 'row', gap: theme.spacing.md, marginTop: theme.spacing.sm },
  editFullBtn: {
    flex: 1, height: 52, borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
    alignItems: 'center', justifyContent: 'center',
    ...theme.shadow.sm,
  },
  editFullBtnText: { color: theme.colors.white, fontSize: 16, fontWeight: '600' },
  deleteBtn: {
    flex: 1, height: 52, borderRadius: theme.radius.md,
    backgroundColor: theme.colors.error,
    alignItems: 'center', justifyContent: 'center',
    ...theme.shadow.sm,
  },
  btnDisabled:     { opacity: 0.5 },
  deleteBtnText:   { color: theme.colors.white, fontSize: 16, fontWeight: '600' },
});

export default EventDetailScreen;
