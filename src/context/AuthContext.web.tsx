import {createContext,useContext,useEffect,useState,ReactNode} from 'react';
import {User,onAuthStateChanged,GoogleAuthProvider,signInWithPopup,signOut as firebaseSignOut} from 'firebase/auth';
import {auth} from '@/services/firebase';
type AuthValue={user:User|null;loading:boolean;signInGoogle:()=>Promise<void>;signOut:()=>Promise<void>};
const Context=createContext<AuthValue|null>(null);
export function AuthProvider({children}:{children:ReactNode}){const [user,setUser]=useState<User|null>(null);const [loading,setLoading]=useState(true);useEffect(()=>onAuthStateChanged(auth,u=>{setUser(u);setLoading(false)}),[]);
async function signInGoogle(){const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});await signInWithPopup(auth,provider)}
async function signOut(){await firebaseSignOut(auth)}
return <Context.Provider value={{user,loading,signInGoogle,signOut}}>{children}</Context.Provider>}
export function useAuth(){const v=useContext(Context);if(!v)throw new Error('useAuth precisa estar dentro de AuthProvider');return v}