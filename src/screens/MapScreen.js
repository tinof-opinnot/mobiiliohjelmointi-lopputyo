import { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import { ActivityIndicator, Banner, Button, Card, FAB, IconButton, Text, useTheme } from 'react-native-paper';
import LevelChip from '../components/LevelChip';
import { LEVELS, STABLE } from '../constants';
import { formatDuration } from '../format';
import { distanceKm, openDirections } from '../mapUtils';
import { listenRides } from '../services/firebase';
import { getDrivingRoute } from '../services/routing';

// Kauempaa ajoreittiä ei haeta, koska se ei olisi järkevä ajomatka tallille
const MAX_ROUTE_KM = 300;

const INITIAL_REGION = {
  latitude: STABLE.latitude,
  longitude: STABLE.longitude,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

export default function MapScreen({ navigation }) {
  const theme = useTheme();
  const mapRef = useRef(null);

  const [rides, setRides] = useState([]);
  const [permission, setPermission] = useState('unknown');
  const [userLocation, setUserLocation] = useState(null);
  const [route, setRoute] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState('');
  const [selectedRide, setSelectedRide] = useState(null);
  const [bannerVisible, setBannerVisible] = useState(true);

  // Retkien lähtöpaikat. Kartta toimii ilman niitäkin, joten virhe ohitetaan.
  useEffect(() => listenRides(setRides, () => {}), []);

  // Sijaintilupa ja nykyinen sijainti
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setPermission('denied');
          return;
        }
        setPermission('granted');
        const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setUserLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      } catch {
        setRouteError('Sijaintia ei saatu selville.');
      }
    })();
  }, []);

  // Kun sijainti tiedetään, haetaan ajoreitti tallille ja kohdistetaan kartta
  useEffect(() => {
    if (!userLocation) return;
    const straightKm = distanceKm(userLocation, STABLE);
    if (straightKm > MAX_ROUTE_KM) {
      setRouteError(`Olet noin ${Math.round(straightKm)} km päässä tallilta, joten ajoreittiä ei näytetä.`);
      return;
    }
    let active = true;
    setRouteLoading(true);
    getDrivingRoute(userLocation, STABLE)
      .then((result) => {
        if (!active) return;
        setRoute(result);
        setRouteError('');
        mapRef.current?.fitToCoordinates(result.coordinates, {
          edgePadding: { top: 80, right: 60, bottom: 220, left: 60 },
          animated: true,
        });
      })
      .catch((error) => active && setRouteError(error.message))
      .finally(() => active && setRouteLoading(false));
    return () => {
      active = false;
    };
  }, [userLocation]);

  const centerOnUser = () => {
    const target = userLocation ?? STABLE;
    mapRef.current?.animateToRegion({ ...target, latitudeDelta: 0.05, longitudeDelta: 0.05 }, 500);
  };

  const showRide = (ride) => {
    // initial: false pitää retkilistan pinon pohjalla, jotta takaisin-nappi toimii
    navigation.navigate('RidesTab', { screen: 'RideDetail', params: { ride }, initial: false });
  };

  return (
    <View style={styles.container}>
      <Banner
        visible={permission === 'denied' && bannerVisible}
        icon="map-marker-off-outline"
        actions={[
          { label: 'Avaa asetukset', onPress: () => Linking.openSettings() },
          { label: 'Sulje', onPress: () => setBannerVisible(false) },
        ]}
      >
        Sijaintilupaa ei annettu. Kartalla näkyvät talli ja retkien lähtöpaikat, mutta ajoreittiä tallille ei voida
        laskea.
      </Banner>

      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={INITIAL_REGION}
        showsUserLocation={permission === 'granted'}
        onPress={(e) => e.nativeEvent.action !== 'marker-press' && setSelectedRide(null)}
      >
        <Marker
          coordinate={STABLE}
          title={STABLE.name}
          description={STABLE.address}
          pinColor={theme.colors.primary}
          onPress={() => setSelectedRide(null)}
        />
        {rides.map((ride) =>
          ride.start ? (
            <Marker
              key={ride.id}
              coordinate={ride.start}
              title={ride.name}
              pinColor={LEVELS[ride.level]?.color}
              onPress={() => setSelectedRide(ride)}
            />
          ) : null
        )}
        {rides.map((ride) =>
          ride.path ? (
            <Polyline
              key={`path-${ride.id}`}
              coordinates={ride.path}
              strokeColor={(LEVELS[ride.level]?.color ?? '#777777') + '99'}
              strokeWidth={3}
            />
          ) : null
        )}
        {route && (
          <Polyline coordinates={route.coordinates} strokeColor={theme.colors.secondary} strokeWidth={5} />
        )}
      </MapView>

      <FAB icon="crosshairs-gps" size="small" style={styles.fab} onPress={centerOnUser} accessibilityLabel="Keskitä" />

      <Card style={styles.panel}>
        {selectedRide ? (
          <Card.Content>
            <View style={styles.panelHeader}>
              <Text variant="titleMedium" style={styles.flex}>{selectedRide.name}</Text>
              <IconButton icon="close" size={20} onPress={() => setSelectedRide(null)} />
            </View>
            <View style={styles.panelRow}>
              <LevelChip level={selectedRide.level} />
              <Text variant="bodyMedium">{formatDuration(selectedRide.durationMin)}</Text>
            </View>
            <Button mode="contained" icon="information-outline" onPress={() => showRide(selectedRide)}>
              Retken tiedot
            </Button>
          </Card.Content>
        ) : (
          <Card.Content>
            <Text variant="titleMedium">{STABLE.name}</Text>
            <Text variant="bodyMedium" style={styles.muted}>{STABLE.address}</Text>
            {routeLoading && (
              <View style={styles.panelRow}>
                <ActivityIndicator size="small" />
                <Text variant="bodyMedium" style={styles.routeText}>Lasketaan ajoreittiä...</Text>
              </View>
            )}
            {route && !routeLoading && (
              <Text variant="bodyLarge" style={styles.routeInfo}>
                Ajomatka {route.distanceKm.toString().replace('.', ',')} km · noin {formatDuration(route.durationMin)}
              </Text>
            )}
            {routeError !== '' && !routeLoading && (
              <Text variant="bodyMedium" style={[styles.routeInfo, { color: theme.colors.error }]}>{routeError}</Text>
            )}
            <Button mode="contained" icon="directions" onPress={() => openDirections(STABLE)} style={styles.panelButton}>
              Ajo-ohjeet
            </Button>
          </Card.Content>
        )}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    right: 16,
    top: 16,
  },
  panel: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  panelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 8,
  },
  routeText: {
    marginLeft: 8,
    flex: 1,
  },
  routeInfo: {
    marginTop: 8,
  },
  muted: {
    opacity: 0.7,
  },
  panelButton: {
    marginTop: 12,
  },
});
