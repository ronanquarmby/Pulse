"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

import { MODEL_STORAGE_KEY, findModel, studioModels } from "@/lib/models";

import { applyModelTheme } from "./model-theme";

const CARD_STEP = 232;

export function ModelStrip() {
  const scroller = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, startX: 0, startLeft: 0, moved: false, modelId: "" });
  const cruiseHold = useRef(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  const [edges, setEdges] = useState({ previous: false, next: true });

  useEffect(() => {
    setSelected(window.localStorage.getItem(MODEL_STORAGE_KEY));
  }, []);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    function readEdges() {
      if (!node) return;
      const max = node.scrollWidth - node.clientWidth;
      const previous = node.scrollLeft > 4;
      const next = node.scrollLeft < max - 4;
      setEdges((current) => (current.previous === previous && current.next === next ? current : { previous, next }));
    }
    readEdges();
    node.addEventListener("scroll", readEdges, { passive: true });
    const observer = new ResizeObserver(readEdges);
    observer.observe(node);
    return () => {
      node.removeEventListener("scroll", readEdges);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const node = scroller.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let last = 0;
    let direction = 1;
    let paused = false;

    function releaseCruise() {
      if (!node || drag.current.active) return;
      node.style.scrollBehavior = "";
      node.style.scrollSnapType = "";
    }

    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      if (!node) return;
      const elapsed = last === 0 ? 16 : Math.min(32, now - last);
      last = now;
      if (paused || drag.current.active || now < cruiseHold.current) {
        releaseCruise();
        return;
      }
      const max = node.scrollWidth - node.clientWidth;
      if (max <= 1) return;
      node.style.scrollBehavior = "auto";
      node.style.scrollSnapType = "none";
      const next = node.scrollLeft + direction * (elapsed / 1000) * 28;
      if (next >= max) {
        direction = -1;
        node.scrollLeft = max;
      } else if (next <= 0) {
        direction = 1;
        node.scrollLeft = 0;
      } else {
        node.scrollLeft = next;
      }
    }

    function pause() {
      paused = true;
      releaseCruise();
    }

    function resume() {
      paused = false;
      last = 0;
    }

    function onFocusOut(event: FocusEvent) {
      if (event.relatedTarget instanceof Node && node.contains(event.relatedTarget)) return;
      resume();
    }

    frame = requestAnimationFrame(tick);
    node.addEventListener("pointerenter", pause);
    node.addEventListener("pointerleave", resume);
    node.addEventListener("focusin", pause);
    node.addEventListener("focusout", onFocusOut);
    return () => {
      cancelAnimationFrame(frame);
      node.removeEventListener("pointerenter", pause);
      node.removeEventListener("pointerleave", resume);
      node.removeEventListener("focusin", pause);
      node.removeEventListener("focusout", onFocusOut);
      releaseCruise();
    };
  }, []);

  function choose(id: string) {
    if (drag.current.moved) {
      drag.current.moved = false;
      return;
    }
    window.localStorage.setItem(MODEL_STORAGE_KEY, id);
    applyModelTheme(id);
    window.dispatchEvent(new Event("pulse-model"));
    setSelected(id);
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const node = scroller.current;
    if (!node) return;
    const card = event.target instanceof Element ? event.target.closest(".home-model") : null;
    drag.current = {
      active: true,
      startX: event.clientX,
      startLeft: node.scrollLeft,
      moved: false,
      modelId: card instanceof HTMLButtonElement ? card.dataset.model ?? "" : "",
    };
    node.style.scrollBehavior = "auto";
    node.style.scrollSnapType = "none";
    try {
      node.setPointerCapture(event.pointerId);
    } catch {
      // The pull still updates scroll when this pointer cannot be captured.
    }
    setGrabbing(true);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const node = scroller.current;
    if (!drag.current.active || !node) return;
    const delta = event.clientX - drag.current.startX;
    if (Math.abs(delta) > 6) drag.current.moved = true;
    node.scrollLeft = drag.current.startLeft - delta;
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const modelId = drag.current.modelId;
    const moved = drag.current.moved;
    drag.current.active = false;
    drag.current.modelId = "";
    setGrabbing(false);
    const node = scroller.current;
    if (node) {
      node.style.scrollBehavior = "";
      node.style.scrollSnapType = "";
      try {
        if (node.hasPointerCapture(event.pointerId)) node.releasePointerCapture(event.pointerId);
      } catch {
        // The pointer was already released.
      }
    }
    if (!moved && modelId) choose(modelId);
  }

  function slide(direction: -1 | 1) {
    cruiseHold.current = performance.now() + 900;
    const node = scroller.current;
    if (!node) return;
    if (!drag.current.active) {
      node.style.scrollBehavior = "";
      node.style.scrollSnapType = "";
    }
    node.scrollBy({ left: direction * CARD_STEP, behavior: "smooth" });
  }

  return (
    <div className="home-models">
      <button
        aria-label="Show previous models"
        className="home-model-arrow is-previous"
        disabled={!edges.previous}
        onClick={() => slide(-1)}
        type="button"
      >
        ‹
      </button>
      <div
        aria-label="Choose a model"
        className={grabbing ? "home-model-scroller is-grabbing" : "home-model-scroller"}
        onPointerCancel={onPointerUp}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        ref={scroller}
        role="group"
      >
        {studioModels.filter((model) => model.id !== "ads-studio" && model.id !== "marketing-studio-image").map((model) => (
          <button
            aria-pressed={selected === model.id}
            className="home-model"
            data-model={model.id}
            key={model.id}
            onClick={() => choose(model.id)}
            type="button"
          >
            <img alt="" draggable={false} src={model.still} />
            <span>
              <strong>{model.name}</strong>
              <small>{model.workflows[0]}</small>
            </span>
          </button>
        ))}
      </div>
      <button
        aria-label="Show next models"
        className="home-model-arrow is-next"
        disabled={!edges.next}
        onClick={() => slide(1)}
        type="button"
      >
        ›
      </button>
      <span className="pulse-visually-hidden">{findModel(selected)?.name ?? "No model selected"}</span>
    </div>
  );
}
