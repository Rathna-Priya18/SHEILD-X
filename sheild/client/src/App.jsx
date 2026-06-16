import { Routes, Route, Navigate } from "react-router-dom";
import { useStore } from "./store";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import Circle from "./pages/Circle";
import Profile from "./pages/Profile";
import Tracking from "./pages/Tracking";

export default function App() {
  const user = useStore((s) => s.user);

  return (
    <Routes>
      <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
      <Route path="/register" element={!user ? <Register /> : <Navigate to="/" />} />
      <Route path="/" element={user ? <Home /> : <Navigate to="/login" />} />
      <Route path="/circle" element={user ? <Circle /> : <Navigate to="/login" />} />
      <Route path="/profile" element={user ? <Profile /> : <Navigate to="/login" />} />
      <Route path="/track/:sosId" element={<Tracking />} />
    </Routes>
  );
}
