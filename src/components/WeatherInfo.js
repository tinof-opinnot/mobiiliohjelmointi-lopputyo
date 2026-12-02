import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Icon, Text, useTheme } from 'react-native-paper';

// Päivän sääennuste. Hoitaa myös latauksen ja virheen näyttämisen.
export default function WeatherInfo({ day, loading, error }) {
  const theme = useTheme();

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
        <Text variant="bodyMedium" style={styles.note}>Haetaan sääennustetta...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Icon source="weather-cloudy-alert" size={32} color={theme.colors.error} />
        <Text variant="bodyMedium" style={[styles.note, { color: theme.colors.error }]}>
          Sääennustetta ei saatu. Tarkista verkkoyhteys.
        </Text>
      </View>
    );
  }

  if (!day) {
    return (
      <Text variant="bodyMedium" style={styles.note}>
        Sääennuste on saatavilla noin kaksi viikkoa eteenpäin.
      </Text>
    );
  }

  return (
    <View style={styles.row}>
      <Icon source={day.icon} size={48} color={theme.colors.primary} />
      <View style={styles.details}>
        <Text variant="titleMedium">{day.description}</Text>
        <Text variant="bodyMedium">
          {day.tempMin}…{day.tempMax} °C · sade {day.precipitation} mm · tuuli {day.wind} m/s
        </Text>
        <Text variant="bodySmall" style={styles.sun}>
          Aurinko nousee {day.sunrise}, laskee {day.sunset}
        </Text>
      </View>
    </View>
  );
}

// Yhden lähdön sää ja varoitukset
export function SlotWeather({ time, weather }) {
  const theme = useTheme();

  if (!weather) {
    return (
      <View style={styles.slot}>
        <Text variant="labelLarge" style={styles.slotTime}>{time}</Text>
        <Text variant="bodyMedium" style={styles.muted}>Ei tuntiennustetta</Text>
      </View>
    );
  }

  return (
    <View>
      <View style={styles.slot}>
        <Text variant="labelLarge" style={styles.slotTime}>{time}</Text>
        <Icon source={weather.icon} size={22} color={theme.colors.primary} />
        <Text variant="bodyMedium" style={styles.slotText}>
          {weather.temp} °C · sade {weather.maxPrecipProb} % · puuskat {weather.maxGusts} m/s
        </Text>
      </View>
      {weather.warnings.map((warning) => (
        <View key={warning} style={styles.warning}>
          <Icon source="alert-outline" size={18} color="#B06000" />
          <Text variant="bodySmall" style={styles.warningText}>{warning}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  details: {
    marginLeft: 12,
    flex: 1,
  },
  sun: {
    marginTop: 2,
    opacity: 0.75,
  },
  note: {
    marginTop: 6,
    textAlign: 'center',
    opacity: 0.8,
  },
  slot: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  slotTime: {
    width: 52,
  },
  slotText: {
    marginLeft: 8,
    flex: 1,
  },
  muted: {
    opacity: 0.7,
  },
  warning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginLeft: 52,
    marginBottom: 4,
  },
  warningText: {
    marginLeft: 6,
    flex: 1,
    color: '#8A4B00',
  },
});
