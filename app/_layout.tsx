import { Stack, Redirect, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ActivityIndicator, View } from 'react-native';
function RootNavigator() {
 const {user,loading}=useAuth(); const segments=useSegments();
 if(loading) return <View style={{flex:1,backgroundColor:'#071426',alignItems:'center',justifyContent:'center'}}><ActivityIndicator color="#36D399" size="large"/></View>;
 if(!user && segments[0]!=='(auth)') return <Redirect href="/(auth)/login"/>;
 if(user && segments[0]==='(auth)') return <Redirect href="/(tabs)"/>;
 return <Stack screenOptions={{headerShown:false,contentStyle:{backgroundColor:'#071426'}}}/>;
}
export default function RootLayout(){return <AuthProvider><StatusBar style="light"/><RootNavigator/></AuthProvider>}