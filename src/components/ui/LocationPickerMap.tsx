import L from 'leaflet';
import { MapPin } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface LocationPickerMapProps {
  latitude: number | null;
  longitude: number | null;
  onChange: (lat: number, lng: number) => void;
  readOnly?: boolean;
}

const DEFAULT_CENTER: [number, number] = [12.9716, 77.5946]; // Karnataka default

export function LocationPickerMap({
  latitude,
  longitude,
  onChange,
  readOnly = false,
}: LocationPickerMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialCenter: [number, number] =
      latitude != null && longitude != null ? [latitude, longitude] : DEFAULT_CENTER;

    const map = L.map(mapContainerRef.current).setView(initialCenter, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    if (latitude != null && longitude != null) {
      markerRef.current = L.circleMarker([latitude, longitude], {
        radius: 9,
        color: '#14532D',
        fillColor: '#16A34A',
        fillOpacity: 0.85,
        weight: 2,
      }).addTo(map);
    }

    if (!readOnly) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
        } else {
          markerRef.current = L.circleMarker([lat, lng], {
            radius: 9,
            color: '#14532D',
            fillColor: '#16A34A',
            fillOpacity: 0.85,
            weight: 2,
          }).addTo(map);
        }
        onChange(Number(lat.toFixed(6)), Number(lng.toFixed(6)));
      });
    }

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
  }, [readOnly]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const lat = Number(pos.coords.latitude.toFixed(6));
      const lng = Number(pos.coords.longitude.toFixed(6));
      onChange(lat, lng);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setView([lat, lng], 15);
        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
        } else {
          markerRef.current = L.circleMarker([lat, lng], {
            radius: 9,
            color: '#14532D',
            fillColor: '#16A34A',
            fillOpacity: 0.85,
            weight: 2,
          }).addTo(mapInstanceRef.current);
        }
      }
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
          {readOnly
            ? 'Complaint Location Coordinates'
            : 'Click on the map to pin exact complaint coordinates (optional)'}
        </span>
        {!readOnly && (
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-[#14532D] hover:bg-emerald-100"
          >
            Use My GPS Location
          </button>
        )}
      </div>
      <div
        ref={mapContainerRef}
        className="h-56 w-full rounded-xl border border-slate-200 shadow-sm z-0"
        aria-label="Interactive village location map"
      />
      {latitude != null && longitude != null && (
        <p className="text-xs text-slate-500">
          Pinned Coordinates: <span className="font-mono">{latitude}, {longitude}</span>
        </p>
      )}
    </div>
  );
}
