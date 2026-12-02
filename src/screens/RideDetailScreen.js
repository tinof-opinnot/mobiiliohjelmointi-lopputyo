import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { Button, Card, Chip, Icon, Text, useTheme } from 'react-native-paper';
import LevelChip from '../components/LevelChip';
import WeatherInfo, { SlotWeather } from '../components/WeatherInfo';
import { LEVELS } from '../constants';
import { addDays, formatDuration, formatPrice, formatShortDate, toIsoDate } from '../format';
import { openDirections, regionFor } from '../mapUtils';
import { getForecast, getRideWeather } from '../services/weather';

function InfoRow({ icon, text }) {
  const theme = useTheme();
  return (
    <View style={styles.infoRow}>
      <Icon source={icon} size={20} color={theme.colors.primary} />
      <Text variant="bodyLarge" style={styles.infoText}>{text}</Text>
    </View>
  );
}

export default function RideDetailScreen({ navigation, route }) {
  const { ride } = route.params;
  const firstBookable = toIsoDate(addDays(new Date(), 1));

  const [forecast, setForecast] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(firstBookable);

  useEffect(() => {
    if (!ride.start) {
      setWeatherLoading(false);
      return;
    }
    let active = true;
    getForecast(ride.start.latitude, ride.start.longitude)
      .then((data) => active && setForecast(data))
      .catch((error) => active && setWeatherError(error))
      .finally(() => active && setWeatherLoading(false));
    return () => {
      active = false;
    };
  }, [ride.id]);

  // Retkiä voi varata huomisesta alkaen, joten säätä näytetään samoille päiville
  const days = forecast ? forecast.days.filter((d) => d.date >= firstBookable) : [];
  const selectedDay = days.find((d) => d.date === selectedDate);
  const routePoints = ride.path?.length ? ride.path : ride.start ? [ride.start] : [];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <LevelChip level={ride.level} />
          <View style={styles.info}>
            <InfoRow icon="clock-outline" text={formatDuration(ride.durationMin)} />
            <InfoRow icon="cash" text={`${formatPrice(ride.priceEur)} / henkilö`} />
            <InfoRow icon="account-group-outline" text={`Enintään ${ride.capacity} ratsastajaa`} />
            <InfoRow icon="calendar-clock" text={`Lähdöt klo ${(ride.startTimes ?? []).join(', ')}`} />
          </View>
          <Text variant="bodyLarge" style={styles.description}>{ride.description}</Text>
        </Card.Content>
      </Card>

      {routePoints.length > 0 && (
        <Card style={styles.card}>
          <Card.Title title="Reitti" titleVariant="titleMedium" />
          <MapView
            style={styles.map}
            initialRegion={regionFor(routePoints)}
            scrollEnabled={false}
            zoomEnabled={false}
            rotateEnabled={false}
            pitchEnabled={false}
          >
            {ride.path?.length > 1 && (
              <Polyline
                coordinates={ride.path}
                strokeColor={LEVELS[ride.level]?.color ?? '#6B4423'}
                strokeWidth={4}
              />
            )}
            {ride.start && <Marker coordinate={ride.start} title="Lähtöpaikka" />}
          </MapView>
          {ride.start && (
            <Card.Actions>
              <Button icon="directions" onPress={() => openDirections(ride.start)}>
                Ajo-ohjeet lähtöpaikalle
              </Button>
            </Card.Actions>
          )}
        </Card>
      )}

      <Card style={styles.card}>
        <Card.Title title="Sääennuste" titleVariant="titleMedium" />
        <Card.Content>
          {days.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.days}>
              {days.map((d) => (
                <Chip
                  key={d.date}
                  icon={d.icon}
                  selected={d.date === selectedDate}
                  showSelectedCheck={false}
                  mode={d.date === selectedDate ? 'flat' : 'outlined'}
                  onPress={() => setSelectedDate(d.date)}
                  style={styles.dayChip}
                >
                  {formatShortDate(d.date)}
                </Chip>
              ))}
            </ScrollView>
          )}
          <WeatherInfo day={selectedDay} loading={weatherLoading} error={weatherError} />
          {selectedDay && (
            <View style={styles.slots}>
              <Text variant="labelLarge" style={styles.slotsTitle}>Lähtöjen sää</Text>
              {(ride.startTimes ?? []).map((t) => (
                <SlotWeather
                  key={t}
                  time={t}
                  weather={getRideWeather(forecast, selectedDate, t, ride.durationMin)}
                />
              ))}
            </View>
          )}
        </Card.Content>
      </Card>

      <Button
        mode="contained"
        icon="calendar-plus"
        style={styles.button}
        contentStyle={styles.buttonContent}
        onPress={() => navigation.navigate('Booking', { ride, date: selectedDay ? selectedDate : undefined })}
      >
        {selectedDay ? `Varaa ${formatShortDate(selectedDate)}` : 'Varaa retki'}
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  card: {
    marginBottom: 16,
  },
  info: {
    marginTop: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 3,
  },
  infoText: {
    marginLeft: 10,
  },
  description: {
    marginTop: 12,
    lineHeight: 22,
  },
  map: {
    height: 190,
    marginHorizontal: 12,
    borderRadius: 12,
  },
  days: {
    marginBottom: 12,
  },
  dayChip: {
    marginRight: 8,
  },
  slots: {
    marginTop: 12,
  },
  slotsTitle: {
    marginBottom: 4,
    opacity: 0.8,
  },
  button: {
    marginTop: 8,
  },
  buttonContent: {
    paddingVertical: 6,
  },
});
