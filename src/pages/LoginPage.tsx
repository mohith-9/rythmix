import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
// Use relative paths for components within the same level or UI folder
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { getAuth, signInWithEmailAndPassword, Auth, onAuthStateChanged } from "firebase/auth"; // Added onAuthStateChanged
import { initializeApp, FirebaseApp, getApps, getApp } from "firebase/app"; // Added getApps, getApp
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom"; // Re-added useNavigate for immediate redirect check

// --- Firebase Config (Copied from App.tsx) ---
declare global {
  var __firebase_config: string | undefined;
}
  const firebaseConfig = {
    apiKey: "AIzaSyAMj4Sh2IGb7cXv1Cz-vgaia9tm3Jdc5CY",
    authDomain: "music-12afa.firebaseapp.com",
    projectId: "music-12afa",
    storageBucket: "music-12afa.firebasestorage.app",
    messagingSenderId: "1058328453361",
    appId: "1:1058328453361:web:0600264bd70404a61b8950",
    measurementId: "G-7CC19DW6H8"
  };


// --- End Firebase Config ---

// Function to initialize Firebase safely
const initializeFirebaseApp = (): FirebaseApp | null => {
    if (!firebaseConfig) {
        console.error("Firebase config is missing!");
        toast.error("Application configuration error.");
        return null;
    }
    try {
        // Check if Firebase app is already initialized
        if (!getApps().length) {
            console.log("LoginPage: Initializing Firebase App...");
            return initializeApp(firebaseConfig);
        } else {
             console.log("LoginPage: Using existing Firebase App instance.");
            return getApp(); // Use the existing app instance
        }
    } catch (error) {
        console.error("Firebase initialization error in LoginPage:", error);
        toast.error("Error initializing login service.");
        return null;
    }
};


const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authInstance, setAuthInstance] = useState<Auth | null>(null);
  const navigate = useNavigate();

  // Initialize Firebase Auth on component mount
  useEffect(() => {
    const app = initializeFirebaseApp();
    if (app) {
      const auth = getAuth(app);
      setAuthInstance(auth);

      // Check initial auth state for immediate redirect if needed
      if (auth.currentUser) {
          console.log("LoginPage (mount): User already logged in, redirecting...");
          navigate('/', { replace: true });
      }

      // Listener for subsequent changes (might be redundant with App.tsx but safe)
      const unsubscribe = onAuthStateChanged(auth, user => {
          if (user) {
               console.log("LoginPage (listener): Auth state changed to logged in, redirecting...");
              navigate('/', { replace: true });
          }
      });
      return () => unsubscribe(); // Cleanup listener
    } else {
        // Handle case where initialization failed
        setError("Login service could not be initialized.");
    }
  }, [navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    if (!authInstance) {
        setError("Login service not available. Initialization might have failed.");
        toast.error("Login service not available.");
        setIsLoading(false);
        return;
    }

    try {
      console.log("Attempting login for:", email);
      await signInWithEmailAndPassword(authInstance, email, password);
      console.log("Login successful trigger");
      toast.success("Login successful! Redirecting...");
      // Redirection is handled by the auth state listener above or in App.tsx
    } catch (err: any) {
      console.error("Firebase Login Error:", err);
      let errorMessage = "Login failed. Please check your credentials.";
      switch (err.code) {
          case 'auth/invalid-email': errorMessage = "Invalid email format."; break;
          case 'auth/user-disabled': errorMessage = "This account has been disabled."; break;
          case 'auth/user-not-found':
          case 'auth/wrong-password':
          case 'auth/invalid-credential': errorMessage = "Incorrect email or password."; break;
          case 'auth/network-request-failed': errorMessage = "Network error. Please check your connection."; break;
          default: errorMessage = `Login failed: ${err.message}`;
      }
      setError(errorMessage);
      toast.error(errorMessage);
      setIsLoading(false); // Stop loading only if login fails
    }
    // Don't set isLoading false on success, let the redirect happen
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-background via-background/95 to-primary/10">
      <Card className="w-full max-w-md glass animate-fade-in">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-3xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">Rhythmix Login</CardTitle>
          <CardDescription>Enter your email below to login to your account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            {/* Form inputs remain the same */}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="m@example.com" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={isLoading} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} disabled={isLoading} />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full bg-gradient-to-r from-primary to-secondary hover:opacity-90 transition-opacity" disabled={isLoading || !authInstance}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Login"}
            </Button>
          </form>
          <div className="mt-4 text-center text-sm">
            Don't have an account?{" "}
            <Link to="/signup" className="underline text-primary hover:text-primary/80">
              Sign up
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default LoginPage;

