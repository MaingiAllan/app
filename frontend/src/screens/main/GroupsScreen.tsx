import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, Image, Modal, TextInput, Alert,
} from 'react-native';
import { groupsApi, friendsApi } from '../../services/api';
import { getSocket } from '../../services/socket';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/auth.store';

interface Group {
  id: string; name: string; description?: string; avatarUrl?: string;
  members: any[];
  posts: any[];
}

interface Friend {
  id: string; username: string; displayName: string; avatarUrl?: string;
}

export default function GroupsScreen() {
  const navigation  = useNavigation<any>();
  const currentUser = useAuthStore(s => s.user);
  const [groups, setGroups]       = useState<Group[]>([]);
  const [friends, setFriends]     = useState<Friend[]>([]);
  const [loading, setLoading]     = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selected, setSelected]   = useState<string[]>([]);
  const [creating, setCreating]   = useState(false);

  const load = useCallback(async () => {
    try {
      const [g, f] = await Promise.all([groupsApi.getAll(), friendsApi.getAll()]);
      setGroups(g.data);
      setFriends(f.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    socket.on('group:added', (group: Group) => {
      setGroups(prev => [group, ...prev]);
    });
    return () => { socket.off('group:added'); };
  }, []);

  const toggleSelect = (id: string) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const createGroup = async () => {
    if (!groupName.trim()) return Alert.alert('Error', 'Group name is required');
    setCreating(true);
    try {
      const { data } = await groupsApi.create({
        name: groupName.trim(),
        memberIds: selected,
      });
      setGroups(prev => [data, ...prev]);
      setShowCreate(false);
      setGroupName('');
      setSelected([]);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not create group');
    } finally { setCreating(false); }
  };

  if (loading) return (
    <View style={styles.center}><ActivityIndicator color="#6C63FF" size="large" /></View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.header}>Groups</Text>
        <TouchableOpacity style={styles.createBtn} onPress={() => setShowCreate(true)}>
          <Text style={styles.createBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={groups}
        keyExtractor={i => i.id}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.groupCard}
            onPress={() => navigation.navigate('GroupDetail', { groupId: item.id })}
          >
            <View style={styles.groupAvatar}>
              {item.avatarUrl
                ? <Image source={{ uri: item.avatarUrl }} style={styles.groupAvatarImg} />
                : <Text style={styles.groupAvatarText}>{item.name[0].toUpperCase()}</Text>
              }
            </View>
            <View style={styles.groupInfo}>
              <Text style={styles.groupName}>{item.name}</Text>
              <Text style={styles.groupMeta}>{item.members.length} member{item.members.length !== 1 ? 's' : ''}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>No groups yet. Create one with your friends!</Text>
        }
      />

      {/* Create group modal */}
      <Modal visible={showCreate} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>New group</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Group name"
              placeholderTextColor="#666"
              value={groupName}
              onChangeText={setGroupName}
            />
            <Text style={styles.sectionLabel}>Add friends</Text>
            <FlatList
              data={friends}
              keyExtractor={i => i.id}
              style={{ maxHeight: 220 }}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.friendRow} onPress={() => toggleSelect(item.id)}>
                  <View style={[styles.checkbox, selected.includes(item.id) && styles.checkboxChecked]}>
                    {selected.includes(item.id) && <Text style={styles.checkmark}>✓</Text>}
                  </View>
                  <Text style={styles.friendName}>{item.displayName}</Text>
                  <Text style={styles.friendUsername}>@{item.username}</Text>
                </TouchableOpacity>
              )}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowCreate(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, creating && { opacity: 0.6 }]}
                onPress={createGroup}
                disabled={creating}
              >
                {creating
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={styles.confirmText}>Create</Text>
                }
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: '#0A0A0A' },
  center:          { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0A0A0A' },
  topRow:          { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingBottom: 12 },
  header:          { fontSize: 28, fontWeight: '700', color: '#fff' },
  createBtn:       { backgroundColor: '#6C63FF', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 16 },
  createBtnText:   { color: '#fff', fontWeight: '600', fontSize: 14 },
  groupCard:       { flexDirection: 'row', alignItems: 'center', backgroundColor: '#141414', borderRadius: 14, padding: 14, marginBottom: 10 },
  groupAvatar:     { width: 48, height: 48, borderRadius: 14, backgroundColor: '#6C63FF', justifyContent: 'center', alignItems: 'center' },
  groupAvatarImg:  { width: 48, height: 48, borderRadius: 14 },
  groupAvatarText: { color: '#fff', fontSize: 20, fontWeight: '700' },
  groupInfo:       { flex: 1, marginLeft: 12 },
  groupName:       { color: '#fff', fontSize: 16, fontWeight: '600' },
  groupMeta:       { color: '#666', fontSize: 13, marginTop: 2 },
  chevron:         { color: '#444', fontSize: 22 },
  empty:           { color: '#555', textAlign: 'center', marginTop: 60, fontSize: 15, lineHeight: 24 },
  modalOverlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal:           { backgroundColor: '#141414', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalTitle:      { color: '#fff', fontSize: 20, fontWeight: '700', marginBottom: 16 },
  modalInput:      { backgroundColor: '#1E1E1E', borderRadius: 12, padding: 14, color: '#fff', fontSize: 15, marginBottom: 20, borderWidth: 1, borderColor: '#2A2A2A' },
  sectionLabel:    { color: '#888', fontSize: 13, fontWeight: '600', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  friendRow:       { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  checkbox:        { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: '#444', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  checkboxChecked: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
  checkmark:       { color: '#fff', fontSize: 13, fontWeight: '700' },
  friendName:      { color: '#fff', fontSize: 15, flex: 1 },
  friendUsername:  { color: '#555', fontSize: 13 },
  modalButtons:    { flexDirection: 'row', gap: 12, marginTop: 20 },
  cancelBtn:       { flex: 1, backgroundColor: '#2A2A2A', borderRadius: 12, padding: 14, alignItems: 'center' },
  cancelText:      { color: '#aaa', fontWeight: '600' },
  confirmBtn:      { flex: 1, backgroundColor: '#6C63FF', borderRadius: 12, padding: 14, alignItems: 'center' },
  confirmText:     { color: '#fff', fontWeight: '600' },
});
