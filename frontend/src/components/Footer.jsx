import React, { useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { Heart } from 'lucide-react';

export const Footer = () => {
  const { elderlyMode } = useContext(AppContext);

  return (
    <footer className={`border-t transition-colors duration-200 ${
      elderlyMode 
        ? 'bg-black border-yellow-300 text-yellow-300 py-10' 
        : 'bg-white border-gray-100 py-8'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="flex justify-center items-center space-x-2 mb-4">
          <Heart className={`h-5 w-5 ${elderlyMode ? 'text-yellow-300 fill-current' : 'text-green-600'}`} />
          <span className={`font-bold ${elderlyMode ? 'text-2xl font-black text-yellow-300' : 'text-lg text-gray-800'}`}>
            FoodBridge
          </span>
        </div>
        <p className={`max-w-md mx-auto ${elderlyMode ? 'text-xl text-yellow-100 font-bold' : 'text-sm text-gray-500'}`}>
          Connecting local restaurants and donors directly to nearby NGOs. Working together to reduce waste and eliminate hunger.
        </p>
        <div className={`mt-4 border-t pt-4 ${elderlyMode ? 'border-yellow-300/30' : 'border-gray-100'}`}>
          <p className={elderlyMode ? 'text-xl font-black text-yellow-300' : 'text-xs text-gray-400'}>
            &copy; {new Date().getFullYear()} FoodBridge. Built with ❤️ for community safety.
          </p>
        </div>
      </div>
    </footer>
  );
};
export default Footer;
