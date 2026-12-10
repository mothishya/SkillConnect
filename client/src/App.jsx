
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./App.css";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import Discover from "./pages/Discover";
import StudentProfile from "./pages/StudentProfile";
import Connections from "./pages/Connections";

function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/discover" element={<Discover />} />
        <Route path="/student/:id" element={<StudentProfile />} />
        <Route path="/connections" element={<Connections />} />
      </Routes>

      <Footer />
    </BrowserRouter>
  );
}

export default App;
