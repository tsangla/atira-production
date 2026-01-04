import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { AppInfo } from '@atira/shared';

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>🧡 Atira Mobile</Text>
      <Text style={styles.subtitle}>
        {AppInfo.name} v{AppInfo.version}
      </Text>
      <Text style={styles.text}>✅ Expo SDK 54 configured</Text>
      <Text style={styles.text}>⏳ Navigation coming soon</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#667eea',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: '#fff',
    marginBottom: 20,
  },
  text: {
    fontSize: 16,
    color: '#fff',
    marginVertical: 5,
  },
});
