import { StyleSheet, View } from 'react-native';
import { Avatar, Card, Icon, Text, useTheme } from 'react-native-paper';
import LevelChip from './LevelChip';
import { formatDuration, formatPrice } from '../format';

export default function RideCard({ ride, onPress }) {
  const theme = useTheme();

  return (
    <Card style={styles.card} onPress={onPress} mode="elevated">
      <Card.Title
        title={ride.name}
        titleVariant="titleMedium"
        subtitle={`Lähdöt ${(ride.startTimes ?? []).join(', ')}`}
        left={(props) => <Avatar.Icon {...props} icon="horse-variant" />}
      />
      <Card.Content>
        <View style={styles.row}>
          <LevelChip level={ride.level} />
          <View style={styles.info}>
            <Icon source="clock-outline" size={18} color={theme.colors.onSurfaceVariant} />
            <Text variant="bodyMedium" style={styles.infoText}>{formatDuration(ride.durationMin)}</Text>
          </View>
          <Text variant="titleMedium" style={{ color: theme.colors.primary }}>
            {formatPrice(ride.priceEur)}
          </Text>
        </View>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    marginLeft: 4,
  },
});
