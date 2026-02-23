"use client";

import { useState } from "react";
import { getCurrentLocation, GPSPoint } from "@/lib/location";
import { requestNotificationPermission } from "@/lib/notifications";

type Props = {
  onComplete: (payload: { homeLocation: GPSPoint; nickname: string; firstCatName?: string }) => void;
};

export default function Onboarding({ onComplete }: Props) {
  const [step, setStep] = useState(1);
  const [homeLocation, setHomeLocation] = useState<GPSPoint>();
  const [nickname, setNickname] = useState("");
  const [firstCatName, setFirstCatName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const askPermissions = async () => {
    setBusy(true);
    setError("");
    try {
      await getCurrentLocation();
      await requestNotificationPermission();
      setStep(2);
    } catch {
      setError("Location permission is required to play Meow!");
    } finally {
      setBusy(false);
    }
  };

  const setHome = async () => {
    setBusy(true);
    setError("");
    try {
      const pos = await getCurrentLocation();
      setHomeLocation(pos);
      setStep(3);
    } catch {
      setError("Could not capture home location. Try again outside blockers.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel p-4">
      <h1 className="pixel-title text-lg text-neon">Meow!</h1>
      <p className="mt-2 text-xs text-zinc-300">A tiny pixel cat life sim. Time runs 5x faster for kitty life events.</p>

      {step === 1 && (
        <div className="mt-4 space-y-3">
          <p className="text-xs">Step 1: Enable location + notifications.</p>
          <button className="btn-primary w-full" onClick={askPermissions} disabled={busy}>
            {busy ? "Requesting..." : "Grant Permissions"}
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="mt-4 space-y-3">
          <p className="text-xs">Step 2: Stand at home and set your home location.</p>
          <button className="btn-primary w-full" onClick={setHome} disabled={busy}>
            {busy ? "Locating..." : "Set Home"}
          </button>
          {homeLocation && <p className="text-[10px] text-zinc-400">{homeLocation.lat.toFixed(4)}, {homeLocation.lng.toFixed(4)}</p>}
        </div>
      )}

      {step === 3 && (
        <div className="mt-4 space-y-3">
          <p className="text-xs">Step 3: Your nickname</p>
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Your nickname"
            className="input"
            maxLength={20}
          />
          <button className="btn-primary w-full" disabled={nickname.trim().length < 2} onClick={() => setStep(4)}>
            Continue
          </button>
        </div>
      )}

      {step === 4 && (
        <div className="mt-4 space-y-3">
          <p className="text-xs">Step 4: Name your first cat (optional).</p>
          <input
            value={firstCatName}
            onChange={(e) => setFirstCatName(e.target.value)}
            placeholder="Mochi, Pixel..."
            className="input"
            maxLength={20}
          />
          <button
            className="btn-primary w-full"
            onClick={() => {
              if (!homeLocation) return;
              onComplete({
                homeLocation,
                nickname: nickname.trim(),
                firstCatName: firstCatName.trim() || undefined,
              });
            }}
          >
            Start Playing
          </button>
          <button
            className="btn-secondary w-full"
            onClick={() => {
              if (!homeLocation) return;
              onComplete({ homeLocation, nickname: nickname.trim() });
            }}
          >
            Skip Cat Name
          </button>
        </div>
      )}

      {error && <p className="mt-3 text-xs text-alert">{error}</p>}
    </section>
  );
}
