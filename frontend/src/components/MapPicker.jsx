import {
  GoogleMap,
  Marker,
  StandaloneSearchBox,
} from "@react-google-maps/api";

import { useEffect, useMemo, useRef, useState } from "react";
import { MapPin } from "lucide-react";

const defaultCenter = {
  lat: 17.385,
  lng: 78.4867,
};

const mapsReady = () => {
  const maps = window.google?.maps;
  return typeof maps?.Map === "function" &&
    typeof maps?.places?.SearchBox === "function";
};

export default function MapPicker({ onChange, initialLocation = null }) {
  const mapRef = useRef(null);
  const searchRef = useRef(null);
  const mountedRef = useRef(false);
  const selectionVersion = useRef(0);

  const [marker, setMarker] = useState(() => initialLocation ? { lat: initialLocation.latitude, lng: initialLocation.longitude } : defaultCenter);
  const [address, setAddress] = useState(() => initialLocation?.address || "");
  const [loadingLocation, setLoadingLocation] = useState(!initialLocation);
  const [ready, setReady] = useState(mapsReady);
  const [mapsUnavailable, setMapsUnavailable] = useState(() => !import.meta.env.VITE_GOOGLE_MAPS_API_KEY);

  const center = useMemo(() => marker, [marker]);

  useEffect(() => { mountedRef.current = true; return () => { mountedRef.current = false; selectionVersion.current++; }; }, []);

  /* ================= CURRENT LOCATION ================= */

  useEffect(() => {
    if (initialLocation || !navigator.geolocation) {
      setLoadingLocation(false);
      return;
    }

    const version = selectionVersion.current;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!mountedRef.current || selectionVersion.current !== version) return;
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        setMarker({ lat, lng });
        reverseGeocode(lat, lng);

        setLoadingLocation(false);
      },
      () => {
        setLoadingLocation(false);
      }
    );
  }, []);

  useEffect(() => {
    if (mapsReady()) { setReady(true); return undefined; }
    if (!import.meta.env.VITE_GOOGLE_MAPS_API_KEY) return undefined;

    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      if (mapsReady()) {
        setReady(true);
        setMapsUnavailable(false);
        window.clearInterval(timer);
      } else if (Date.now() - startedAt >= 12000) {
        setMapsUnavailable(true);
        window.clearInterval(timer);
      }
    }, 300);

    return () => window.clearInterval(timer);
  }, []);

  /* ================= REVERSE GEOCODE ================= */

  const reverseGeocode = (lat, lng) => {
    if (typeof window.google?.maps?.Geocoder !== "function") return;

    const geocoder = new window.google.maps.Geocoder();
    const version = ++selectionVersion.current;

    geocoder.geocode(
      {
        location: { lat, lng },
      },
      (results, status) => {
        if (mountedRef.current && version === selectionVersion.current && status === "OK" && results?.length) {
          const formatted = results[0].formatted_address;

          setAddress(formatted);

          onChange({
            address: formatted,
            latitude: lat,
            longitude: lng,
          });
        }
      }
    );
  };

  /* ================= MAP CLICK ================= */

  const onMapClick = (e) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();

    setMarker({ lat, lng });

    reverseGeocode(lat, lng);
  };

  /* ================= MARKER DRAG ================= */

  const onMarkerDragEnd = (e) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();

    setMarker({ lat, lng });

    reverseGeocode(lat, lng);
  };

  /* ================= SEARCH ================= */

  const onPlacesChanged = () => {
    if (!searchRef.current) return;

    const places = searchRef.current.getPlaces?.();

    if (!places || places.length === 0) return;

    const place = places[0];

    if (!place.geometry || !place.geometry.location) return;

    const lat = place.geometry.location.lat();
    const lng = place.geometry.location.lng();

    const formatted = place.formatted_address || place.name || "";
    selectionVersion.current++;

    setMarker({ lat, lng });
    setAddress(formatted);

    if (mapRef.current) {
      mapRef.current.panTo({ lat, lng });
    }

    onChange({
      address: formatted,
      latitude: lat,
      longitude: lng,
    });
  };

  /* ================= WAIT FOR GOOGLE ================= */

  if (!ready && mapsUnavailable) {
    return (
      <div className="flex h-80 flex-col items-center justify-center rounded-2xl border border-[#E9DFCE] bg-[#FFFDFA] px-6 text-center">
        <MapPin className="mb-3 h-12 w-12 rounded-full bg-[#FFF0A7] p-3 text-[#171717]" aria-hidden="true" />
        <p className="font-extrabold text-[#171717]">Map is unavailable</p>
        <p className="mt-2 text-sm text-[#534C40]">
          The map could not be loaded. Please check your connection and try again later.
        </p>
      </div>
    );
  }

  if (!ready || loadingLocation) {
    return (
      <div className="flex h-80 flex-col items-center justify-center gap-3 rounded-2xl border border-[#E9DFCE] bg-white">
        <div className="captain-session-loading__spinner" aria-hidden="true"/><p role="status" className="text-sm font-semibold text-[#534C40]">Loading map...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <label className="text-sm font-extrabold text-[#171717]">
        Select Home Location
      </label>

      <StandaloneSearchBox
        onLoad={(searchBox) => {
          searchRef.current = searchBox;
        }}
        onPlacesChanged={onPlacesChanged}
      >
        <input
          type="text"
          placeholder="Search your address..."
          className="w-full rounded-xl border border-[#E9DFCE] bg-white p-3 text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#FFD400]"
        />
      </StandaloneSearchBox>

      <GoogleMap
        mapContainerStyle={{
          width: "100%",
          height: "clamp(200px, calc(var(--asan-layout-height) * 0.48), 340px)",
          borderRadius: "20px",
        }}
        center={center}
        zoom={16}
        onLoad={(map) => {
          mapRef.current = map;
        }}
        onClick={onMapClick}
      >
        <Marker
          position={marker}
          draggable
          onDragEnd={onMarkerDragEnd}
        />
      </GoogleMap>

      {address && (
        <div className="rounded-2xl border border-[#E9DFCE] bg-[#FFFDFA] p-4">
          <div className="flex items-center gap-2 mb-2">
            <MapPin
              size={18}
              className="text-[#171717]"
            />

            <span className="text-sm font-extrabold text-[#171717]">
              Selected Location
            </span>
          </div>

          <p className="text-sm text-[#534C40] leading-6">
            {address}
          </p>
        </div>
      )}
    </div>
  );
}
