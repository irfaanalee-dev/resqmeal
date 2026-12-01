"use client";

import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap
} from "react-leaflet";
import L from "leaflet";

const markerIcon = L.icon({
  iconUrl: "/marker-icon.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const ngoIcon = L.divIcon({
  className: "",
  html: `<div style="background:#dc2626;color:white;
    padding:6px;border-radius:6px;font-weight:bold;
    text-align:center;">NGO</div>`,
  iconSize: [44, 30],
  iconAnchor: [22, 30],
});

function FitLocations({ positions }) {
  const map = useMap();
  const positionKey = JSON.stringify(positions);

  useEffect(() => {
    const points = JSON.parse(positionKey);

    if (points.length === 1) {
      map.setView(points[0], 13);
    } else if (points.length > 1) {
      map.fitBounds(points, {
        padding: [40, 40],
        maxZoom: 14
      });
    }
  }, [map, positionKey]);

  return null;
}

export default function DonationMap({
  donations,
  destination = null
}) {
  const locations = donations.filter(
    (donation) =>
      donation.latitude != null &&
      donation.longitude != null
  );

  const hasDestination =
    destination?.latitude != null &&
    destination?.longitude != null;

  const positions = locations.map((donation) => [
    donation.latitude,
    donation.longitude
  ]);

  if (hasDestination) {
    positions.push([
      destination.latitude,
      destination.longitude
    ]);
  }

  if (positions.length === 0) {
    return <p>No map locations available.</p>;
  }

  return (
    <div className="space-y-3">

      <h2 className="text-xl font-bold">
        {destination
          ? "Pickup and Delivery Locations"
          : "Food Donation Locations"}
      </h2>

      <MapContainer
        center={positions[0]}
        zoom={12}
        style={{ height: "400px", width: "100%" }}
      >

        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <FitLocations positions={positions} />

        {locations.map((donation) => (
          <Marker
            key={donation.id}
            position={[
              donation.latitude,
              donation.longitude
            ]}
            icon={markerIcon}
          >
            <Popup>
              <strong>{donation.food_name}</strong>

              <p>
                Quantity: {donation.remaining_quantity}
                {" "}{donation.quantity_unit}
              </p>

              <p>Pickup: {donation.pickup_address}</p>
            </Popup>
          </Marker>
        ))}

        {hasDestination && (
          <Marker
            position={[
              destination.latitude,
              destination.longitude
            ]}
            icon={ngoIcon}
          >
            <Popup>
              <strong>{destination.name}</strong>
              <p>{destination.address}</p>
            </Popup>
          </Marker>
        )}

      </MapContainer>

      {destination && (
        <div className="text-sm space-y-1">
          <p className="text-blue-700">
            Blue marker — Donor pickup
          </p>
          <p className="text-red-700">
            Red marker — NGO destination
          </p>

          {!hasDestination && (
            <p>NGO map location is not available.</p>
          )}
        </div>
      )}

    </div>
  );
}