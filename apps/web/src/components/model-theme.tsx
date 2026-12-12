"use client";

import { useEffect, useState } from "react";

import { MODEL_STORAGE_KEY, findModel } from "@/lib/models";

export function applyModelTheme(id: string | null) {
  const root = document.documentElement;
  const model = findModel(id);
  if (!model) {
    delete root.dataset.pulseModel;
    root.style.removeProperty("--pulse-blue");
    root.style.removeProperty("--pulse-blue-hover");
    root.style.removeProperty("--pulse-blue-light");
    root.style.removeProperty("--pulse-blue-subtle");
    return;
  }
  root.dataset.pulseModel = model.id;
  root.style.setProperty("--pulse-blue", model.accent);
  root.style.setProperty("--pulse-blue-hover", model.accentHover);
  root.style.setProperty("--pulse-blue-light", model.accentLight);
  root.style.setProperty("--pulse-blue-subtle", model.accentSubtle);
}

export function useSelectedModel() {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    function read() {
      setId(window.localStorage.getItem(MODEL_STORAGE_KEY));
    }
    read();
    window.addEventListener("storage", read);
    window.addEventListener("pulse-model", read);
    return () => {
      window.removeEventListener("storage", read);
      window.removeEventListener("pulse-model", read);
    };
  }, []);
  return findModel(id);
}

export function ModelTheme() {
  useEffect(() => {
    function read() {
      applyModelTheme(window.localStorage.getItem(MODEL_STORAGE_KEY));
    }
    read();
    window.addEventListener("storage", read);
    window.addEventListener("pulse-model", read);
    return () => {
      window.removeEventListener("storage", read);
      window.removeEventListener("pulse-model", read);
    };
  }, []);
  return null;
}
