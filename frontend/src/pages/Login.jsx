import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import Button from '../components/Button';
import axios from 'axios';
import { KeyRound, Mail, User, Phone, MapPin, Clock } from 'lucide-react';

export const Login = () => {
  const { user, login, elderlyMode, speak } = useContext(AppContext);
  const navigate = useNavigate();

  // Mode state: 'login' or 'register'
  const [mode, setMode] = useState('login');
  
  // Registration Role state: 'donor' or 'ngo'
  const [regRole, setRegRole] = useState('donor');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    ngo_name: '',
    address: '',
    contact: '',
    availability: '9 AM - 9 PM',
    latitude: 26.4499,
    longitude: 80.3319
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Auto redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  // Voice narration support
  useEffect(() => {
    if (elderlyMode) {
      if (mode === 'login') {
        speak('Sign in page opened. Please enter your email and password to log in.');
      } else {
        speak(
          `Register page opened. You are registering as a ${regRole}. Enter your name, email, phone number, and password.`
        );
      }
    }
  }, [mode, regRole, elderlyMode]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleToggleMode = () => {
    setMode((prev) => (prev === 'login' ? 'register' : 'login'));
    setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      if (mode === 'login') {
        // Login API Call
        const res = await axios.post('/api/auth/login', {
          email: formData.email,
          password: formData.password
        });
        login(res.data.user, res.data.token);
        navigate('/dashboard');
      } else {
        // Register API Call
        let payload = {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
          role: regRole
        };

        if (regRole === 'ngo') {
          payload.ngoDetails = {
            ngo_name: formData.ngo_name || formData.name,
            address: formData.address || 'Kanpur, UP',
            contact: formData.contact || formData.phone,
            availability: formData.availability,
            latitude: parseFloat(formData.latitude) || 26.4499,
            longitude: parseFloat(formData.longitude) || 80.3319
          };
        }

        await axios.post('/api/auth/register', payload);
        
        // Auto login on successful register
        const res = await axios.post('/api/auth/login', {
          email: formData.email,
          password: formData.password
        });
        login(res.data.user, res.data.token);
        navigate('/dashboard');
      }
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.message || 'Authentication failed. Please check inputs.';
      setErrorMsg(msg);
      if (elderlyMode) speak(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`py-16 transition-colors duration-200 ${elderlyMode ? 'bg-black text-yellow-300' : 'bg-gray-50'}`}>
      <div className="max-w-md mx-auto px-4">
        <div className={`p-8 border-2 rounded-2xl shadow-md space-y-6 ${
          elderlyMode ? 'bg-zinc-950 border-yellow-300' : 'bg-white border-gray-100'
        }`}>
          
          {/* Header tabs */}
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => { setMode('login'); setErrorMsg(''); }}
              className={`flex-1 pb-4 text-center font-bold text-lg focus:outline-none ${
                mode === 'login'
                  ? elderlyMode ? 'text-yellow-300 border-b-4 border-yellow-300 text-2xl' : 'text-green-600 border-b-2 border-green-600'
                  : 'text-gray-400'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setMode('register'); setErrorMsg(''); }}
              className={`flex-1 pb-4 text-center font-bold text-lg focus:outline-none ${
                mode === 'register'
                  ? elderlyMode ? 'text-yellow-300 border-b-4 border-yellow-300 text-2xl' : 'text-green-600 border-b-2 border-green-600'
                  : 'text-gray-400'
              }`}
            >
              Register
            </button>
          </div>

          {errorMsg && (
            <div className={`p-4 rounded-xl border-2 ${
              elderlyMode ? 'bg-red-950/80 border-red-500 text-yellow-300 text-xl font-bold' : 'bg-red-50 border-red-100 text-red-700 text-sm'
            }`}>
              {errorMsg}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Registration Details */}
            {mode === 'register' && (
              <>
                {/* Role Switcher */}
                <div className="mb-4">
                  <label className={`block font-bold mb-2 ${elderlyMode ? 'text-xl' : 'text-xs text-gray-700'}`}>
                    Choose Role Type
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setRegRole('donor')}
                      className={`flex-1 p-3 rounded-xl font-bold border-2 transition-all ${
                        regRole === 'donor'
                          ? elderlyMode
                            ? 'bg-yellow-300 text-black border-yellow-300'
                            : 'bg-green-50 text-green-700 border-green-200'
                          : 'bg-transparent text-gray-400 border-gray-200'
                      }`}
                    >
                      Donor / Restaurant
                    </button>
                    <button
                      type="button"
                      onClick={() => setRegRole('ngo')}
                      className={`flex-1 p-3 rounded-xl font-bold border-2 transition-all ${
                        regRole === 'ngo'
                          ? elderlyMode
                            ? 'bg-yellow-300 text-black border-yellow-300'
                            : 'bg-green-50 text-green-700 border-green-200'
                          : 'bg-transparent text-gray-400 border-gray-200'
                      }`}
                    >
                      NGO / Charity
                    </button>
                  </div>
                </div>

                {/* Name */}
                <div>
                  <label className={`block font-bold mb-1 ${elderlyMode ? 'text-xl' : 'text-xs text-gray-700'}`}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="e.g. Rahul Sharma"
                    className={`w-full rounded-xl ${
                      elderlyMode ? 'bg-black border-2 border-yellow-300 text-yellow-300 p-4 text-xl' : 'border p-3 text-sm'
                    }`}
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className={`block font-bold mb-1 ${elderlyMode ? 'text-xl' : 'text-xs text-gray-700'}`}>
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="e.g. 9876543210"
                    className={`w-full rounded-xl ${
                      elderlyMode ? 'bg-black border-2 border-yellow-300 text-yellow-300 p-4 text-xl' : 'border p-3 text-sm'
                    }`}
                  />
                </div>
              </>
            )}

            {/* Email */}
            <div>
              <label className={`block font-bold mb-1 ${elderlyMode ? 'text-xl' : 'text-xs text-gray-700'}`}>
                Email Address *
              </label>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleInputChange}
                placeholder="e.g. name@domain.com"
                className={`w-full rounded-xl ${
                  elderlyMode ? 'bg-black border-2 border-yellow-300 text-yellow-300 p-4 text-xl' : 'border p-3 text-sm'
                }`}
              />
            </div>

            {/* Password */}
            <div>
              <label className={`block font-bold mb-1 ${elderlyMode ? 'text-xl' : 'text-xs text-gray-700'}`}>
                Password *
              </label>
              <input
                type="password"
                name="password"
                required
                value={formData.password}
                onChange={handleInputChange}
                placeholder="Minimum 6 characters"
                className={`w-full rounded-xl ${
                  elderlyMode ? 'bg-black border-2 border-yellow-300 text-yellow-300 p-4 text-xl' : 'border p-3 text-sm'
                }`}
              />
            </div>

            {/* Expanded NGO Form Fields */}
            {mode === 'register' && regRole === 'ngo' && (
              <div className={`p-4 rounded-xl border space-y-3 mt-4 ${
                elderlyMode ? 'border-yellow-300/40 bg-zinc-900' : 'border-gray-200 bg-gray-50'
              }`}>
                <h4 className={`font-bold border-b pb-1 ${elderlyMode ? 'text-2xl text-yellow-300' : 'text-sm text-gray-700'}`}>
                  NGO Details
                </h4>

                <div>
                  <label className="block text-xs font-bold text-gray-500">NGO Organization Name</label>
                  <input
                    type="text"
                    name="ngo_name"
                    value={formData.ngo_name}
                    onChange={handleInputChange}
                    placeholder="e.g. Feed Kanpur Foundation"
                    className={`w-full rounded-lg ${elderlyMode ? 'bg-black border border-yellow-300 text-yellow-300 p-3 text-lg' : 'border p-2 text-xs'}`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500">Office Address</label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    placeholder="e.g. Kakadeo, Kanpur"
                    className={`w-full rounded-lg ${elderlyMode ? 'bg-black border border-yellow-300 text-yellow-300 p-3 text-lg' : 'border p-2 text-xs'}`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500">NGO Contact Phone</label>
                  <input
                    type="text"
                    name="contact"
                    value={formData.contact}
                    onChange={handleInputChange}
                    placeholder="e.g. 0512-22533"
                    className={`w-full rounded-lg ${elderlyMode ? 'bg-black border border-yellow-300 text-yellow-300 p-3 text-lg' : 'border p-2 text-xs'}`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-gray-500">Latitude</label>
                    <input
                      type="number"
                      step="any"
                      name="latitude"
                      value={formData.latitude}
                      onChange={handleInputChange}
                      className={`w-full rounded-lg ${elderlyMode ? 'bg-black border border-yellow-300 text-yellow-300 p-3 text-lg' : 'border p-2 text-xs'}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500">Longitude</label>
                    <input
                      type="number"
                      step="any"
                      name="longitude"
                      value={formData.longitude}
                      onChange={handleInputChange}
                      className={`w-full rounded-lg ${elderlyMode ? 'bg-black border border-yellow-300 text-yellow-300 p-3 text-lg' : 'border p-2 text-xs'}`}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-4">
              <Button
                type="submit"
                variant="primary"
                speakText={mode === 'login' ? 'Click here to sign in to your dashboard.' : 'Click here to submit your registration details.'}
                className="w-full py-4 font-bold"
                disabled={loading}
              >
                {loading ? 'Processing...' : mode === 'login' ? 'Sign In' : 'Register & Start'}
              </Button>
            </div>
          </form>

          {/* Quick Demo Assist */}
          <div className={`p-4 rounded-xl border border-dashed ${
            elderlyMode ? 'border-yellow-300 text-lg' : 'border-gray-200 text-xs text-gray-500'
          }`}>
            <p className="font-bold">🔑 Test Accounts for Demo Evaluation:</p>
            <ul className="list-disc pl-5 mt-1 space-y-1">
              <li>NGO Account: <strong className="text-red-500">helpinghands@ngo.org</strong> / password: <strong>password123</strong></li>
              <li>Admin Account: We can sign in as a user or register dynamically.</li>
            </ul>
          </div>

        </div>
      </div>
    </div>
  );
};
export default Login;
