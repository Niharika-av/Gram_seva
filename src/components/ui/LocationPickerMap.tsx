import L from 'leaflet';
import { Loader2, MapPin, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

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

  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);
  const [placeQuery, setPlaceQuery] = useState('');
  const [geoError, setGeoError] = useState<string | null>(null);

  const placeMarker = (lat: number, lng: number, zoom?: number) => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (zoom) {
      map.setView([lat, lng], zoom);
    }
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
  };

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialCenter: [number, number] =
      latitude != null && longitude != null ? [latitude, longitude] : DEFAULT_CENTER;

    const map = L.map(mapContainerRef.current).setView(initialCenter, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    mapInstanceRef.current = map;

    if (latitude != null && longitude != null) {
      placeMarker(latitude, longitude);
    }

    if (!readOnly) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        const lat = Number(e.latlng.lat.toFixed(6));
        const lng = Number(e.latlng.lng.toFixed(6));
        setGeoError(null);
        placeMarker(lat, lng);
        onChange(lat, lng);
      });
    }

    // Ensure Leaflet calculates container dimensions accurately after mount
    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 250);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
  }, [readOnly]);

  const handleUseCurrentLocation = () => {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser. Click on the map to pin a location.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        placeMarker(lat, lng, 16);
        onChange(lat, lng);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError(
            'Location permission was denied. Allow location access in your browser, or search/click on the map.'
          );
        } else if (err.code === err.TIMEOUT) {
          setGeoError('GPS request timed out. Please try again or click on the map to pin.');
        } else {
          setGeoError('Unable to detect your location. Please search your village or click on the map.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSearchPlace = async () => {
    const q = placeQuery.trim();
    if (!q) return;
    setGeoError(null);
    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`
      );
      const data = (await res.json()) as Array<{ lat: string; lon: string }>;
      if (!data.length) {
        setGeoError(`Could not find "${q}". Try adding district/state or click directly on the map.`);
      } else {
        const lat = Number(Number(data[0].lat).toFixed(6));
        const lng = Number(Number(data[0].lon).toFixed(6));
        placeMarker(lat, lng, 15);
        onChange(lat, lng);
      }
    } catch {
      setGeoError('Map search failed. Click directly on the map to pin coordinates.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
          {readOnly
            ? 'Complaint Location Coordinates'
            : 'Click on the map, search your village, or use GPS (optional)'}
        </span>
        {!readOnly && (
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={locating}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-[#14532D] hover:bg-emerald-100 disabled:opacity-60"
          >
            {locating && <Loader2 className="h-3 w-3 animate-spin" />}
            <span>{locating ? 'Detecting GPS...' : 'Use My GPS Location'}</span>
          </button>
        )}
      </div>

      {!readOnly && (
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={placeQuery}
              onChange={(e) => setPlaceQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSearchPlace();
                }
              }}
              placeholder="Search village or town (e.g., Doddaballapur, Karnataka)"
              className="w-full rounded-lg border border-slate-300 py-1.5 pl-8 pr-3 text-xs focus:border-[#16A34A] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleSearchPlace}
            disabled={searching}
            className="rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-60"
          >
            {searching ? 'Finding...' : 'Find'}
          </button>
        </div>
      )}

      {geoError && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
          {geoError}
        </p>
      )}

      <div
        ref={mapContainerRef}
        className="z-0 h-60 w-full rounded-xl border border-slate-200 shadow-sm"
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
