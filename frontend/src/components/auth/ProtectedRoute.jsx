import { Navigate } from "react-router-dom";
import { useAuth } from "@clerk/react";
import LoadingScreen from "../common/LoadingScreen";

export default function ProtectedRoute({ children }) {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return <LoadingScreen />;
  }

  if (!isSignedIn) {
    return <Navigate to="/sign-in" replace />;
  }

  return children;
}
