import { HomeLocation } from "./gameState";

export type GPSPoint = {
  lat: number;
  lng: number;
};

const toRad = (deg: number) => (deg * Math.PI) / 180;

export const distanceMeters = (a: GPSPoint, b: GPSPoint) => {
  const R = 6371e3;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const aa =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(aa), Math.sqrt(1 - aa));
  return R * c;
};

export const isAtHome = (home: HomeLocation | undefined, current: GPSPoint | undefined, radius = 100) => {
  if (!home || !current) return false;
  return distanceMeters(home, current) <= radius;
};

export const regionFromLocation = (point: GPSPoint) => {
  const latCell = Math.floor(point.lat / 0.0045);
  const lngCell = Math.floor(point.lng / 0.0045);
  return `${latCell}:${lngCell}`;
};

export const getCurrentLocation = (): Promise<GPSPoint> =>
  new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Geolocation unavailable"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (err) => reject(err),
      {
        enableHighAccuracy: true,
        timeout: 10_000,
      },
    );
  });
