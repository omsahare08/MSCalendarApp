import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, StatusBar, ActivityIndicator, Modal,
} from 'react-native';
import { createEvent, buildEventPayload } from '../services/graphService';
import { refreshToken, isTokenExpired } from '../services/authService';
import { theme } from '../theme/theme';

// ─── Date/Time helpers ────────────────────────────────────────────────────────
const pad2  = (n) => String(n).padStart(2, '0');
const MONTHS_LONG  = ['January','February','March','April','May','June',
                      'July','August','September','October','November','December'];
const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun',
                      'Jul','Aug','Sep','Oct','Nov','Dec'];
const WEEKDAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

const getDaysInMonth = (year, month) => new Date(year, month, 0).getDate();
const getFirstDayOfMonth = (year, month) => new Date(year, month - 1, 1).getDay();

const todayObj = () => {
  const d = new Date();
  return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
};
const toDateStr = ({ year, month, day }) =>
  `${year}-${pad2(month)}-${pad2(day)}`;
const toTimeStr = (hour24, minute) =>
  `${pad2(hour24)}:${pad2(minute)}`;

// Returns next round hour as { hour24, minute, displayHour, ampm }
const roundedHour = (offsetHours = 1) => {
  const d = new Date();
  const h = (d.getHours() + offsetHours) % 24;
  return { hour24: h, minute: 0 };
};

