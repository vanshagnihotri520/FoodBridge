import React, { useState, useContext } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import { Menu, X, Volume2, Heart, User, LogOut, LayoutDashboard } from 'lucide-react';

export const Navbar = () => {
  const { user, logout, elderlyMode, toggleElderlyMode, speak } = useContext(AppContext);
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleToggleElderly = () => {
    toggleElderlyMode();
  };

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: elderlyMode ? 'Give Food Now ❤️' : 'Donate', path: '/donate' },
    { name: elderlyMode ? 'Find NGO Nearby 📍' : 'Find NGO', path: '/find-ngo' }
  ];

  const handleSpeakNav = (text) => {
    if (elderlyMode) {
      speak(text);
    }
  };

  return (
    <nav className={`sticky top-0 z-50 transition-colors duration-200 border-b ${
      elderlyMode 
        ? 'bg-black border-yellow-300 text-yellow-300 py-3' 
        : 'bg-white/80 backdrop-blur-md border-gray-100 py-4'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center">
          {/* Logo */}
          <Link 
            to="/" 
            className="flex items-center space-x-2 focus:outline-none"
            onMouseEnter={() => handleSpeakNav('FoodBridge Logo. Return to home page.')}
            onClick={() => handleSpeakNav('Going to Home Page')}
          >
            <div className={`p-2 rounded-full ${elderlyMode ? 'bg-yellow-300 text-black' : 'bg-green-100 text-green-600'}`}>
              <Heart className="h-6 w-6 fill-current" />
            </div>
            <span className={`font-bold tracking-tight ${elderlyMode ? 'text-3xl font-black text-yellow-300' : 'text-2xl text-gray-800'}`}>
              Food<span className={elderlyMode ? 'text-white' : 'text-green-600'}>Bridge</span>
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center space-x-6">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  onMouseEnter={() => handleSpeakNav(`Link to ${link.name} page`)}
                  className={`font-semibold transition duration-150 ${
                    elderlyMode
                      ? `text-2xl px-4 py-2 border-2 ${isActive ? 'bg-yellow-300 text-black border-yellow-300' : 'border-transparent text-yellow-300 hover:border-yellow-300'}`
                      : `${isActive ? 'text-green-600' : 'text-gray-600 hover:text-green-600'} text-base`
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </div>

          {/* Right Side Options (Elderly Mode Toggle & Auth) */}
          <div className="hidden md:flex items-center space-x-4">
            {/* Elderly Toggle Button */}
            <button
              onClick={handleToggleElderly}
              onMouseEnter={() => handleSpeakNav(elderlyMode ? 'Click to disable simple mode and return to standard text.' : 'Click to enable simple mode with large text and voice guidelines.')}
              className={`flex items-center space-x-2 font-bold rounded-xl transition duration-200 focus:outline-none ${
                elderlyMode
                  ? 'bg-yellow-300 text-black px-6 py-3 text-xl shadow-md border-2 border-black'
                  : 'bg-green-50 text-green-700 hover:bg-green-100 px-4 py-2 text-sm border border-green-200'
              }`}
            >
              <Volume2 className={elderlyMode ? 'h-6 w-6 animate-bounce' : 'h-4 w-4'} />
              <span>{elderlyMode ? 'Simple Mode (ON) 🔊' : 'Simple Mode 🔊'}</span>
            </button>

            {/* Auth Buttons */}
            {user ? (
              <div className="flex items-center space-x-3">
                <Link
                  to="/dashboard"
                  onMouseEnter={() => handleSpeakNav('Go to your dashboard')}
                  className={`flex items-center space-x-1 font-semibold ${
                    elderlyMode 
                      ? 'text-xl border-2 border-yellow-300 px-4 py-2 text-yellow-300 hover:bg-yellow-300 hover:text-black' 
                      : 'text-sm text-gray-700 hover:text-green-600 border border-gray-200 rounded-lg px-3 py-2 flex items-center'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4 mr-1" />
                  <span>Dashboard</span>
                </Link>
                <button
                  onClick={() => { logout(); navigate('/'); }}
                  onMouseEnter={() => handleSpeakNav('Log out of your account')}
                  className={`flex items-center space-x-1 font-semibold ${
                    elderlyMode 
                      ? 'text-xl border-2 border-red-500 px-4 py-2 text-red-500 hover:bg-red-500 hover:text-white' 
                      : 'text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg px-3 py-2 flex items-center'
                  }`}
                >
                  <LogOut className="h-4 w-4 mr-1" />
                  <span>Log Out</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                onMouseEnter={() => handleSpeakNav('Log in or Register as a Restaurant or NGO')}
                className={`flex items-center space-x-1 font-semibold ${
                  elderlyMode 
                    ? 'text-xl border-2 border-yellow-300 px-4 py-2 text-yellow-300 hover:bg-yellow-300 hover:text-black' 
                    : 'text-sm text-white bg-green-600 hover:bg-green-700 rounded-lg px-4 py-2 flex items-center'
                }`}
              >
                <User className="h-4 w-4 mr-1" />
                <span>{elderlyMode ? 'Sign In / Register' : 'Login'}</span>
              </Link>
            )}
          </div>

          {/* Mobile hamburger menu */}
          <div className="md:hidden flex items-center space-x-2">
            {/* Elderly Toggle Button (Mobile) */}
            <button
              onClick={handleToggleElderly}
              className={`p-2 rounded-lg ${elderlyMode ? 'bg-yellow-300 text-black' : 'bg-green-50 text-green-700'}`}
              title="Toggle Elderly Mode"
            >
              <Volume2 className="h-5 w-5" />
            </button>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className={`p-2 rounded-md focus:outline-none ${
                elderlyMode ? 'text-yellow-300 hover:bg-yellow-300 hover:text-black' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className={`md:hidden border-t mt-2 ${elderlyMode ? 'bg-black border-yellow-300' : 'bg-white border-gray-100'}`}>
          <div className="px-2 pt-2 pb-4 space-y-1 sm:px-3">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                onClick={() => { setIsOpen(false); handleSpeakNav(`Going to ${link.name}`); }}
                className={`block px-3 py-3 rounded-md font-bold ${
                  elderlyMode
                    ? 'text-2xl text-yellow-300 hover:bg-yellow-300 hover:text-black'
                    : 'text-base text-gray-700 hover:bg-green-50 hover:text-green-600'
                }`}
              >
                {link.name}
              </Link>
            ))}
            
            <div className="border-t my-2 pt-2 px-3">
              {user ? (
                <div className="space-y-2">
                  <Link
                    to="/dashboard"
                    onClick={() => { setIsOpen(false); }}
                    className={`flex items-center space-x-2 py-2 font-bold ${elderlyMode ? 'text-2xl text-yellow-300' : 'text-base text-gray-700'}`}
                  >
                    <LayoutDashboard className="h-5 w-5" />
                    <span>Dashboard</span>
                  </Link>
                  <button
                    onClick={() => { logout(); setIsOpen(false); navigate('/'); }}
                    className={`flex items-center space-x-2 py-2 font-bold w-full text-left ${elderlyMode ? 'text-2xl text-red-500' : 'text-base text-red-600'}`}
                  >
                    <LogOut className="h-5 w-5" />
                    <span>Log Out</span>
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  onClick={() => { setIsOpen(false); }}
                  className={`flex items-center space-x-2 py-2 font-bold ${elderlyMode ? 'text-2xl text-yellow-300' : 'text-base text-green-600'}`}
                >
                  <User className="h-5 w-5" />
                  <span>{elderlyMode ? 'Sign In / Register' : 'Login / Register'}</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};
export default Navbar;
