"use client";

import { useEffect, useRef } from "react";
import { Cat, getNeedLevels } from "@/lib/catEngine";
import { pushNotification } from "@/lib/notifications";

type Props = {
  petCats: Cat[];
  encounterPing: number;
};

export default function NotificationCenter({ petCats, encounterPing }: Props) {
  const sentHungry = useRef<Record<string, number>>({});
  const sentSick = useRef<Record<string, number>>({});
  const sentDead = useRef<Record<string, number>>({});
  const lastEncounterPing = useRef(0);

  useEffect(() => {
    if (encounterPing && encounterPing !== lastEncounterPing.current) {
      pushNotification("Meow!", "A stray cat is nearby! Come say hi 🐱");
      lastEncounterPing.current = encounterPing;
    }
  }, [encounterPing]);

  useEffect(() => {
    petCats.forEach((cat) => {
      const needs = getNeedLevels(cat);

      if (cat.isAlive && needs.hunger < 20 && !sentHungry.current[cat.id]) {
        pushNotification("Meow!", `Your cat ${cat.name} is hungry! 🍚`);
        sentHungry.current[cat.id] = Date.now();
      }

      if (cat.isAlive && cat.sickSinceGame && !sentSick.current[cat.id]) {
        pushNotification("Meow!", `Oh no! ${cat.name} seems unwell 😿`);
        sentSick.current[cat.id] = Date.now();
      }

      if (!cat.isAlive && !sentDead.current[cat.id]) {
        pushNotification("Meow!", `${cat.name} has passed away 💔`);
        sentDead.current[cat.id] = Date.now();
      }
    });
  }, [petCats]);

  return null;
}
