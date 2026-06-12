import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useAuthStore } from '../../store/auth.store';
import { authApi } from '../../services/api';
import { disconnectSocket } from '../../services/socket';

export function ProfileScreen() {
  const { user, refreshToken, logout } = useAuthStore();

  const handleLogout = async () => {
    try {
      if (refreshToken) await authApi.logout(refreshToken);
    } catch {}
    disconnectSocket();
    logout();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.name}>{user?.displayName}</Text>
      <Text style={styles.username}>@{user?.username}</Text>
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Sign out</Text>
      </TouchableOpacity>
    </View>
  );
}

export function GroupDetailScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.name}>Group Detail</Text>
      <Text style={styles.username}>Chat & media sharing coming in Phase 2</Text>
    </View>
  );
}

export function AddFriendScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.name}>Add Friend</Text>
    </View>
  );
}

export default ProfileScreen;

const styles = StyleSheet.create({
  container:  { flex: 1, backgroundColor: '#0A0A0A', justifyContent: 'center', alignItems: 'center', padding: 32 },
  name:       { color: '#fff', fontSize: 24, fontWeight: '700', marginBottom: 8 },
  username:   { color: '#666', fontSize: 16, marginBottom: 40 },
  logoutBtn:  { backgroundColor: '#2A1A1A', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 32, borderWidth: 1, borderColor: '#5A1A1A' },
  logoutText: { color: '#FF5555', fontWeight: '600', fontSize: 15 },
});
