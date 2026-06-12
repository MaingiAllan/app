import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

// Stub screens — built in Phase 2 (media sharing)

export default function FeedScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>📸 Feed coming in Phase 2</Text>
      <Text style={styles.sub}>This is where live photos from your groups will appear</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0A', justifyContent: 'center', alignItems: 'center', padding: 32 },
  text:      { color: '#fff', fontSize: 20, fontWeight: '700', textAlign: 'center', marginBottom: 12 },
  sub:       { color: '#555', fontSize: 15, textAlign: 'center', lineHeight: 22 },
});
