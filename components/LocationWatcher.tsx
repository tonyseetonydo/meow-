"use client";

import { useEffect } from "react";
import { getCurrentLocation, GPSPoint } from "@/lib/location";

type Props = {
  onLocation: (point: GPSPoint) => void;
};

export default function LocationWatcher({ onLocation }: Props) {
  useEffect(() => {
    let mounted = true;

    const poll = async () => {
      try {
        const point = await getCurrentLocation();
        if (mounted) onLocation(point);
      } catch {
        // Ignore transient permission/timeouts after onboarding.
      }
    };

    poll();
    const id = window.setInterval(poll, 30_000);

    return () => {
      mounted = false;
      window.clearInterval(id);
    };
  }, [onLocation]);

  return null;
}
