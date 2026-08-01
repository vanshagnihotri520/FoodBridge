import React, { useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import { Heart, Landmark, ShieldCheck, HelpCircle, Utensils, Award, Users } from 'lucide-react';
import Button from '../components/Button';

export const Home = () => {
  const { elderlyMode, speak } = useContext(AppContext);
  const navigate = useNavigate();

  // Voice greeting on page load (if in simple mode)
  useEffect(() => {
    if (elderlyMode) {
      speak(
        "Welcome to FoodBridge. We make it easy to donate extra food. Use the two large buttons in the middle of the screen. The first one is to Give Food Now. The second one is to Find a Charity Near You."
      );
    }
  }, [elderlyMode]);

  const handleLink = (path, speakMsg) => {
    if (elderlyMode) {
      speak(speakMsg);
    }
    navigate(path);
  };

  // Modern stats data
  const stats = [
    { label: 'Meals Donated', value: '45,820+', icon: Utensils, color: 'text-green-600' },
    { label: 'NGO Partners', value: '54', icon: Landmark, color: 'text-blue-600' },
    { label: 'Active Donors', value: '1,200+', icon: Users, color: 'text-rose-600' },
  ];

  return (
    <div className={`transition-colors duration-200 ${elderlyMode ? 'bg-black text-yellow-300' : 'bg-gray-50 text-gray-900'}`}>
      
      {/* HERO SECTION */}
      <section className={`relative overflow-hidden ${
        elderlyMode 
          ? 'py-20 border-b-4 border-yellow-300' 
          : 'py-24 bg-gradient-to-br from-green-50 via-white to-green-100/30'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold mb-6 ${
            elderlyMode
              ? 'bg-yellow-300 text-black text-2xl border-2 border-black'
              : 'bg-green-100 text-green-800 text-sm'
          }`}>
            <Heart className="h-4 w-4 fill-current text-red-500" />
            Simple Food Donation
          </span>

          <h1 className={`font-extrabold tracking-tight mb-8 ${
            elderlyMode ? 'text-6xl font-black leading-tight' : 'text-5xl md:text-6xl text-gray-900 leading-tight'
          }`}>
            Don't Waste Food,<br />
            <span className={elderlyMode ? 'text-white' : 'text-green-600'}>Share It With Someone Who Needs It</span>
          </h1>

          <p className={`max-w-2xl mx-auto mb-10 ${
            elderlyMode ? 'text-3xl text-yellow-100 leading-relaxed font-bold' : 'text-lg text-gray-600'
          }`}>
            Connecting restaurants, catering services, and home kitchens directly with local shelters and NGOs. Fast, reliable, and accessible to everyone.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row justify-center items-center gap-6 max-w-xl mx-auto">
            <Button
              onClick={() => handleLink('/donate', 'Going to the food donation form')}
              variant="primary"
              speakText="Give Food Now. Click here to open the simple donation form."
              className="w-full sm:w-auto min-w-[240px]"
            >
              Give Food Now ❤️
            </Button>
            
            <Button
              onClick={() => handleLink('/find-ngo', 'Going to the find charity map page')}
              variant="secondary"
              speakText="Find NGO Nearby. Click here to search for nearby charities on the map."
              className="w-full sm:w-auto min-w-[240px]"
            >
              Find NGO Nearby 📍
            </Button>
          </div>
        </div>
      </section>

      {/* STATS SECTION */}
      <section className={`py-12 ${elderlyMode ? 'bg-zinc-950 border-b-4 border-yellow-300' : 'bg-white'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            {stats.map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <div 
                  key={idx}
                  className={`p-6 rounded-2xl border transition duration-150 ${
                    elderlyMode 
                      ? 'border-yellow-300/40 bg-black text-yellow-300' 
                      : 'border-gray-100 bg-gray-50/50 hover:bg-gray-50'
                  }`}
                  onMouseEnter={() => {
                    if (elderlyMode) speak(`${stat.value} ${stat.label}`);
                  }}
                >
                  <div className="flex justify-center mb-3">
                    <Icon className={`h-8 w-8 ${elderlyMode ? 'text-yellow-300' : stat.color}`} />
                  </div>
                  <div className={`font-extrabold ${elderlyMode ? 'text-5xl font-black text-white' : 'text-4xl text-gray-900'}`}>
                    {stat.value}
                  </div>
                  <div className={`font-semibold mt-2 ${elderlyMode ? 'text-2xl text-yellow-300' : 'text-gray-600'}`}>
                    {stat.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className={`text-center font-extrabold mb-16 ${
            elderlyMode ? 'text-5xl font-black text-yellow-300' : 'text-3xl md:text-4xl text-gray-900'
          }`}>
            How FoodBridge Works
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            {/* Step 1 */}
            <div className="text-center flex flex-col items-center">
              <div className={`rounded-full p-6 mb-6 flex items-center justify-center ${
                elderlyMode ? 'bg-yellow-300 text-black text-3xl font-black h-16 w-16' : 'bg-green-100 text-green-600 h-14 w-14'
              }`}>
                {elderlyMode ? '1' : <Heart className="h-6 w-6" />}
              </div>
              <h3 className={`font-bold mb-3 ${elderlyMode ? 'text-3xl' : 'text-xl text-gray-800'}`}>
                1. List Extra Food
              </h3>
              <p className={elderlyMode ? 'text-2xl text-yellow-100 font-bold' : 'text-gray-600'}>
                Fill out our simple form with your name, phone number, food type, and how many people it can feed.
              </p>
            </div>

            {/* Step 2 */}
            <div className="text-center flex flex-col items-center">
              <div className={`rounded-full p-6 mb-6 flex items-center justify-center ${
                elderlyMode ? 'bg-yellow-300 text-black text-3xl font-black h-16 w-16' : 'bg-green-100 text-green-600 h-14 w-14'
              }`}>
                {elderlyMode ? '2' : <Landmark className="h-6 w-6" />}
              </div>
              <h3 className={`font-bold mb-3 ${elderlyMode ? 'text-3xl' : 'text-xl text-gray-800'}`}>
                2. Matches with NGO
              </h3>
              <p className={elderlyMode ? 'text-2xl text-yellow-100 font-bold' : 'text-gray-600'}>
                Our system finds the nearest available NGO using location coordinates and alerts them immediately.
              </p>
            </div>

            {/* Step 3 */}
            <div className="text-center flex flex-col items-center">
              <div className={`rounded-full p-6 mb-6 flex items-center justify-center ${
                elderlyMode ? 'bg-yellow-300 text-black text-3xl font-black h-16 w-16' : 'bg-green-100 text-green-600 h-14 w-14'
              }`}>
                {elderlyMode ? '3' : <ShieldCheck className="h-6 w-6" />}
              </div>
              <h3 className={`font-bold mb-3 ${elderlyMode ? 'text-3xl' : 'text-xl text-gray-800'}`}>
                3. Pickup & Feed
              </h3>
              <p className={elderlyMode ? 'text-2xl text-yellow-100 font-bold' : 'text-gray-600'}>
                The NGO arrives at your door to pick up the fresh food and distribute it to local shelters.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CALL TO ACTION FOR OLDER GENERATIONS */}
      {elderlyMode && (
        <section className="py-12 bg-yellow-300 text-black text-center font-black border-t-4 border-b-4 border-yellow-400">
          <div className="max-w-3xl mx-auto px-4">
            <h2 className="text-4xl mb-4">Need Help Donating? 🔊</h2>
            <p className="text-2xl mb-6">
              You do not need to register! Just click the button below, type your name, phone number, and address, and we will do the rest.
            </p>
            <Button
              onClick={() => handleLink('/donate', 'Opening the simple donation form')}
              variant="primary"
              speakText="Click here to open the simplified donation form immediately."
              className="bg-black text-yellow-300 border-black hover:bg-neutral-800 hover:text-yellow-400 text-2xl py-5 px-10 mx-auto"
            >
              Start Donation Now ❤️
            </Button>
          </div>
        </section>
      )}
    </div>
  );
};
export default Home;
