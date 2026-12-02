import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import {
  Button,
  Card,
  Chip,
  Dialog,
  HelperText,
  IconButton,
  Portal,
  Snackbar,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { SlotWeather } from '../components/WeatherInfo';
import { BOOKING_DAYS_AHEAD, MAX_PERSONS } from '../constants';
import { addDays, formatDate, formatPrice, toIsoDate } from '../format';
import * as Haptics from 'expo-haptics';
import { addToCalendar } from '../services/calendar';
import { createBooking, FullError, listenSlots } from '../services/firebase';
import { cancelReminder, scheduleReminder } from '../services/notifications';
import { getForecast, getRideWeather } from '../services/weather';

const CALENDAR_SAVED = 'Retki lisätty kalenteriin.';

export default function BookingScreen({ navigation, route }) {
  const { ride } = route.params;
  const theme = useTheme();
  const capacity = ride.capacity ?? MAX_PERSONS;
  const startTimes = ride.startTimes ?? [];

  const [date, setDate] = useState(route.params.date ?? null);
  const [time, setTime] = useState(null);
  const [persons, setPersons] = useState(1);
  const [name, setName] = useState('');
  const [touched, setTouched] = useState(false);
  const [slots, setSlots] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmed, setConfirmed] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [forecast, setForecast] = useState(null);
  const [calendarStatus, setCalendarStatus] = useState('');

  // Varatut paikat päivittyvät reaaliajassa
  useEffect(
    () => listenSlots(ride.id, setSlots, () => setErrorMessage('Vapaiden paikkojen haku epäonnistui.')),
    [ride.id]
  );

  // Sää valitulle lähdölle. Haku on välimuistissa, joten se on nopea
  // retken tiedoista tultaessa. Virhe ei estä varaamista.
  useEffect(() => {
    if (!ride.start) return;
    let active = true;
    getForecast(ride.start.latitude, ride.start.longitude)
      .then((data) => active && setForecast(data))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [ride.id]);

  const slotWeather = forecast && date && time ? getRideWeather(forecast, date, time, ride.durationMin) : null;

  const minDate = toIsoDate(addDays(new Date(), 1));
  const maxDate = toIsoDate(addDays(new Date(), BOOKING_DAYS_AHEAD));

  const freeSeats = (d, t) => capacity - (slots[d]?.[t] ?? 0);
  const isDayFull = (d) => startTimes.every((t) => freeSeats(d, t) <= 0);

  // Täydet päivät harmaannetaan kalenterissa, valittu päivä korostetaan
  const markedDates = useMemo(() => {
    const marks = {};
    Object.keys(slots).forEach((d) => {
      if (isDayFull(d)) marks[d] = { disabled: true, disableTouchEvent: true };
    });
    if (date) marks[date] = { ...marks[date], selected: true, selectedColor: theme.colors.primary };
    return marks;
  }, [slots, date]);

  const seatsLeft = date && time ? freeSeats(date, time) : MAX_PERSONS;
  const maxPersons = Math.max(1, Math.min(MAX_PERSONS, seatsLeft));

  // Jos valittu lähtö täyttyy tai päivä vaihtuu, korjataan valinnat
  useEffect(() => {
    if (date && time && freeSeats(date, time) <= 0) setTime(null);
    if (persons > maxPersons) setPersons(maxPersons);
  }, [date, time, slots]);

  const nameError = name.trim().length < 2;
  const errors = {
    date: !date ? 'Valitse päivä kalenterista.' : '',
    time: !time ? 'Valitse lähtöaika.' : '',
    name: nameError ? 'Anna varaajan nimi (vähintään 2 merkkiä).' : '',
  };
  const isValid = !errors.date && !errors.time && !errors.name;

  const submit = async () => {
    setTouched(true);
    if (!isValid) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setSaving(true);
    const booking = {
      rideId: ride.id,
      rideName: ride.name,
      date,
      time,
      persons,
      customerName: name.trim(),
      durationMin: ride.durationMin,
      totalEur: persons * ride.priceEur,
    };

    // Muistutus ajastetaan ensin, jotta sen tunnus voidaan tallentaa varaukseen.
    // Jos lupaa ei anneta, varaus tehdään silti ilman muistutusta.
    let reminder = null;
    try {
      reminder = await scheduleReminder(booking);
    } catch {
      reminder = null;
    }

    try {
      await createBooking({ ...booking, notificationId: reminder?.id ?? null });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setConfirmed({ ...booking, reminderLabel: reminder?.label ?? null });
    } catch (error) {
      if (reminder) cancelReminder(reminder.id).catch(() => {});
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setErrorMessage(
        error instanceof FullError ? error.message : 'Varauksen tallennus epäonnistui. Yritä uudelleen.'
      );
    } finally {
      setSaving(false);
    }
  };

  const saveToCalendar = async () => {
    try {
      const saved = await addToCalendar(confirmed);
      if (saved) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setCalendarStatus(CALENDAR_SAVED);
      }
    } catch {
      setCalendarStatus('Kalenteriin lisääminen epäonnistui.');
    }
  };

  const goToMyBookings = () => {
    const tabs = navigation.getParent();
    setConfirmed(null);
    navigation.popToTop();
    tabs?.navigate('MyBookings');
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={100}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text variant="titleMedium" style={styles.heading}>1. Päivä</Text>
        <Card>
          <View style={styles.cardContent}>
            <Calendar
              firstDay={1}
              minDate={minDate}
              maxDate={maxDate}
              current={date ?? minDate}
              markedDates={markedDates}
              onDayPress={(day) => {
                Haptics.selectionAsync();
                setDate(day.dateString);
              }}
              enableSwipeMonths
              theme={{
                backgroundColor: theme.colors.surface,
                calendarBackground: theme.colors.surface,
                selectedDayBackgroundColor: theme.colors.primary,
                todayTextColor: theme.colors.secondary,
                arrowColor: theme.colors.primary,
                textDisabledColor: '#C9BFB5',
                monthTextColor: theme.colors.onSurface,
                textMonthFontWeight: '600',
              }}
            />
          </View>
        </Card>
        <HelperText type="error" visible={touched && Boolean(errors.date)}>{errors.date}</HelperText>

        <Text variant="titleMedium" style={styles.heading}>
          2. Lähtöaika{date ? `, ${formatDate(date)}` : ''}
        </Text>
        {date ? (
          <View style={styles.chips}>
            {startTimes.map((t) => {
              const free = freeSeats(date, t);
              return (
                <Chip
                  key={t}
                  icon="clock-outline"
                  selected={time === t}
                  disabled={free <= 0}
                  mode={time === t ? 'flat' : 'outlined'}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setTime(t);
                  }}
                  style={styles.chip}
                >
                  {free > 0 ? `${t} · ${free} vapaana` : `${t} · täynnä`}
                </Chip>
              );
            })}
          </View>
        ) : (
          <Text variant="bodyMedium" style={styles.muted}>Valitse ensin päivä.</Text>
        )}
        <HelperText type="error" visible={touched && Boolean(errors.time)}>{errors.time}</HelperText>

        {forecast && date && time && (
          <Card style={styles.weather} mode="outlined">
            <Card.Content>
              <Text variant="labelLarge" style={styles.muted}>Sää retken aikana</Text>
              {slotWeather ? (
                <SlotWeather time={time} weather={slotWeather} />
              ) : (
                <Text variant="bodyMedium" style={styles.muted}>
                  Sääennuste ei ole vielä saatavilla tälle päivälle.
                </Text>
              )}
            </Card.Content>
          </Card>
        )}

        <Text variant="titleMedium" style={styles.heading}>3. Ratsastajat</Text>
        <View style={styles.stepper}>
          <IconButton
            icon="minus"
            mode="outlined"
            disabled={persons <= 1}
            onPress={() => setPersons(persons - 1)}
            accessibilityLabel="Vähennä henkilöitä"
          />
          <Text variant="headlineSmall" style={styles.persons}>{persons}</Text>
          <IconButton
            icon="plus"
            mode="outlined"
            disabled={persons >= maxPersons}
            onPress={() => setPersons(persons + 1)}
            accessibilityLabel="Lisää henkilöitä"
          />
          <Text variant="bodyMedium" style={styles.muted}>
            {persons === 1 ? 'henkilö' : 'henkilöä'} (enintään {maxPersons})
          </Text>
        </View>

        <TextInput
          mode="outlined"
          label="Varaajan nimi"
          value={name}
          onChangeText={setName}
          onBlur={() => setTouched(true)}
          error={touched && nameError}
          autoCapitalize="words"
          returnKeyType="done"
          style={styles.input}
        />
        <HelperText type="error" visible={touched && nameError}>{errors.name}</HelperText>

        <Card style={styles.summary} mode="contained">
          <Card.Content style={styles.summaryRow}>
            <Text variant="titleMedium">Yhteensä</Text>
            <Text variant="titleLarge" style={{ color: theme.colors.primary }}>
              {formatPrice(persons * ride.priceEur)}
            </Text>
          </Card.Content>
        </Card>

        <Button
          mode="contained"
          icon="check"
          onPress={submit}
          loading={saving}
          disabled={saving}
          contentStyle={styles.buttonContent}
        >
          Vahvista varaus
        </Button>
      </ScrollView>

      <Portal>
        <Dialog visible={Boolean(confirmed)} onDismiss={goToMyBookings}>
          <Dialog.Icon icon="check-circle-outline" />
          <Dialog.Title style={styles.center}>Varaus vahvistettu</Dialog.Title>
          <Dialog.Content>
            {confirmed && (
              <>
                <Text variant="bodyMedium">
                  {confirmed.rideName} {formatDate(confirmed.date)} klo {confirmed.time},{' '}
                  {confirmed.persons} {confirmed.persons === 1 ? 'henkilö' : 'henkilöä'}.
                </Text>
                <Text variant="bodyMedium" style={styles.dialogNote}>
                  {confirmed.reminderLabel
                    ? `Muistutus tulee ${confirmed.reminderLabel}.`
                    : 'Muistutusta ei ajastettu, koska ilmoituksille ei ole lupaa.'}
                </Text>
                {calendarStatus !== '' && (
                  <Text variant="bodyMedium" style={styles.dialogNote}>{calendarStatus}</Text>
                )}
              </>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button icon="calendar-plus" onPress={saveToCalendar} disabled={calendarStatus === CALENDAR_SAVED}>
              Kalenteriin
            </Button>
            <Button mode="contained" onPress={goToMyBookings}>Omat varaukset</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar visible={Boolean(errorMessage)} onDismiss={() => setErrorMessage('')} duration={4000}>
        {errorMessage}
      </Snackbar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  heading: {
    marginTop: 8,
    marginBottom: 8,
  },
  // Kalenterin kulmat rajataan sisemmässä näkymässä, jotta kortin varjo säilyy
  cardContent: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    marginRight: 8,
    marginBottom: 8,
  },
  muted: {
    opacity: 0.7,
  },
  weather: {
    marginBottom: 12,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  persons: {
    minWidth: 32,
    textAlign: 'center',
  },
  input: {
    marginTop: 4,
  },
  summary: {
    marginVertical: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  buttonContent: {
    paddingVertical: 6,
  },
  center: {
    textAlign: 'center',
  },
  dialogNote: {
    marginTop: 8,
    opacity: 0.8,
  },
});
