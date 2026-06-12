import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Ionicons';
import { useAuthStore } from '../store/auth.store';

// Auth screens
import WelcomeScreen   from '../screens/auth/WelcomeScreen';
import LoginScreen     from '../screens/auth/LoginScreen';
import RegisterScreen  from '../screens/auth/RegisterScreen';

// Main screens
import FeedScreen      from '../screens/main/FeedScreen';
import FriendsScreen   from '../screens/main/FriendsScreen';
import GroupsScreen    from '../screens/main/GroupsScreen';
import ProfileScreen   from '../screens/main/ProfileScreen';
import GroupDetailScreen from '../screens/main/GroupDetailScreen';
import AddFriendScreen from '../screens/main/AddFriendScreen';

export type AuthStackParams = {
  Welcome: undefined;
  Login: undefined;
  Register: undefined;
};

export type MainTabParams = {
  Feed: undefined;
  Friends: undefined;
  Groups: undefined;
  Profile: undefined;
};

export type RootStackParams = {
  MainTabs: undefined;
  GroupDetail: { groupId: string };
  AddFriend: undefined;
};

const AuthStack = createNativeStackNavigator<AuthStackParams>();
const MainTab   = createBottomTabNavigator<MainTabParams>();
const RootStack = createNativeStackNavigator<RootStackParams>();

const AuthNavigator = () => (
  <AuthStack.Navigator screenOptions={{ headerShown: false }}>
    <AuthStack.Screen name="Welcome"  component={WelcomeScreen} />
    <AuthStack.Screen name="Login"    component={LoginScreen} />
    <AuthStack.Screen name="Register" component={RegisterScreen} />
  </AuthStack.Navigator>
);

const MainTabs = () => (
  <MainTab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: '#6C63FF',
      tabBarInactiveTintColor: '#8E8E8E',
      tabBarStyle: { height: 60, paddingBottom: 8 },
      tabBarIcon: ({ focused, color, size }) => {
        const icons: Record<string, string> = {
          Feed:    focused ? 'images'   : 'images-outline',
          Friends: focused ? 'people'   : 'people-outline',
          Groups:  focused ? 'chatbubbles' : 'chatbubbles-outline',
          Profile: focused ? 'person'   : 'person-outline',
        };
        return <Icon name={icons[route.name]} size={size} color={color} />;
      },
    })}
  >
    <MainTab.Screen name="Feed"    component={FeedScreen} />
    <MainTab.Screen name="Friends" component={FriendsScreen} />
    <MainTab.Screen name="Groups"  component={GroupsScreen} />
    <MainTab.Screen name="Profile" component={ProfileScreen} />
  </MainTab.Navigator>
);

const MainNavigator = () => (
  <RootStack.Navigator screenOptions={{ headerShown: false }}>
    <RootStack.Screen name="MainTabs"    component={MainTabs} />
    <RootStack.Screen name="GroupDetail" component={GroupDetailScreen} />
    <RootStack.Screen name="AddFriend"   component={AddFriendScreen} />
  </RootStack.Navigator>
);

export const AppNavigator = () => {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);

  return (
    <NavigationContainer>
      {isAuthenticated ? <MainNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
};
