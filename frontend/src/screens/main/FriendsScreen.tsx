import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Image, Alert,
} from 'react-native';
import { friendsApi } from '../../services/api';
import { getSocket } from '../../services/socket';
import { useNavigation } from '@react-navigation/native';

interface User {
  id: string; username: string; displayName: string;
  avatarUrl?: string; isOnline?: boolean;
}

interface FriendRequest {
  id: string;
  sender: User;
  createdAt: string;
}

const Avatar = ({ uri, size = 44, online }: { uri?: string; size?: number; online?: boolean }) => (
  <View style={{ width: size, height: size }}>
    <Image
      source={uri ? { uri } : require('../../assets/default-avatar.png')}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#2A2A2A' }}
    />
    {online && (
      <View style={{
        position: 'absolute', bottom: 1, right: 1,
        width: 11, height: 11, borderRadius: 6,
        backgroundColor: '#4CAF50', borderWidth: 2, borderColor: '#0A0A0A',
      }} />
    )}
  </View>
);

export default function FriendsScreen() {
  const navigation = useNavigation<any>();
  const [friends, setFriends]   = useState<User[]>([]);
  const [pending, setPending]   = useState<FriendRequest[]>([]);
  const [search, setSearch]     = useState('');
  const [results, setResults]   = useState<User[]>([]);
  const [loading, setLoading]   = useState(true);
  const [searching, setSearching] = useState(false);
  const [tab, setTab]           = useState<'friends' | 'requests' | 'search'>('friends');

  const load = useCallback(async () => {
    try {
      const [fr, pe] = await Promise.all([friendsApi.getAll(), friendsApi.getPending()]);
      setFriends(fr.data);
      setPending(pe.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Real-time friend events
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    socket.on('friend:request', (req: FriendRequest) => {
      setPending(prev => [req, ...prev]);
    });
    socket.on('friend:accepted', ({ friendId, user }: { friendId: string; user: User }) => {
      setFriends(prev => [...prev, user]);
    });
    socket.on('user:online',  ({ userId }: { userId: string }) => {
      setFriends(prev => prev.map(f => f.id === userId ? { ...f, isOnline: true } : f));
    });
    socket.on('user:offline', ({ userId }: { userId: string }) => {
      setFriends(prev => prev.map(f => f.id === userId ? { ...f, isOnline: false } : f));
    });

    return () => {
      socket.off('friend:request');
      socket.off('friend:accepted');
      socket.off('user:online');
      socket.off('user:offline');
    };
  }, []);

  const handleSearch = async (q: string) => {
    setSearch(q);
    if (q.length < 2) { setResults([]); return; }
    setSearching(true);
    try {
      const { data } = await friendsApi.search(q);
      setResults(data);
    } finally {
      setSearching(false);
    }
  };

  const sendRequest = async (username: string) => {
    try {
      await friendsApi.sendRequest(username);
      Alert.alert('Sent!', `Friend request sent to @${username}`);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not send request');
    }
  };

  const respond = async (requestId: string, action: 'accept' | 'reject') => {
    try {
      await friendsApi.respondToRequest(requestId, action);
      setPending(prev => prev.filter(r => r.id !== requestId));
      if (action === 'accept') load();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Failed');
    }
  };

  if (loading) return (
    <View style={styles.center}>
      <ActivityIndicator color="#6C63FF" size="large" />
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Friends</Text>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['friends', 'requests', 'search'] as const).map(t => (
          <TouchableOpacity key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabActive]}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'requests' ? `Requests${pending.length ? ` (${pending.length})` : ''}` : t.charAt(0).toUpperCase() + t.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'search' && (
        <TextInput
          style={styles.search}
          placeholder="Search by username or name..."
          placeholderTextColor="#666"
          value={search}
          onChangeText={handleSearch}
          autoCapitalize="none"
        />
      )}

      {tab === 'friends' && (
        <FlatList
          data={friends}
          keyExtractor={i => i.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <Avatar uri={item.avatarUrl} online={item.isOnline} />
              <View style={styles.info}>
                <Text style={styles.name}>{item.displayName}</Text>
                <Text style={styles.username}>@{item.username}</Text>
              </View>
              <View style={[styles.dot, { backgroundColor: item.isOnline ? '#4CAF50' : '#444' }]} />
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>No friends yet. Add some!</Text>}
        />
      )}

      {tab === 'requests' && (
        <FlatList
          data={pending}
          keyExtractor={i => i.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <Avatar uri={item.sender.avatarUrl} />
              <View style={styles.info}>
                <Text style={styles.name}>{item.sender.displayName}</Text>
                <Text style={styles.username}>@{item.sender.username}</Text>
              </View>
              <View style={styles.actions}>
                <TouchableOpacity style={styles.accept} onPress={() => respond(item.id, 'accept')}>
                  <Text style={styles.acceptText}>Accept</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.reject} onPress={() => respond(item.id, 'reject')}>
                  <Text style={styles.rejectText}>✕</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>No pending requests</Text>}
        />
      )}

      {tab === 'search' && (
        <FlatList
          data={results}
          keyExtractor={i => i.id}
          contentContainerStyle={{ padding: 16 }}
          ListFooterComponent={searching ? <ActivityIndicator color="#6C63FF" /> : null}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <Avatar uri={item.avatarUrl} />
              <View style={styles.info}>
                <Text style={styles.name}>{item.displayName}</Text>
                <Text style={styles.username}>@{item.username}</Text>
              </View>
              <TouchableOpacity style={styles.addBtn} onPress={() => sendRequest(item.username)}>
                <Text style={styles.addBtnText}>Add</Text>
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={search.length >= 2 && !searching
            ? <Text style={styles.empty}>No users found</Text>
            : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#0A0A0A' },
  center:       { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0A0A0A' },
  header:       { fontSize: 28, fontWeight: '700', color: '#fff', padding: 20, paddingBottom: 12 },
  tabs:         { flexDirection: 'row', paddingHorizontal: 16, marginBottom: 8 },
  tab:          { marginRight: 20, paddingBottom: 8 },
  tabActive:    { borderBottomWidth: 2, borderBottomColor: '#6C63FF' },
  tabText:      { color: '#666', fontSize: 15 },
  tabTextActive:{ color: '#fff', fontWeight: '600' },
  search:       {
    margin: 16, marginTop: 8, backgroundColor: '#1A1A1A', borderRadius: 12,
    padding: 14, fontSize: 15, color: '#fff', borderWidth: 1, borderColor: '#2A2A2A',
  },
  row:          { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  info:         { flex: 1, marginLeft: 12 },
  name:         { color: '#fff', fontSize: 15, fontWeight: '600' },
  username:     { color: '#666', fontSize: 13, marginTop: 2 },
  dot:          { width: 10, height: 10, borderRadius: 5 },
  actions:      { flexDirection: 'row', gap: 8 },
  accept:       { backgroundColor: '#6C63FF', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 14 },
  acceptText:   { color: '#fff', fontWeight: '600', fontSize: 13 },
  reject:       { backgroundColor: '#2A2A2A', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 12 },
  rejectText:   { color: '#999', fontWeight: '600', fontSize: 13 },
  addBtn:       { backgroundColor: '#1A1A3A', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 14, borderWidth: 1, borderColor: '#6C63FF' },
  addBtnText:   { color: '#6C63FF', fontWeight: '600', fontSize: 13 },
  empty:        { color: '#555', textAlign: 'center', marginTop: 40, fontSize: 15 },
});
