import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { theme } from '../theme/theme';

const IST = 'Asia/Kolkata';

const parse = (str) => {
  if (!str) return null;
 
  const clean = str.replace(/Z$/, '').replace(/([+-]\d{2}:\d{2})$/, '');
  return new Date(clean + 'Z');
};

const fmt = (str, opts) => {
  const d = parse(str);
  if (!d) return '';
  return new Intl.DateTimeFormat('en-US', { ...opts, timeZone: IST }).format(d);
};

const getWeekday = (str) => fmt(str, { weekday: 'short' });
const getDay     = (str) => fmt(str, { day: 'numeric' });
const getMonth   = (str) => fmt(str, { month: 'short' }).toUpperCase();
const getTime    = (str) => fmt(str, { hour: 'numeric', minute: '2-digit', hour12: true });

const WEEKDAY_COLORS = {
  Sun: '#D13438', Mon: '#0078D4', Tue: '#1A8C4E',
  Wed: '#8764B8', Thu: '#E08000', Fri: '#038387', Sat: '#C43E1C',
};

const EventCard = ({ event, onPress }) => {
  const isAllDay = !event.start?.dateTime;
  const startStr = event.start?.dateTime || event.start?.date;
  const endStr   = event.end?.dateTime   || null;

  const weekday     = getWeekday(startStr);
  const day         = getDay(startStr);
  const month       = getMonth(startStr);
  const accentColor = WEEKDAY_COLORS[weekday] || theme.colors.primary;

  const timeStr = isAllDay
    ? 'All day'
    : endStr
      ? `${getTime(startStr)} – ${getTime(endStr)}`
      : getTime(startStr);

  return (
    <TouchableOpacity style={styles.card} onPress={() => onPress?.(event)} activeOpacity={0.7}>
      <View style={[styles.strip, { backgroundColor: accentColor }]} />

      <View style={styles.dateCol}>
        <Text style={[styles.weekday, { color: accentColor }]}>{weekday}</Text>
        <Text style={styles.dayNum}>{day}</Text>
        <Text style={styles.monthTxt}>{month}</Text>
      </View>

      <View style={styles.sep} />

      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={1}>{event.subject}</Text>
        <Text style={styles.time}>{timeStr}</Text>
        {event.location?.displayName ? (
          <Text style={styles.location} numberOfLines={1}>
            📍 {event.location.displayName}
          </Text>
        ) : null}
      </View>

      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    marginHorizontal: theme.spacing.md, marginVertical: 5,
    overflow: 'hidden', ...theme.shadow.sm,
  },
  strip:    { width: 4, alignSelf: 'stretch' },
  dateCol: {
    width: 54, alignItems: 'center', justifyContent: 'center',
    paddingVertical: theme.spacing.md, paddingLeft: theme.spacing.sm,
  },
  weekday:  { fontSize: 10, fontWeight: '700', letterSpacing: 0.5, marginBottom: 1 },
  dayNum:   { fontSize: 22, fontWeight: '800', color: theme.colors.textPrimary, lineHeight: 24 },
  monthTxt: { fontSize: 9, fontWeight: '600', color: theme.colors.textMuted, letterSpacing: 0.8, marginTop: 1 },
  sep:      { width: 1, height: 40, backgroundColor: theme.colors.border, marginHorizontal: theme.spacing.sm },
  content:  { flex: 1, paddingVertical: theme.spacing.md, paddingRight: theme.spacing.xs },
  title:    { fontSize: 14, fontWeight: '600', color: theme.colors.textPrimary, marginBottom: 2 },
  time:     { fontSize: 12, color: theme.colors.primary, fontWeight: '500', marginBottom: 2 },
  location: { fontSize: 11, color: theme.colors.textSecondary },
  chevron:  { fontSize: 22, color: theme.colors.textMuted, paddingRight: theme.spacing.sm, fontWeight: '300' },
});

export default EventCard;
