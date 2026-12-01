"use client";

import { useState, useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMapEvents,
  useMap
} from "react-leaflet";
import L from "leaflet";

const markerIcon = L.icon({
  iconUrl: "/marker-icon.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function SelectLocation({ onChange }) {
  useMapEvents({
    click(e) {
      onChange(e.latlng.lat, e.latlng.lng);
    },
  });

  return null;
}

function ChangeView({ position }) {
  const map = useMap();

  const lat = position[0];
  const lng = position[1];

  useEffect(() => {
    map.setView([lat, lng], map.getZoom());
  }, [map, lat, lng]);

  return null;
}

export default function LocationPicker({
  latitude,
  longitude,
  onChange
}) {
  const [message, setMessage] = useState("");

  const selected = latitude != null && longitude != null;

  const position = selected
    ? [latitude, longitude]
    : [12.9675, 79.9417];

  function getLocation() {
    setMessage("");

    if (!navigator.geolocation) {
      setMessage("Location is not supported.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (location) => {
        onChange(
          location.coords.latitude,
          location.coords.longitude
        );
      },
      () => {
        setMessage("Unable to detect location. Select it on the map.");
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
      }
    );
  }

  return (
    <div className="space-y-3">

      <button
        type="button"
        onClick={getLocation}
        className="bg-blue-700 text-white px-4 py-2 rounded"
      >
        Use My Current Location
      </button>

      <p className="text-sm">
        Click on the map to select your location.
      </p>

      <p className="text-red-600 text-sm">{message}</p>

      <MapContainer
        center={position}
        zoom={13}
        style={{ height: "300px", width: "100%" }}
      >

        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <SelectLocation onChange={onChange} />

        {selected && (
          <>
            <Marker position={position} icon={markerIcon} />
            <ChangeView position={position} />
          </>
        )}

      </MapContainer>

      {selected && (
        <div className="text-sm text-green-700">
          <p>Latitude: {latitude.toFixed(6)}</p>
          <p>Longitude: {longitude.toFixed(6)}</p>
        </div>
      )}

    </div>
  );
}