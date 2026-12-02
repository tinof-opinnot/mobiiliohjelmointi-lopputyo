import { useEffect, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { Chip } from 'react-native-paper';
import RideCard from '../components/RideCard';
import StateView from '../components/StateView';
import { LEVELS } from '../constants';
import { listenRides } from '../services/firebase';

const LEVEL_ORDER = Object.keys(LEVELS);
const FILTERS = [
  { key: 'all', label: 'Kaikki' },
  ...LEVEL_ORDER.map((key) => ({ key, label: LEVELS[key].label })),
];

export default function RideListScreen({ navigation }) {
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    // Kuuntelu päivittää listan heti, kun retkiä muutetaan Firebasessa
    return listenRides(
      (list) => {
        list.sort(
          (a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level) || a.priceEur - b.priceEur
        );
        setRides(list);
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );
  }, []);

  const visibleRides = useMemo(
    () => (filter === 'all' ? rides : rides.filter((ride) => ride.level === filter)),
    [rides, filter]
  );

  if (loading) return <StateView loading message="Ladataan retkiä..." />;

  if (error) {
    return (
      <StateView
        icon="cloud-off-outline"
        title="Retkiä ei voitu ladata"
        message={error.message}
      />
    );
  }

  return (
    <View style={styles.container}>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {FILTERS.map((f) => (
            <Chip
              key={f.key}
              selected={filter === f.key}
              showSelectedCheck={false}
              mode={filter === f.key ? 'flat' : 'outlined'}
              onPress={() => setFilter(f.key)}
              style={styles.chip}
            >
              {f.label}
            </Chip>
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={visibleRides}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <RideCard ride={item} onPress={() => navigation.navigate('RideDetail', { ride: item })} />
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <StateView
            icon="horse-variant"
            title={rides.length === 0 ? 'Ei retkiä' : 'Ei retkiä tällä tasolla'}
            message={rides.length === 0 ? 'Talli lisää uusia retkiä pian.' : 'Kokeile toista vaikeustasoa.'}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filters: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  chip: {
    marginHorizontal: 4,
  },
  list: {
    flexGrow: 1,
    paddingBottom: 16,
  },
});
