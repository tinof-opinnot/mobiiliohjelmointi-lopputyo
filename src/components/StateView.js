import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Icon, Text, useTheme } from 'react-native-paper';

// Yhteinen näkymä latauksen, virheen ja tyhjän listan näyttämiseen
export default function StateView({ loading, icon, title, message, actionLabel, onAction }) {
  const theme = useTheme();

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
        <Text variant="bodyMedium" style={styles.message}>{message ?? 'Ladataan...'}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {icon && <Icon source={icon} size={56} color={theme.colors.outline} />}
      <Text variant="titleMedium" style={styles.title}>{title}</Text>
      {message && <Text variant="bodyMedium" style={styles.message}>{message}</Text>}
      {actionLabel && (
        <Button mode="contained-tonal" onPress={onAction} style={styles.button}>
          {actionLabel}
        </Button>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  title: {
    marginTop: 12,
    textAlign: 'center',
  },
  message: {
    marginTop: 8,
    textAlign: 'center',
    opacity: 0.8,
  },
  button: {
    marginTop: 20,
  },
});
