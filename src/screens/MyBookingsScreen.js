import { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Button, Dialog, Portal, Snackbar, Text } from 'react-native-paper';
import BookingCard from '../components/BookingCard';
import StateView from '../components/StateView';
import { formatDate, toIsoDate } from '../format';
import * as Haptics from 'expo-haptics';
import { addToCalendar } from '../services/calendar';
import { cancelBooking, listenMyBookings } from '../services/firebase';
import { cancelReminder } from '../services/notifications';

export default function MyBookingsScreen({ navigation }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toCancel, setToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(
    () =>
      listenMyBookings(
        (list) => {
          setBookings(list);
          setError(null);
          setLoading(false);
        },
        (err) => {
          setError(err);
          setLoading(false);
        }
      ),
    []
  );

  // Vain tulevat varaukset, aikajärjestyksessä
  const upcoming = useMemo(() => {
    const today = toIsoDate(new Date());
    return bookings
      .filter((b) => b.date >= today)
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  }, [bookings]);

  const confirmCancel = async () => {
    const booking = toCancel;
    setCancelling(true);
    try {
      await cancelBooking(booking);
      // Muistutus poistetaan vasta, kun varaus on varmasti peruttu
      await cancelReminder(booking.notificationId).catch(() => {});
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setMessage('Varaus peruttu ja muistutus poistettu.');
    } catch {
      setMessage('Peruminen epäonnistui. Yritä uudelleen.');
    } finally {
      setCancelling(false);
      setToCancel(null);
    }
  };

  const saveToCalendar = async (booking) => {
    try {
      const saved = await addToCalendar(booking);
      if (saved) setMessage('Retki lisätty kalenteriin.');
    } catch {
      setMessage('Kalenteriin lisääminen epäonnistui.');
    }
  };

  if (loading) return <StateView loading message="Ladataan varauksia..." />;

  if (error) {
    return <StateView icon="cloud-off-outline" title="Varauksia ei voitu ladata" message={error.message} />;
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={upcoming}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <BookingCard
            booking={item}
            onCancel={() => setToCancel(item)}
            onAddToCalendar={() => saveToCalendar(item)}
          />
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <StateView
            icon="calendar-blank-outline"
            title="Ei varauksia"
            message="Tulevat varauksesi näkyvät täällä."
            actionLabel="Selaa retkiä"
            onAction={() => navigation.navigate('RidesTab', { screen: 'RideList' })}
          />
        }
      />

      <Portal>
        <Dialog visible={Boolean(toCancel)} onDismiss={() => !cancelling && setToCancel(null)}>
          <Dialog.Icon icon="calendar-remove-outline" />
          <Dialog.Title style={styles.center}>Perutaanko varaus?</Dialog.Title>
          <Dialog.Content>
            {toCancel && (
              <Text variant="bodyMedium">
                {toCancel.rideName} {formatDate(toCancel.date)} klo {toCancel.time}.
                {toCancel.notificationId ? ' Myös muistutus poistetaan.' : ''}
              </Text>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setToCancel(null)} disabled={cancelling}>Takaisin</Button>
            <Button onPress={confirmCancel} loading={cancelling} disabled={cancelling}>
              Peru varaus
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar visible={Boolean(message)} onDismiss={() => setMessage('')} duration={3000}>
        {message}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: {
    flexGrow: 1,
    paddingVertical: 8,
  },
  center: {
    textAlign: 'center',
  },
});
