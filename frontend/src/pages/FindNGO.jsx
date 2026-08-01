import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import Map from '../components/Map';
import NGOCard from '../components/NGOCard';
import Button from '../components/Button';
import axios from 'axios';
import { Search, Compass, AlertCircle, CheckCircle2 } from 'lucide-react';

export const FindNGO = () => {
  const { elderlyMode, speak } = useContext(AppContext);
  const [ngos, setNgos] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [gpsStatus, setGpsStatus] = useState('');
  const [selectedNgo, setSelectedNgo] = useState(null);
  
  // Request pickup state
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [targetNgo, setTargetNgo] = useState(null);
  const [requestDetails, setRequestDetails] = useState({ name: '', phone: '', meals: '10' });
  const [requestSuccess, setRequestSuccess] = useState(false);
  const [requestLoading, setRequestLoading] = useState(false);

  // Narration when page loads
  useEffect(() => {
    if (elderlyMode) {
      speak(
        "Find Charity page opened. We are searching for nearby NGOs using your location. You can view them on the map or read them from the list below."
      );
    }
  }, [elderlyMode]);

  // Request browser location and fetch NGOs
  const getCoordinatesAndNgos = () => {
    setLoading(true);
    if (!navigator.geolocation) {
      setGpsStatus('Location not supported, using default center.');
      // Use Kanpur default coordinates
      fetchNgos(26.4499, 80.3319);
      return;
    }

    setGpsStatus('Detecting location...');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserLocation([latitude, longitude]);
        setGpsStatus('Location matched!');
        fetchNgos(latitude, longitude);
      },
      (error) => {
        console.error('GPS block:', error);
        setGpsStatus('Location access denied. Using default center.');
        // Fallback to Kanpur
        setUserLocation([26.4499, 80.3319]);
        fetchNgos(26.4499, 80.3319);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const fetchNgos = async (lat, lng) => {
    try {
      const res = await axios.get(`/api/ngos?lat=${lat}&lng=${lng}`);
      setNgos(res.data);
      setLoading(false);
      
      if (elderlyMode && res.data.length > 0) {
        speak(`Found ${res.data.length} charities near you. The closest is ${res.data[0].ngo_name}, which is ${res.data[0].distance} kilometers away.`);
      }
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    getCoordinatesAndNgos();
  }, []);

  const handleSelectNgo = (ngo) => {
    setTargetNgo(ngo);
    setShowRequestModal(true);
    if (elderlyMode) {
      speak(`Requesting pickup from ${ngo.ngo_name}. Please type your name, phone, and food quantity to confirm.`);
    }
  };

  const handleSendPickupRequest = async (e) => {
    e.preventDefault();
    setRequestLoading(true);

    try {
      // Create a guest donation linked immediately to this NGO
      const payload = {
        donor_name: requestDetails.name,
        donor_phone: requestDetails.phone,
        food_type: 'Cooked Meals',
        quantity: parseInt(requestDetails.meals),
        pickup_address: 'Request from Find NGO Page',
        latitude: userLocation ? userLocation[0] : 26.4499,
        longitude: userLocation ? userLocation[1] : 80.3319,
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString('en-US', { hour12: false }).substring(0, 5)
      };

      // Submit donation
      const donRes = await axios.post('/api/donations', payload);
      const donationId = donRes.data.donationId;

      // Automatically assign/accept this donation for this NGO
      await axios.patch(`/api/donations/${donationId}`, {
        status: 'Accepted',
        ngo_id: targetNgo.id
      });

      setRequestSuccess(true);
      setRequestLoading(false);
      if (elderlyMode) {
        speak(`Request sent successfully. ${targetNgo.ngo_name} has accepted your request and will contact you at ${requestDetails.phone}.`);
      }
    } catch (err) {
      console.error(err);
      setRequestLoading(false);
    }
  };

  const closeRequestModal = () => {
    setShowRequestModal(false);
    setTargetNgo(null);
    setRequestSuccess(false);
  };

  return (
    <div className={`py-12 transition-colors duration-200 ${elderlyMode ? 'bg-black text-yellow-300' : 'bg-gray-50'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className={`font-extrabold ${elderlyMode ? 'text-5xl font-black' : 'text-3xl text-gray-900'}`}>
              {elderlyMode ? 'Find Charity Nearby 📍' : 'Find Nearest NGO'}
            </h1>
            <p className={`mt-2 ${elderlyMode ? 'text-2xl text-yellow-100 font-bold' : 'text-gray-600'}`}>
              Locate NGOs around you and request quick food collection.
            </p>
          </div>
          
          <button
            onClick={getCoordinatesAndNgos}
            className={`flex items-center space-x-2 font-bold rounded-xl transition duration-150 ${
              elderlyMode 
                ? 'bg-yellow-300 text-black border-2 border-black px-6 py-4 text-xl' 
                : 'bg-green-600 hover:bg-green-700 text-white px-5 py-3 text-sm shadow-sm'
            }`}
          >
            <Compass className="h-5 w-5" />
            <span>{elderlyMode ? 'Refresh Location 📍' : 'Update Location'}</span>
          </button>
        </div>

        {gpsStatus && (
          <div className={`p-3 mb-6 rounded-xl flex items-center gap-2 border ${
            elderlyMode
              ? 'bg-zinc-900 border-yellow-300 text-yellow-300 text-xl font-bold'
              : 'bg-gray-100 border-gray-200 text-gray-700 text-xs'
          }`}>
            <AlertCircle className="h-4 w-4 text-yellow-400" />
            <span>GPS Status: {gpsStatus}</span>
          </div>
        )}

        {/* Map and Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* List side */}
          <div className="lg:col-span-1 space-y-6">
            <h2 className={`font-bold border-b pb-2 ${
              elderlyMode ? 'text-3xl border-yellow-300' : 'text-xl text-gray-800 border-gray-200'
            }`}>
              Nearest NGO partners
            </h2>

            {loading ? (
              <div className="text-center py-12">
                <p className={`animate-pulse ${elderlyMode ? 'text-3xl font-bold' : 'text-gray-500'}`}>
                  Searching for charities...
                </p>
              </div>
            ) : ngos.length === 0 ? (
              <div className="text-center py-12">
                <p className={elderlyMode ? 'text-2xl font-bold' : 'text-gray-500'}>
                  No NGOs found in this area.
                </p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                {ngos.map((ngo) => (
                  <NGOCard
                    key={ngo.id}
                    ngo={ngo}
                    onSelect={handleSelectNgo}
                    actionLabel={elderlyMode ? 'Get Food Picked Up ❤️' : 'Request Pickup'}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Map side */}
          <div className="lg:col-span-2">
            <Map
              userLocation={userLocation}
              ngos={ngos}
              selectedNgo={selectedNgo}
            />
            <div className={`mt-4 p-4 rounded-xl border ${
              elderlyMode ? 'bg-zinc-950 border-yellow-300 text-xl' : 'bg-white border-gray-200 text-sm text-gray-500'
            }`}>
              <strong>Note:</strong> Double-click or tap on the red pins on the map to see NGO contact details, opening times, and phone numbers.
            </div>
          </div>

        </div>

      </div>

      {/* REQUEST PICKUP POPUP MODAL */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 flex items-center justify-center p-4">
          <div className={`max-w-md w-full rounded-2xl border-2 p-6 shadow-2xl ${
            elderlyMode ? 'bg-black border-yellow-300 text-yellow-300' : 'bg-white text-gray-900 border-gray-100'
          }`}>
            
            {requestSuccess ? (
              <div className="text-center py-6">
                <div className="flex justify-center mb-4">
                  <CheckCircle2 className="h-16 w-16 text-green-500" />
                </div>
                <h3 className={`font-bold mb-2 ${elderlyMode ? 'text-3xl' : 'text-xl'}`}>
                  Request Submitted!
                </h3>
                <p className={`mb-6 ${elderlyMode ? 'text-xl' : 'text-sm text-gray-600'}`}>
                  <strong>{targetNgo.ngo_name}</strong> has received your food alert and will contact you soon.
                </p>
                <Button onClick={closeRequestModal} variant="primary" className="w-full">
                  Close Window
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSendPickupRequest} className="space-y-4">
                <h3 className={`font-bold border-b pb-2 ${elderlyMode ? 'text-3xl border-yellow-300' : 'text-xl border-gray-200'}`}>
                  Request Food Pickup
                </h3>
                <p className={elderlyMode ? 'text-xl text-yellow-100' : 'text-xs text-gray-500'}>
                  Sending pickup request to: <strong className="text-red-500">{targetNgo.ngo_name}</strong>
                </p>

                <div>
                  <label className={`block font-bold mb-1 ${elderlyMode ? 'text-xl' : 'text-xs text-gray-700'}`}>
                    Your Name / Restaurant Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={requestDetails.name}
                    onChange={(e) => setRequestDetails({ ...requestDetails, name: e.target.value })}
                    placeholder="e.g. Rahul's Diner"
                    className={`w-full rounded-lg ${
                      elderlyMode ? 'bg-black border-2 border-yellow-300 text-yellow-300 p-3 text-lg' : 'border p-2 text-sm'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block font-bold mb-1 ${elderlyMode ? 'text-xl' : 'text-xs text-gray-700'}`}>
                    Your Contact Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={requestDetails.phone}
                    onChange={(e) => setRequestDetails({ ...requestDetails, phone: e.target.value })}
                    placeholder="e.g. 9876543210"
                    className={`w-full rounded-lg ${
                      elderlyMode ? 'bg-black border-2 border-yellow-300 text-yellow-300 p-3 text-lg' : 'border p-2 text-sm'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block font-bold mb-1 ${elderlyMode ? 'text-xl' : 'text-xs text-gray-700'}`}>
                    Estimated Meals Count *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={requestDetails.meals}
                    onChange={(e) => setRequestDetails({ ...requestDetails, meals: e.target.value })}
                    className={`w-full rounded-lg ${
                      elderlyMode ? 'bg-black border-2 border-yellow-300 text-yellow-300 p-3 text-lg' : 'border p-2 text-sm'
                    }`}
                  />
                </div>

                <div className="flex gap-4 pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={requestLoading}
                    className="flex-1"
                  >
                    {requestLoading ? 'Sending...' : 'Confirm Request'}
                  </Button>
                  
                  <Button
                    type="button"
                    onClick={closeRequestModal}
                    variant="secondary"
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}

    </div>
  );
};
export default FindNGO;
