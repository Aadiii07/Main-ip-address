import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { motion } from 'framer-motion';
import L from 'leaflet';

import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl,
  iconUrl,
  shadowUrl,
});

const openGoogleMaps = (lat, lng) => {
  window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank', 'noopener,noreferrer');
};

const MapUpdater = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: false });
  }, [center, map]);
  return null;
};

const MapInteractions = ({ lat, lng }) => {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    container.style.cursor = 'pointer';
    map.scrollWheelZoom.enable();
    map.dragging.enable();
    map.touchZoom.enable();
    map.doubleClickZoom.enable();
    map.boxZoom.enable();
    map.keyboard.enable();

    const t1 = window.setTimeout(() => map.invalidateSize(), 100);
    const t2 = window.setTimeout(() => map.invalidateSize(), 400);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      container.style.cursor = '';
    };
  }, [map]);

  useMapEvents({
    click(e) {
      openGoogleMaps(e.latlng.lat, e.latlng.lng);
    },
  });

  return null;
};

const MapSection = ({ lat, lng, city, country }) => {
  const latitude = Number(lat) || 0;
  const longitude = Number(lng) || 0;
  const position = [latitude, longitude];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="glass w-full h-[400px] rounded-2xl overflow-hidden shadow-lg border border-slate-200 dark:border-slate-700/50 p-2 relative z-10"
    >
      <MapContainer
        center={position}
        zoom={13}
        minZoom={3}
        maxZoom={18}
        scrollWheelZoom
        dragging
        touchZoom
        doubleClickZoom
        boxZoom
        keyboard
        zoomControl
        className="w-full h-full rounded-xl cursor-pointer"
        style={{ height: '100%', width: '100%', cursor: 'pointer', touchAction: 'none' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker
          position={position}
          eventHandlers={{
            click: (e) => {
              L.DomEvent.stopPropagation(e);
              openGoogleMaps(latitude, longitude);
            },
          }}
        >
          <Popup>
            <div className="font-semibold text-slate-800">
              {city ? `${city}, ${country}` : 'Location'}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {latitude}, {longitude}
            </div>
            <button
              type="button"
              onClick={() => openGoogleMaps(latitude, longitude)}
              className="text-xs text-brand mt-1 inline-block hover:underline cursor-pointer"
            >
              Open in Google Maps
            </button>
          </Popup>
        </Marker>
        <MapUpdater center={position} />
        <MapInteractions lat={latitude} lng={longitude} />
      </MapContainer>
    </motion.div>
  );
};

export default MapSection;
