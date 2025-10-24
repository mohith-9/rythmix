import { useState, useEffect } from 'react'; // Added useState, useEffect
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"; // Added Navigate
// Use relative paths from src/
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import { getAuth, onAuthStateChanged, User, signInAnonymously, signInWithCustomToken, Auth } from "firebase/auth"; // Added Auth methods
import { initializeApp, FirebaseApp } from "firebase/app"; // Added FirebaseApp
import { toast } from "sonner"; // Added toast
import { Loader2 } from 'lucide-react'; // Loading indicator


const queryClient = new QueryClient();
const firebaseConfig = {
    apiKey: "AIzaSyAMj4Sh2IGb7cXv1Cz-vgaia9tm3Jdc5CY",
    authDomain: "music-12afa.firebaseapp.com",
    projectId: "music-12afa",
    storageBucket: "music-12afa.firebasestorage.app",
    messagingSenderId: "1058328453361",
    appId: "1:1058328453361:web:0600264bd70404a61b8950",
    measurementId: "G-7CC19DW6H8"
  };

// --- Firebase Config and App ID (Provided by Environment) ---
declare global {
  var __firebase_config: string | undefined;
  var __initial_auth_token: string | undefined; // Added auth token
}

// --- End Firebase Config ---


const App = () => {
    const [currentUser, setCurrentUser] = useState<User | null | undefined>(undefined); // undefined = loading
    const [authInstance, setAuthInstance] = useState<Auth | null>(null);

     // Initialize Firebase and set up auth listener
     useEffect(() => {
         if (!firebaseConfig) {
             console.error("Firebase config is missing in App.tsx!");
             toast.error("Application configuration error.");
             setCurrentUser(null); // Treat as logged out if config fails
             return;
         }
         try {
             const app: FirebaseApp = initializeApp(firebaseConfig);
             const auth = getAuth(app);
             setAuthInstance(auth); // Store auth instance

             const unsubscribe = onAuthStateChanged(auth, async (user) => {
                 if (user) {
                     console.log("App.tsx: Auth state changed - User logged in:", user.uid);
                     setCurrentUser(user);
                 } else {
                     console.log("App.tsx: Auth state changed - User logged out.");
                      // Handle automatic sign-in ONLY if no user is detected initially and NOT on login/signup pages
                      // Check if a token is provided by the environment
                      if (typeof __initial_auth_token === 'string' && __initial_auth_token.trim() !== '') {
                           console.log("App.tsx: Attempting sign in with custom token...");
                           try {
                               // Check if we are already trying to sign in to prevent loops
                               if (auth.currentUser === null) { // Prevents trying if already signed in anonymously etc.
                                    await signInWithCustomToken(auth, __initial_auth_token);
                                    // State will update via onAuthStateChanged again
                               } else {
                                    console.log("App.tsx: User object exists, skipping custom token sign-in.");
                                    setCurrentUser(auth.currentUser); // Ensure state reflects current user
                               }
                           } catch (tokenError: any) {
                                console.error("App.tsx: Custom token sign-in failed:", tokenError);
                                toast.error(`Session Error: ${tokenError.message}. Please try logging in.`);
                                setCurrentUser(null); // Set to logged out on token error
                           }
                      }
                      // **NO Anonymous Sign-in here** - Let user explicitly log in/sign up
                      // else {
                      //    console.log("App.tsx: No custom token, user needs to login/signup.");
                      // }
                      else {
                           setCurrentUser(null); // Set state to logged out explicitly
                      }
                 }
             });
             return () => unsubscribe(); // Cleanup listener
         } catch (error) {
             console.error("Firebase initialization error in App.tsx:", error);
             toast.error("Failed to initialize authentication service.");
             setCurrentUser(null); // Set to logged out on init error
         }
     }, []); // Run only once


      // Loading state while checking auth
      if (currentUser === undefined) {
          return (
              <div className="flex justify-center items-center min-h-screen bg-background">
                   <Loader2 className="w-12 h-12 text-primary animate-spin" />
              </div>
          );
      }


  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Protected Route: Only accessible when logged in */}
            <Route
              path="/"
              element={currentUser ? <Index /> : <Navigate to="/login" replace />}
            />
            {/* Login Route: Redirect to home if already logged in */}
             <Route
               path="/login"
               element={currentUser ? <Navigate to="/" replace /> : <LoginPage />}
             />
             {/* Signup Route: Redirect to home if already logged in */}
             <Route
               path="/signup"
               element={currentUser ? <Navigate to="/" replace /> : <SignupPage />}
             />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;

