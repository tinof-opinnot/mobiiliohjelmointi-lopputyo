import { StyleSheet } from 'react-native';
import { Chip } from 'react-native-paper';
import { LEVELS } from '../constants';

export default function LevelChip({ level }) {
  const info = LEVELS[level] ?? { label: level, color: '#777' };
  return (
    <Chip
      compact
      icon="signal-cellular-2"
      style={[styles.chip, { backgroundColor: info.color + '22' }]}
      textStyle={{ color: info.color }}
    >
      {info.label}
    </Chip>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
  },
});
