import React, { useContext } from 'react';
import { Routes, Route } from 'react-router-dom';
import { AppProvider, AppContext } from './context/AppContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Donate from './pages/Donate';
import FindNGO from './pages/FindNGO';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';

function MainAppLayout() {
  const { elderlyMode } = useContext(AppContext);

  return (
    <div className={`flex flex-col min-h-screen ${
      elderlyMode ? 'text-2xl font-bold bg-black text-yellow-300' : 'text-base bg-gray-50 text-gray-900'
    }`}>
      {/* Sticky Top Navbar */}
      <Navbar />

      {/* Main Page Content */}
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/donate" element={<Donate />} />
          <Route path="/find-ngo" element={<FindNGO />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Routes>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainAppLayout />
    </AppProvider>
  );
}
