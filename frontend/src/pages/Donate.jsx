import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import { MapPin, Info, ArrowLeft, CheckCircle2 } from 'lucide-react';
import Button from '../components/Button';
import axios from 'axios';

export const Donate = () => {
  const { user, elderlyMode, speak } = useContext(AppContext);
  const navigate = useNavigate();

  // Form states
  const [formData, setFormData] = useState({
    donor_name: user ? user.name : '',
    donor_phone: user ? user.phone : '',
    food_type: 'Cooked Meals',
    quantity: '',
    pickup_address: '',
    latitude: '',
    longitude: '',
    date: new Date().toISOString().split('T')[0],
    time: new Date().toLocaleTimeString('en-US', { hour12: false }).substring(0, 5)
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [gpsStatus, setGpsStatus] = useState('');

  // Voice narration for page context
  useEffect(() => {
    if (elderlyMode) {
      speak(
        "Donation form opened. Please type your name, phone number, choose what food you are giving, and how much. Click the detect location button to get your address automatically."
      );
    }
  }, [elderlyMode]);

  // Autofill if user logs in during session
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        donor_name: user.name,
        donor_phone: user.phone
      }));
    }
  }, [user]);

  // AI Food Feeding Estimation
  const calculatePeopleFed = (qty) => {
    const num = parseInt(qty);
    if (isNaN(num) || num <= 0) return 0;
    
    // Assume average meal portion
    if (formData.food_type === 'Cooked Meals') return num; // 1 meal feeds 1 person
    if (formData.food_type === 'Bread/Bakery') return Math.round(num * 1.5); // loafs/pieces
    if (formData.food_type === 'Fruits/Vegetables') return Math.round(num * 2); // kg
    return num; // default
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Accessibility read back for fields on typing in elderlyMode
    if (elderlyMode) {
      if (name === 'quantity' && value) {
        const fed = calculatePeopleFed(value);
        if (fed > 0) {
          speak(`${value} meals. This quantity can feed roughly ${fed} people.`);
        }
      }
    }
  };

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Location not supported by your browser');
      if (elderlyMode) speak('Location detection is not supported on this browser.');
      return;
    }

    setGpsStatus('Locating your position...');
    if (elderlyMode) speak('Finding your location. Please wait.');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setFormData((prev) => ({
          ...prev,
          latitude: latitude.toFixed(6),
          longitude: longitude.toFixed(6),
          // Fill a mock readable address based on coordinates for the local demo,
          // or user can type. This makes the demo seamless.
          pickup_address: prev.pickup_address || `Kanpur, Uttar Pradesh (GPS Coordinates: ${latitude.toFixed(4)}, ${longitude.toFixed(4)})`
        }));
        setGpsStatus('Location detected successfully!');
        if (elderlyMode) speak('Location detected. Address has been updated.');
      },
      (error) => {
        console.error('Geolocation error:', error);
        setGpsStatus('Unable to retrieve location. Please type manually.');
        if (elderlyMode) speak('Unable to find location. Please write your address in the box.');
        
        // Default coordinates fallback (Kanpur center)
        setFormData((prev) => ({
          ...prev,
          latitude: '26.4499',
          longitude: '80.3319'
        }));
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    // Field check
    if (!formData.donor_name || !formData.donor_phone || !formData.quantity || !formData.pickup_address) {
      setErrorMsg('Please fill in all the required details.');
      setLoading(false);
      if (elderlyMode) speak('Error. Please fill in your name, phone number, and pickup address.');
      return;
    }

    try {
      // If user is logged in, attach their ID
      const donationPayload = {
        ...formData,
        donor_id: user ? user.id : null
      };

      await axios.post('/api/donations', donationPayload);
      setSuccess(true);
      setLoading(false);
      
      const successSpeech = `Thank you! Your donation of ${formData.quantity} meals has been posted. An email alert has been sent to vanshagnihotri520@gmail.com. Local NGOs will contact you shortly.`;
      if (elderlyMode) {
        speak(successSpeech);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to submit donation. Please try again.');
      setLoading(false);
      if (elderlyMode) speak('Sorry, there was a connection error. Please try again.');
    }
  };

  if (success) {
    return (
      <div className={`min-h-[70vh] flex items-center justify-center transition-colors duration-200 ${
        elderlyMode ? 'bg-black text-yellow-300' : 'bg-gray-50'
      }`}>
        <div className={`max-w-md w-full mx-4 p-8 rounded-2xl border-2 text-center shadow-lg ${
          elderlyMode ? 'bg-zinc-950 border-yellow-300' : 'bg-white border-gray-100'
        }`}>
          <div className="flex justify-center mb-6">
            <CheckCircle2 className={`h-16 w-16 ${elderlyMode ? 'text-yellow-300' : 'text-green-500'}`} />
          </div>
          <h2 className={`font-extrabold mb-4 ${elderlyMode ? 'text-4xl' : 'text-2xl text-gray-900'}`}>
            Donation Saved! ❤️
          </h2>
          <p className={`mb-8 ${elderlyMode ? 'text-2xl font-bold text-yellow-100' : 'text-gray-600'}`}>
            Thank you for your generosity. A notification has been sent to nearby NGOs and an email alert has been sent to <strong>vanshagnihotri520@gmail.com</strong>.
          </p>
          <div className="space-y-4">
            <Button
              onClick={() => navigate('/find-ngo')}
              variant="primary"
              speakText="Click here to find local charities on the map right now."
              className="w-full"
            >
              Find Nearest NGO 📍
            </Button>
            <Button
              onClick={() => navigate('/')}
              variant="secondary"
              speakText="Click here to return to the home page."
              className="w-full"
            >
              Go to Home Page
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const peopleFed = calculatePeopleFed(formData.quantity);

  return (
    <div className={`py-12 transition-colors duration-200 ${elderlyMode ? 'bg-black text-yellow-300' : 'bg-gray-50'}`}>
      <div className="max-w-2xl mx-auto px-4">
        
        {/* Back Link */}
        <button
          onClick={() => navigate(-1)}
          className={`flex items-center space-x-1 mb-6 font-semibold focus:outline-none ${
            elderlyMode ? 'text-2xl text-yellow-300' : 'text-sm text-gray-600 hover:text-green-600'
          }`}
          onMouseEnter={() => { if (elderlyMode) speak('Go back to previous page'); }}
        >
          <ArrowLeft className="h-5 w-5" />
          <span>{elderlyMode ? 'Go Back' : 'Back'}</span>
        </button>

        {/* Header */}
        <div className="mb-8">
          <h1 className={`font-extrabold ${elderlyMode ? 'text-5xl font-black' : 'text-3xl text-gray-900'}`}>
            {elderlyMode ? 'Give Food Now ❤️' : 'Donate Food'}
          </h1>
          <p className={`mt-2 ${elderlyMode ? 'text-2xl text-yellow-100 font-bold' : 'text-gray-600'}`}>
            Fill out this quick form. No account needed to donate!
          </p>
        </div>

        {errorMsg && (
          <div className={`p-4 mb-6 rounded-xl border-2 ${
            elderlyMode ? 'bg-red-950/80 border-red-500 text-yellow-300 text-xl font-bold' : 'bg-red-50 border-red-100 text-red-700 text-sm'
          }`}>
            {errorMsg}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className={`p-8 rounded-2xl border-2 shadow-sm space-y-6 ${
          elderlyMode ? 'bg-zinc-950 border-yellow-300' : 'bg-white border-gray-100'
        }`}>
          
          {/* Name Field */}
          <div>
            <label className={`block font-bold mb-2 ${elderlyMode ? 'text-2xl' : 'text-sm text-gray-700'}`}>
              Donor Name / Restaurant Name *
            </label>
            <input
              type="text"
              name="donor_name"
              value={formData.donor_name}
              onChange={handleInputChange}
              placeholder="e.g. Rahul Restaurant or Grandma Mary"
              className={`w-full rounded-xl transition duration-200 focus:outline-none focus:ring-2 ${
                elderlyMode
                  ? 'bg-black border-2 border-yellow-300 text-yellow-300 p-4 text-2xl focus:ring-yellow-400'
                  : 'border border-gray-300 p-3 text-sm focus:ring-green-500'
              }`}
              onMouseEnter={() => { if (elderlyMode) speak('Enter your name or your restaurant name here.'); }}
              required
            />
          </div>

          {/* Phone Field */}
          <div>
            <label className={`block font-bold mb-2 ${elderlyMode ? 'text-2xl' : 'text-sm text-gray-700'}`}>
              Phone Number *
            </label>
            <input
              type="tel"
              name="donor_phone"
              value={formData.donor_phone}
              onChange={handleInputChange}
              placeholder="e.g. 9876543210"
              className={`w-full rounded-xl transition duration-200 focus:outline-none focus:ring-2 ${
                elderlyMode
                  ? 'bg-black border-2 border-yellow-300 text-yellow-300 p-4 text-2xl focus:ring-yellow-400'
                  : 'border border-gray-300 p-3 text-sm focus:ring-green-500'
              }`}
              onMouseEnter={() => { if (elderlyMode) speak('Enter your phone number so NGOs can call you to pick up the food.'); }}
              required
            />
          </div>

          {/* Food Type Field */}
          <div>
            <label className={`block font-bold mb-2 ${elderlyMode ? 'text-2xl' : 'text-sm text-gray-700'}`}>
              Food Category *
            </label>
            <select
              name="food_type"
              value={formData.food_type}
              onChange={handleInputChange}
              className={`w-full rounded-xl transition duration-200 focus:outline-none focus:ring-2 ${
                elderlyMode
                  ? 'bg-black border-2 border-yellow-300 text-yellow-300 p-4 text-2xl focus:ring-yellow-400'
                  : 'border border-gray-300 p-3 text-sm focus:ring-green-500'
              }`}
              onMouseEnter={() => { if (elderlyMode) speak('Choose the category of food you are donating.'); }}
            >
              <option value="Cooked Meals">Cooked Meals (Ready to eat)</option>
              <option value="Bread/Bakery">Bread & Bakery Items</option>
              <option value="Fruits/Vegetables">Fresh Fruits & Vegetables</option>
              <option value="Canned Goods">Canned / Packaged Goods</option>
            </select>
          </div>

          {/* Quantity Field */}
          <div>
            <label className={`block font-bold mb-2 ${elderlyMode ? 'text-2xl' : 'text-sm text-gray-700'}`}>
              Quantity (Number of Meals / Servings) *
            </label>
            <input
              type="number"
              name="quantity"
              value={formData.quantity}
              onChange={handleInputChange}
              placeholder="e.g. 20"
              min="1"
              className={`w-full rounded-xl transition duration-200 focus:outline-none focus:ring-2 ${
                elderlyMode
                  ? 'bg-black border-2 border-yellow-300 text-yellow-300 p-4 text-2xl focus:ring-yellow-400'
                  : 'border border-gray-300 p-3 text-sm focus:ring-green-500'
              }`}
              onMouseEnter={() => { if (elderlyMode) speak('Type how many people this food can feed.'); }}
              required
            />
            
            {/* AI Estimation Banner */}
            {peopleFed > 0 && (
              <div className={`mt-3 p-3 rounded-xl flex items-start gap-2 border ${
                elderlyMode 
                  ? 'bg-yellow-300 text-black border-yellow-400 text-xl font-bold' 
                  : 'bg-green-50 text-green-800 border-green-100 text-xs'
              }`}>
                <Info className={`shrink-0 ${elderlyMode ? 'h-6 w-6' : 'h-4 w-4 text-green-600'}`} />
                <div>
                  💡 <strong>{peopleFed} people</strong> can be fed with this quantity.
                </div>
              </div>
            )}
          </div>

          {/* Pickup Address Field */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className={`block font-bold ${elderlyMode ? 'text-2xl' : 'text-sm text-gray-700'}`}>
                Pickup Address *
              </label>
              
              <button
                type="button"
                onClick={detectLocation}
                className={`flex items-center space-x-1 font-bold ${
                  elderlyMode 
                    ? 'bg-yellow-300 text-black px-4 py-2 border-2 border-black rounded-lg text-lg' 
                    : 'text-xs text-green-600 hover:text-green-700'
                }`}
                title="Detect Address using GPS"
              >
                <MapPin className="h-4 w-4" />
                <span>{elderlyMode ? 'Auto-Detect Address 📍' : 'Get Current Location'}</span>
              </button>
            </div>
            
            <textarea
              name="pickup_address"
              value={formData.pickup_address}
              onChange={handleInputChange}
              rows="3"
              placeholder="Enter building number, street name, city, and landmarks..."
              className={`w-full rounded-xl transition duration-200 focus:outline-none focus:ring-2 ${
                elderlyMode
                  ? 'bg-black border-2 border-yellow-300 text-yellow-300 p-4 text-2xl focus:ring-yellow-400'
                  : 'border border-gray-300 p-3 text-sm focus:ring-green-500'
              }`}
              onMouseEnter={() => { if (elderlyMode) speak('Enter the complete address where the NGO should come to pick up the food.'); }}
              required
            ></textarea>
            
            {gpsStatus && (
              <p className={`mt-1 font-semibold ${elderlyMode ? 'text-lg text-yellow-300' : 'text-xs text-gray-500'}`}>
                {gpsStatus}
              </p>
            )}
          </div>

          {/* Date & Time Field */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={`block font-bold mb-2 ${elderlyMode ? 'text-2xl' : 'text-sm text-gray-700'}`}>
                Pickup Date
              </label>
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleInputChange}
                className={`w-full rounded-xl transition duration-200 focus:outline-none focus:ring-2 ${
                  elderlyMode
                    ? 'bg-black border-2 border-yellow-300 text-yellow-300 p-4 text-2xl focus:ring-yellow-400'
                    : 'border border-gray-300 p-3 text-sm focus:ring-green-500'
                }`}
              />
            </div>
            <div>
              <label className={`block font-bold mb-2 ${elderlyMode ? 'text-2xl' : 'text-sm text-gray-700'}`}>
                Preferred Time
              </label>
              <input
                type="time"
                name="time"
                value={formData.time}
                onChange={handleInputChange}
                className={`w-full rounded-xl transition duration-200 focus:outline-none focus:ring-2 ${
                  elderlyMode
                    ? 'bg-black border-2 border-yellow-300 text-yellow-300 p-4 text-2xl focus:ring-yellow-400'
                    : 'border border-gray-300 p-3 text-sm focus:ring-green-500'
                }`}
              />
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-4">
            <Button
              type="submit"
              variant="primary"
              speakText="Click here to submit the form and complete your donation request."
              className="w-full py-4 text-lg font-bold"
              disabled={loading}
            >
              {loading ? 'Submitting...' : 'Give Food Now ❤️'}
            </Button>
          </div>

        </form>
      </div>
    </div>
  );
};
export default Donate;
