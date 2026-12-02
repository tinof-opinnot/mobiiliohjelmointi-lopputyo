import { StyleSheet, View } from 'react-native';
import { Button, Card, Icon, Text, useTheme } from 'react-native-paper';
import { formatDate, formatPrice } from '../format';

export default function BookingCard({ booking, onCancel, onAddToCalendar }) {
  const theme = useTheme();
  const hasReminder = Boolean(booking.notificationId);

  return (
    <Card style={styles.card} mode="elevated">
      <Card.Title
        title={booking.rideName}
        titleVariant="titleMedium"
        subtitle={`${formatDate(booking.date)} klo ${booking.time}`}
        right={() => (
          <View style={styles.bell}>
            <Icon
              source={hasReminder ? 'bell-ring-outline' : 'bell-off-outline'}
              size={22}
              color={hasReminder ? theme.colors.secondary : theme.colors.outline}
            />
          </View>
        )}
      />
      <Card.Content>
        <Text variant="bodyMedium">
          {booking.customerName} · {booking.persons} {booking.persons === 1 ? 'henkilö' : 'henkilöä'}
          {booking.totalEur != null ? ` · ${formatPrice(booking.totalEur)}` : ''}
        </Text>
        <Text variant="bodySmall" style={styles.reminder}>
          {hasReminder ? 'Muistutus ajastettu' : 'Ei muistutusta'}
        </Text>
      </Card.Content>
      <Card.Actions>
        <Button icon="calendar-plus" onPress={onAddToCalendar}>
          Kalenteriin
        </Button>
        <Button icon="close-circle-outline" textColor={theme.colors.error} onPress={onCancel}>
          Peru varaus
        </Button>
      </Card.Actions>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 6,
  },
  bell: {
    marginRight: 16,
  },
  reminder: {
    marginTop: 4,
    opacity: 0.7,
  },
});
