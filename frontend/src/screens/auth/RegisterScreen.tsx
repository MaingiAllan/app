import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator, ScrollView,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { authApi } from '../../services/api';
import { useAuthStore } from '../../store/auth.store';
import { initSocket } from '../../services/socket';
import { AuthStackParams } from '../../navigation/AppNavigator';

type Props = { navigation: NativeStackNavigationProp<AuthStackParams, 'Register'> };

export default function RegisterScreen({ navigation }: Props) {
  const [form, setForm] = useState({
    username: '', displayName: '', email: '', password: '', confirm: '',
  });
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore(s => s.setAuth);

  const update = (key: string) => (val: string) => setForm(f => ({ ...f, [key]: val }));

  const handleRegister = async () => {
    if (!form.username || !form.displayName || !form.password) {
      return Alert.alert('Error', 'Username, display name and password are required');
    }
    if (form.password !== form.confirm) {
      return Alert.alert('Error', 'Passwords do not match');
    }
    if (form.password.length < 8) {
      return Alert.alert('Error', 'Password must be at least 8 characters');
    }

    setLoading(true);
    try {
      const payload: any = {
        username: form.username.trim().toLowerCase(),
        displayName: form.displayName.trim(),
        password: form.password,
      };
      if (form.email) payload.email = form.email.trim();

      const { data } = await authApi.register(payload);
      setAuth(data.user, data.accessToken, data.refreshToken);
      initSocket();
    } catch (err: any) {
      const errors = err.response?.data?.errors;
      const msg = errors?.[0]?.msg || err.response?.data?.error || 'Registration failed';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Create account</Text>
        <Text style={styles.subtitle}>Join and start sharing moments</Text>

        {[
          { key: 'username',    placeholder: 'Username',     autoCapitalize: 'none' as const },
          { key: 'displayName', placeholder: 'Display name', autoCapitalize: 'words' as const },
          { key: 'email',       placeholder: 'Email (optional)', keyboardType: 'email-address' as const, autoCapitalize: 'none' as const },
          { key: 'password',    placeholder: 'Password',     secure: true },
          { key: 'confirm',     placeholder: 'Confirm password', secure: true },
        ].map(field => (
          <TextInput
            key={field.key}
            style={styles.input}
            placeholder={field.placeholder}
            placeholderTextColor="#999"
            value={(form as any)[field.key]}
            onChangeText={update(field.key)}
            secureTextEntry={field.secure}
            autoCapitalize={field.autoCapitalize || 'none'}
            keyboardType={field.keyboardType || 'default'}
          />
        ))}

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleRegister}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.buttonText}>Create account</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.link}>Already have an account? <Text style={styles.linkBold}>Sign in</Text></Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: '#0A0A0A' },
  inner:          { padding: 24, paddingTop: 60 },
  title:          { fontSize: 32, fontWeight: '700', color: '#fff', marginBottom: 8 },
  subtitle:       { fontSize: 16, color: '#888', marginBottom: 40 },
  input:          {
    backgroundColor: '#1A1A1A', borderRadius: 12, padding: 16,
    fontSize: 16, color: '#fff', marginBottom: 16,
    borderWidth: 1, borderColor: '#2A2A2A',
  },
  button:         { backgroundColor: '#6C63FF', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8 },
  buttonDisabled: { opacity: 0.6 },
  buttonText:     { color: '#fff', fontSize: 16, fontWeight: '600' },
  link:           { textAlign: 'center', marginTop: 24, color: '#888', fontSize: 14 },
  linkBold:       { color: '#6C63FF', fontWeight: '600' },
});
