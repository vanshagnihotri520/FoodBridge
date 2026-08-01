import React, { useEffect, useContext } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { AppContext } from '../context/AppContext';

// Fix for default marker icons in Vite-packaged Leaflet
const donorIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const ngoIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Component to dynamically re-center map
function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, 13);
    }
  }, [center, map]);
  return null;
}

export const Map = ({ userLocation, ngos = [], selectedNgo = null }) => {
  const { elderlyMode } = useContext(AppContext);
  const defaultCenter = [26.4499, 80.3319]; // Kanpur coordinates
  const center = userLocation || (selectedNgo ? [selectedNgo.latitude, selectedNgo.longitude] : defaultCenter);

  return (
    <div className={`w-full h-[400px] rounded-2xl overflow-hidden border-2 relative ${
      elderlyMode ? 'border-yellow-300 shadow-2xl' : 'border-gray-200 shadow-inner'
    }`}>
      <MapContainer
        center={center}
        zoom={13}
        scrollWheelZoom={false}
        className="w-full h-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Recenter behavior */}
        <RecenterMap center={center} />

        {/* User Location Marker */}
        {userLocation && (
          <Marker position={userLocation} icon={donorIcon}>
            <Popup>
              <div className="font-bold text-center">
                <p className="text-green-700">You Are Here 📍</p>
                <p className="text-xs text-gray-500 font-normal">Donor / Pickup Location</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* NGOs Markers */}
        {ngos.map((ngo) => (
          <Marker
            key={ngo.id}
            position={[ngo.latitude, ngo.longitude]}
            icon={ngoIcon}
          >
            <Popup>
              <div className="text-center p-1">
                <p className="font-bold text-gray-900">{ngo.ngo_name}</p>
                <p className="text-xs text-gray-600 mt-1">{ngo.address}</p>
                <p className="text-xs text-gray-500">{ngo.contact}</p>
                {ngo.distance !== undefined && (
                  <p className="text-xs font-semibold text-red-600 mt-1">{ngo.distance} km away</p>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Selected NGO Marker Highlight */}
        {selectedNgo && !ngos.some(n => n.id === selectedNgo.id) && (
          <Marker position={[selectedNgo.latitude, selectedNgo.longitude]} icon={ngoIcon}>
            <Popup>
              <div className="text-center">
                <p className="font-bold">{selectedNgo.ngo_name}</p>
                <p className="text-xs">{selectedNgo.address}</p>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
      
      {elderlyMode && (
        <div className="absolute bottom-2 left-2 z-[1000] bg-black text-yellow-300 font-bold px-3 py-1 rounded text-sm border border-yellow-300">
          Green Pin: You | Red Pin: NGOs
        </div>
      )}
    </div>
  );
};
export default Map;