// ─── Calendar Grid Picker ─────────────────────────────────────────────────────
const CalendarPicker = ({ value, onChange, onClose }) => {
  const [view, setView] = useState({ year: value.year, month: value.month });

  const prevMonth = () => {
    setView(v => {
      if (v.month === 1) return { year: v.year - 1, month: 12 };
      return { year: v.year, month: v.month - 1 };
    });
  };
  const nextMonth = () => {
    setView(v => {
      if (v.month === 12) return { year: v.year + 1, month: 1 };
      return { year: v.year, month: v.month + 1 };
    });
  };

  const daysInMonth  = getDaysInMonth(view.year, view.month);
  const firstWeekday = getFirstDayOfMonth(view.year, view.month);
  const cells        = Array.from({ length: firstWeekday + daysInMonth });

  const today = todayObj();
  const isToday  = (d) => d === today.day && view.month === today.month && view.year === today.year;
  const isSelected = (d) => d === value.day && view.month === value.month && view.year === value.year;

  return (
    <View style={cal.container}>
      {/* Month nav */}
      <View style={cal.header}>
        <TouchableOpacity style={cal.navBtn} onPress={prevMonth}>
          <Text style={cal.navTxt}>‹</Text>
        </TouchableOpacity>
        <Text style={cal.monthYear}>
          {MONTHS_LONG[view.month - 1]} {view.year}
        </Text>
        <TouchableOpacity style={cal.navBtn} onPress={nextMonth}>
          <Text style={cal.navTxt}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Weekday headers */}
      <View style={cal.weekRow}>
        {WEEKDAYS.map(d => (
          <Text key={d} style={cal.weekHdr}>{d}</Text>
        ))}
      </View>

      {/* Day cells */}
      <View style={cal.grid}>
        {cells.map((_, idx) => {
          const day = idx - firstWeekday + 1;
          const valid = day >= 1 && day <= daysInMonth;
          if (!valid) return <View key={idx} style={cal.cell} />;

          const todayCell     = isToday(day);
          const selectedCell  = isSelected(day);

          return (
            <TouchableOpacity
              key={idx}
              style={[
                cal.cell,
                todayCell && cal.todayCell,
                selectedCell && cal.selectedCell,
              ]}
              onPress={() => {
                onChange({ year: view.year, month: view.month, day });
                onClose();
              }}
            >
              <Text style={[
                cal.dayTxt,
                todayCell && cal.todayTxt,
                selectedCell && cal.selectedTxt,
              ]}>
                {day}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

// ─── Clock Face Time Picker ───────────────────────────────────────────────────
const ClockPicker = ({ value, onChange, onClose }) => {
  const [mode, setMode]  = useState('hour');  // 'hour' | 'minute'
  const [ampm, setAmpm]  = useState(value.hour24 < 12 ? 'AM' : 'PM');

  const displayHour = value.hour24 === 0 ? 12
    : value.hour24 > 12 ? value.hour24 - 12
    : value.hour24;
  const displayMin  = value.minute;

  const setHour = (h12) => {
    let h24 = h12 % 12;
    if (ampm === 'PM') h24 += 12;
    onChange({ ...value, hour24: h24 });
    setMode('minute');
  };
  const setMinute = (m) => {
    onChange({ ...value, minute: m });
    onClose();
  };
  const toggleAmpm = (val) => {
    setAmpm(val);
    let h24 = value.hour24;
    if (val === 'PM' && h24 < 12) h24 += 12;
    if (val === 'AM' && h24 >= 12) h24 -= 12;
    onChange({ ...value, hour24: h24 });
  };

  // Compute position on clock face (radius = 110)
  const R = 100;
  const items = mode === 'hour'
    ? Array.from({ length: 12 }, (_, i) => i + 1)
    : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

  const getPos = (idx, total) => {
    const angle = ((idx / total) * 2 * Math.PI) - Math.PI / 2;
    return {
      x: Math.round(R * Math.cos(angle)),
      y: Math.round(R * Math.sin(angle)),
    };
  };

  const isActiveHour = (h) => displayHour === h;
  const isActiveMin  = (m) => displayMin  === m;

  return (
    <View style={clk.container}>
      {/* Digital display */}
      <View style={clk.display}>
        <TouchableOpacity onPress={() => setMode('hour')}>
          <Text style={[clk.displayNum, mode === 'hour' && clk.displayActive]}>
            {pad2(displayHour)}
          </Text>
        </TouchableOpacity>
        <Text style={clk.displayColon}>:</Text>
        <TouchableOpacity onPress={() => setMode('minute')}>
          <Text style={[clk.displayNum, mode === 'minute' && clk.displayActive]}>
            {pad2(displayMin)}
          </Text>
        </TouchableOpacity>
        {/* AM/PM toggle */}
        <View style={clk.ampmBox}>
          {['AM','PM'].map(a => (
            <TouchableOpacity
              key={a}
              style={[clk.ampmBtn, ampm === a && clk.ampmActive]}
              onPress={() => toggleAmpm(a)}
            >
              <Text style={[clk.ampmTxt, ampm === a && clk.ampmActiveTxt]}>{a}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Mode label */}
      <Text style={clk.modeLabel}>
        {mode === 'hour' ? 'Select hour' : 'Select minutes'}
      </Text>

      {/* Clock face */}
      <View style={clk.face}>
        {/* Center dot */}
        <View style={clk.centerDot} />

        {items.map((item, idx) => {
          const pos    = getPos(idx, items.length);
          const active = mode === 'hour' ? isActiveHour(item) : isActiveMin(item);

          return (
            <TouchableOpacity
              key={item}
              style={[
                clk.numBtn,
                {
                  transform: [
                    { translateX: pos.x - 20 },
                    { translateY: pos.y - 20 },
                  ],
                },
                active && clk.numBtnActive,
              ]}
              onPress={() => mode === 'hour' ? setHour(item) : setMinute(item)}
            >
              <Text style={[clk.numTxt, active && clk.numTxtActive]}>
                {mode === 'hour' ? item : pad2(item)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity style={clk.doneBtn} onPress={onClose}>
        <Text style={clk.doneTxt}>Done</Text>
      </TouchableOpacity>
    </View>
  );
};

// ─── Field wrapper ────────────────────────────────────────────────────────────
const Field = ({ label, required, error, children }) => (
  <View style={styles.fieldGroup}>
    <Text style={styles.label}>
      {label}{required && <Text style={styles.req}> *</Text>}
    </Text>
    {children}
    {error ? <Text style={styles.errTxt}>{error}</Text> : null}
  </View>
);

// ─── Main Screen ──────────────────────────────────────────────────────────────
const CreateEventScreen = ({ authState, setAuthState, onSuccess, onCancel }) => {
  const [title, setTitle]         = useState('');
  const [date, setDate]           = useState(todayObj());
  const [startT, setStartT]       = useState(roundedHour(1));
  const [endT, setEndT]           = useState(roundedHour(2));
  const [location, setLocation]   = useState('');
  const [desc, setDesc]           = useState('');
  const [loading, setLoading]     = useState(false);
  const [errors, setErrors]       = useState({});

  const [showDatePicker, setShowDatePicker]   = useState(false);
  const [showStartClock, setShowStartClock]   = useState(false);
  const [showEndClock, setShowEndClock]       = useState(false);

  const fmtDate = (d) =>
    `${WEEKDAYS[new Date(d.year, d.month - 1, d.day).getDay()]}, ${d.day} ${MONTHS_SHORT[d.month - 1]} ${d.year}`;

  const fmtTime = ({ hour24, minute }) => {
    const ampm = hour24 < 12 ? 'AM' : 'PM';
    const h    = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24;
    return `${pad2(h)}:${pad2(minute)} ${ampm}`;
  };

  const validate = useCallback(() => {
    const e = {};
    if (!title.trim()) e.title = 'Title is required';
    const s = startT.hour24 * 60 + startT.minute;
    const en = endT.hour24   * 60 + endT.minute;
    if (s >= en) e.endTime = 'End time must be after start time';
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [title, startT, endT]);

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      let token = authState.accessToken;
      if (isTokenExpired(authState.accessTokenExpirationDate)) {
        const refreshed = await refreshToken(authState.refreshToken);
        setAuthState(refreshed);
        token = refreshed.accessToken;
      }
      const payload = buildEventPayload({
        title:       title.trim(),
        startDate:   toDateStr(date),
        startTime:   toTimeStr(startT.hour24, startT.minute),
        endDate:     toDateStr(date),
        endTime:     toTimeStr(endT.hour24, endT.minute),
        location:    location.trim(),
        description: desc.trim(),
      });
      const created = await createEvent(token, payload);
      if (!created?.id) throw new Error('No event ID returned — event may not have been saved.');
      Alert.alert('Event Created', `"${title.trim()}" added to your calendar.`,
        [{ text: 'OK', onPress: onSuccess }]);
    } catch (err) {
      Alert.alert('Failed to Create Event', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={theme.colors.primaryDark} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
          <Text style={styles.cancelTxt}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Event</Text>
        <TouchableOpacity
          style={[styles.saveBtn, loading && styles.saveBtnOff]}
          onPress={handleSubmit} disabled={loading}
        >
          {loading
            ? <ActivityIndicator color={theme.colors.white} size="small" />
            : <Text style={styles.saveTxt}>Save</Text>
          }
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <Field label="TITLE" required error={errors.title}>
          <TextInput
            style={[styles.input, styles.titleInput, errors.title && styles.inputErr]}
            placeholder="Add a title"
            placeholderTextColor={theme.colors.textMuted}
            value={title}
            onChangeText={(v) => { setTitle(v); setErrors(e => ({ ...e, title: null })); }}
            maxLength={200}
          />
        </Field>

        {/* Date */}
        <Field label="DATE" required>
          <TouchableOpacity style={styles.pickerBtn} onPress={() => setShowDatePicker(true)}>
            <View style={styles.pickerBtnLeft}>
              <Text style={styles.pickerIcon}>📅</Text>
              <Text style={styles.pickerValue}>{fmtDate(date)}</Text>
            </View>
            <Text style={styles.pickerChev}>›</Text>
          </TouchableOpacity>
        </Field>

        {/* Start Time */}
        <Field label="START TIME" required>
          <TouchableOpacity style={styles.pickerBtn} onPress={() => setShowStartClock(true)}>
            <View style={styles.pickerBtnLeft}>
              <Text style={styles.pickerIcon}>🕐</Text>
              <Text style={styles.pickerValue}>{fmtTime(startT)}</Text>
            </View>
            <Text style={styles.pickerChev}>›</Text>
          </TouchableOpacity>
        </Field>

        {/* End Time */}
        <Field label="END TIME" required error={errors.endTime}>
          <TouchableOpacity
            style={[styles.pickerBtn, errors.endTime && styles.pickerBtnErr]}
            onPress={() => setShowEndClock(true)}
          >
            <View style={styles.pickerBtnLeft}>
              <Text style={styles.pickerIcon}>🕔</Text>
              <Text style={styles.pickerValue}>{fmtTime(endT)}</Text>
            </View>
            <Text style={styles.pickerChev}>›</Text>
          </TouchableOpacity>
        </Field>

        {/* Location */}
        <Field label="LOCATION">
          <TextInput
            style={styles.input}
            placeholder="Add a location"
            placeholderTextColor={theme.colors.textMuted}
            value={location}
            onChangeText={setLocation}
          />
        </Field>

        {/* Description */}
        <Field label="DESCRIPTION">
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Add notes or description"
            placeholderTextColor={theme.colors.textMuted}
            value={desc}
            onChangeText={setDesc}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </Field>
      </ScrollView>

      {/* Date Picker Modal */}
      <Modal visible={showDatePicker} transparent animationType="slide" onRequestClose={() => setShowDatePicker(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowDatePicker(false)} />
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Date</Text>
            <TouchableOpacity onPress={() => setShowDatePicker(false)}>
              <Text style={styles.modalDone}>Done</Text>
            </TouchableOpacity>
          </View>
          <CalendarPicker
            value={date}
            onChange={setDate}
            onClose={() => setShowDatePicker(false)}
          />
        </View>
      </Modal>

      {/* Start Clock Modal */}
      <Modal visible={showStartClock} transparent animationType="slide" onRequestClose={() => setShowStartClock(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowStartClock(false)} />
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Start Time</Text>
            <TouchableOpacity onPress={() => setShowStartClock(false)}>
              <Text style={styles.modalDone}>Done</Text>
            </TouchableOpacity>
          </View>
          <ClockPicker
            value={startT}
            onChange={setStartT}
            onClose={() => setShowStartClock(false)}
          />
        </View>
      </Modal>

      {/* End Clock Modal */}
      <Modal visible={showEndClock} transparent animationType="slide" onRequestClose={() => setShowEndClock(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowEndClock(false)} />
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>End Time</Text>
            <TouchableOpacity onPress={() => setShowEndClock(false)}>
              <Text style={styles.modalDone}>Done</Text>
            </TouchableOpacity>
          </View>
          <ClockPicker
            value={endT}
            onChange={setEndT}
            onClose={() => setShowEndClock(false)}
          />
        </View>
      </Modal>
    </View>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: theme.colors.background },
  header: {
    backgroundColor: theme.colors.primary, paddingTop: 52,
    paddingBottom: theme.spacing.md, paddingHorizontal: theme.spacing.lg,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 18, fontWeight: '600', color: theme.colors.white },
  cancelBtn:   { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  cancelTxt:   { color: 'rgba(255,255,255,0.85)', fontSize: 18 },
  saveBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs, borderRadius: theme.radius.full,
    minWidth: 60, alignItems: 'center',
  },
  saveBtnOff:  { opacity: 0.6 },
  saveTxt:     { color: theme.colors.white, fontWeight: '600', fontSize: 15 },
  scroll:      { flex: 1 },
  scrollContent: { padding: theme.spacing.lg, paddingBottom: 60 },
  fieldGroup:  { marginBottom: theme.spacing.md },
  label: {
    fontSize: 11, fontWeight: '700', color: theme.colors.textMuted,
    letterSpacing: 1, marginBottom: 6,
  },
  req:         { color: theme.colors.error },
  input: {
    backgroundColor: theme.colors.surface, borderWidth: 1,
    borderColor: theme.colors.border, borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md, paddingVertical: 12,
    fontSize: 15, color: theme.colors.textPrimary, ...theme.shadow.sm,
  },
  titleInput:  { fontSize: 18, fontWeight: '500', paddingVertical: 14 },
  inputErr:    { borderColor: theme.colors.error },
  textArea:    { height: 90, paddingTop: 10 },
  errTxt:      { fontSize: 11, color: theme.colors.error, marginTop: 4 },
  pickerBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: theme.colors.surface, borderWidth: 1,
    borderColor: theme.colors.border, borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md, paddingVertical: 14,
    ...theme.shadow.sm,
  },
  pickerBtnErr: { borderColor: theme.colors.error },
  pickerBtnLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickerIcon:  { fontSize: 18 },
  pickerValue: { fontSize: 15, fontWeight: '500', color: theme.colors.textPrimary },
  pickerChev:  { fontSize: 20, color: theme.colors.textMuted, fontWeight: '300' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  modalSheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingBottom: 32, ...theme.shadow.md,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: theme.spacing.lg, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  modalTitle:  { fontSize: 16, fontWeight: '700', color: theme.colors.textPrimary },
  modalDone:   { fontSize: 15, fontWeight: '600', color: theme.colors.primary },
});

// ─── Calendar styles ──────────────────────────────────────────────────────────
const cal = StyleSheet.create({
  container:  { padding: theme.spacing.md },
  header: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 12,
  },
  navBtn:     { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  navTxt:     { fontSize: 24, color: theme.colors.primary, fontWeight: '400' },
  monthYear:  { fontSize: 16, fontWeight: '700', color: theme.colors.textPrimary },
  weekRow: {
    flexDirection: 'row', justifyContent: 'space-around', marginBottom: 6,
  },
  weekHdr: {
    width: 36, textAlign: 'center', fontSize: 11,
    fontWeight: '700', color: theme.colors.textMuted, letterSpacing: 0.5,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: '14.28%', aspectRatio: 1,
    alignItems: 'center', justifyContent: 'center',
  },
  todayCell: {
    borderWidth: 1.5, borderColor: theme.colors.primary, borderRadius: 20,
  },
  selectedCell: {
    backgroundColor: theme.colors.primary, borderRadius: 20,
  },
  dayTxt:     { fontSize: 14, color: theme.colors.textPrimary, fontWeight: '500' },
  todayTxt:   { color: theme.colors.primary, fontWeight: '700' },
  selectedTxt:{ color: theme.colors.white, fontWeight: '700' },
});

// ─── Clock styles ─────────────────────────────────────────────────────────────
const FACE_SIZE = 240;

const clk = StyleSheet.create({
  container:  { alignItems: 'center', paddingVertical: theme.spacing.md },
  display: {
    flexDirection: 'row', alignItems: 'center',
    marginBottom: 8, gap: 4,
  },
  displayNum: {
    fontSize: 40, fontWeight: '200',
    color: theme.colors.textMuted, minWidth: 54, textAlign: 'center',
  },
  displayActive: { color: theme.colors.primary, fontWeight: '500' },
  displayColon: { fontSize: 36, color: theme.colors.textMuted, fontWeight: '200' },
  ampmBox: {
    borderWidth: 1, borderColor: theme.colors.border,
    borderRadius: theme.radius.md, overflow: 'hidden', marginLeft: 8,
  },
  ampmBtn: {
    paddingHorizontal: 10, paddingVertical: 6,
    backgroundColor: theme.colors.surface,
  },
  ampmActive:    { backgroundColor: theme.colors.primary },
  ampmTxt:       { fontSize: 13, fontWeight: '600', color: theme.colors.textSecondary },
  ampmActiveTxt: { color: theme.colors.white },
  modeLabel: {
    fontSize: 12, color: theme.colors.textMuted,
    marginBottom: 12, letterSpacing: 0.5,
  },
  face: {
    width: FACE_SIZE, height: FACE_SIZE,
    borderRadius: FACE_SIZE / 2,
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1, borderColor: theme.colors.border,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16, position: 'relative',
  },
  centerDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: theme.colors.primary,
    position: 'absolute',
  },
  numBtn: {
    position: 'absolute',
    width: 40, height: 40,
    borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
  },
  numBtnActive:  { backgroundColor: theme.colors.primary },
  numTxt:        { fontSize: 14, color: theme.colors.textPrimary, fontWeight: '500' },
  numTxtActive:  { color: theme.colors.white, fontWeight: '700' },
  doneBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingHorizontal: 48, paddingVertical: 12,
    marginTop: 4,
  },
  doneTxt: { color: theme.colors.white, fontWeight: '600', fontSize: 15 },
});

export default CreateEventScreen;
