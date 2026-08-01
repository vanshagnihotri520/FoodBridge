import React, { useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { Phone, MapPin, Clock, ArrowRight } from 'lucide-react';
import Button from './Button';

export const NGOCard = ({ ngo, onSelect, actionLabel = 'Request Pickup' }) => {
  const { elderlyMode, speak } = useContext(AppContext);

  const speakInfo = () => {
    if (elderlyMode) {
      speak(
        `${ngo.ngo_name}. Located at ${ngo.address}. ${ngo.distance ? `${ngo.distance} kilometers away.` : ''} Contact phone is ${ngo.contact}. Available ${ngo.availability}. Click the yellow button below to request a pickup from them.`
      );
    }
  };

  return (
    <div
      onMouseEnter={speakInfo}
      className={`rounded-2xl transition-all duration-200 border-2 overflow-hidden flex flex-col justify-between ${
        elderlyMode
          ? 'bg-black border-yellow-300 text-yellow-300 p-6 space-y-4 focus:ring-4 focus:ring-yellow-400'
          : 'bg-white border-gray-100 hover:border-green-200 hover:shadow-lg p-5 shadow-sm space-y-3'
      }`}
    >
      <div>
        <div className="flex justify-between items-start">
          <h3 className={`font-bold ${elderlyMode ? 'text-3xl font-black' : 'text-lg text-gray-800'}`}>
            {ngo.ngo_name}
          </h3>
          {ngo.distance !== undefined && (
            <span className={`rounded-full font-bold px-3 py-1 ${
              elderlyMode 
                ? 'bg-yellow-300 text-black text-xl border border-black' 
                : 'bg-green-50 text-green-700 text-xs'
            }`}>
              {ngo.distance} km away
            </span>
          )}
        </div>

        <div className={`mt-3 space-y-2 ${elderlyMode ? 'text-xl' : 'text-sm text-gray-600'}`}>
          <p className="flex items-center space-x-2">
            <MapPin className={`shrink-0 ${elderlyMode ? 'h-6 w-6 text-yellow-300' : 'h-4 w-4 text-gray-400'}`} />
            <span>{ngo.address}</span>
          </p>
          <p className="flex items-center space-x-2">
            <Phone className={`shrink-0 ${elderlyMode ? 'h-6 w-6 text-yellow-300' : 'h-4 w-4 text-gray-400'}`} />
            <span>{ngo.contact}</span>
          </p>
          <p className="flex items-center space-x-2">
            <Clock className={`shrink-0 ${elderlyMode ? 'h-6 w-6 text-yellow-300' : 'h-4 w-4 text-gray-400'}`} />
            <span>Available: {ngo.availability}</span>
          </p>
        </div>
      </div>

      <div className="pt-2">
        <Button
          onClick={() => onSelect(ngo)}
          variant="primary"
          speakText={`Send request to ${ngo.ngo_name} for picking up your food donation.`}
          className="w-full"
        >
          <span className="flex items-center justify-center space-x-2">
            <span>{actionLabel}</span>
            <ArrowRight className={elderlyMode ? 'h-6 w-6' : 'h-4 w-4'} />
          </span>
        </Button>
      </div>
    </div>
  );
};
export default NGOCard;
