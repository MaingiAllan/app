import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
export default function WelcomeScreen({ navigation }: any) {
  return (
    <View style={styles.c}>
      <Text style={styles.logo}>✦</Text>
      <Text style={styles.title}>Share your moments</Text>
      <Text style={styles.sub}>Live photos & videos with the people you love</Text>
      <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate('Register')}>
        <Text style={styles.btnText}>Get started</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('Login')}>
        <Text style={styles.link}>Already have an account? Sign in</Text>
      </TouchableOpacity>
    </View>
  );
}
const styles = StyleSheet.create({
  c:       { flex:1, backgroundColor:'#0A0A0A', justifyContent:'center', alignItems:'center', padding:32 },
  logo:    { fontSize:48, marginBottom:24, color:'#6C63FF' },
  title:   { fontSize:32, fontWeight:'700', color:'#fff', textAlign:'center', marginBottom:12 },
  sub:     { fontSize:16, color:'#666', textAlign:'center', lineHeight:24, marginBottom:48 },
  btn:     { backgroundColor:'#6C63FF', borderRadius:14, paddingVertical:16, paddingHorizontal:48, marginBottom:16, width:'100%', alignItems:'center' },
  btnText: { color:'#fff', fontSize:16, fontWeight:'600' },
  link:    { color:'#666', fontSize:14 },
});
