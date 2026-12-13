"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

import { MODEL_STORAGE_KEY, findModel, studioModels } from "@/lib/models";

import { applyModelTheme } from "./model-theme";

const CARD_STEP = 232;
const CRUISE_SPEED = 56;
const stripModels = studioModels.filter((model) => model.id !== "ads-studio" && model.id !== "marketing-studio-image");

export function ModelStrip() {
  const scroller = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, pointerId: -1, startX: 0, startLeft: 0, moved: false, modelId: "", lastEvent: 0 });
  const cruiseHold = useRef(0);
  const paused = useRef(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  const [edges, setEdges] = useState({ previous: true, next: true });

  useEffect(() => {
    setSelected(window.localStorage.getItem(MODEL_STORAGE_KEY));
  }, []);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    function readEdges() {
      if (!node) return;
      const max = node.scrollWidth - node.clientWidth;
      const previous = max > 4;
      const next = max > 4;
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
    let position = node.scrollLeft;

    function loopWidth() {
      if (!node) return 0;
      const clone = node.querySelector("[data-copy='1']");
      return clone instanceof HTMLElement ? clone.offsetLeft : node.scrollWidth / 2;
    }

    node.style.scrollBehavior = "auto";
    node.style.scrollSnapType = "none";

    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      if (!node) return;
      if (drag.current.active && now - drag.current.lastEvent > 800) {
        drag.current.active = false;
        setGrabbing(false);
      }
      const elapsed = last === 0 ? 16 : Math.min(48, now - last);
      last = now;
      if (drag.current.active || paused.current || now < cruiseHold.current) {
        position = node.scrollLeft;
        return;
      }
      const span = loopWidth();
      if (span <= 1) return;
      position += (elapsed / 1000) * CRUISE_SPEED;
      if (position >= span) position -= span;
      node.scrollLeft = position;
    }

    function releasePointer(event: globalThis.PointerEvent) {
      if (!drag.current.active || event.pointerId !== drag.current.pointerId) return;
      drag.current.active = false;
      drag.current.pointerId = -1;
      setGrabbing(false);
    }

    frame = requestAnimationFrame(tick);
    window.addEventListener("pointerup", releasePointer);
    window.addEventListener("pointercancel", releasePointer);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerup", releasePointer);
      window.removeEventListener("pointercancel", releasePointer);
      node.style.scrollBehavior = "";
      node.style.scrollSnapType = "";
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
      pointerId: event.pointerId,
      startX: event.clientX,
      startLeft: node.scrollLeft,
      moved: false,
      modelId: card instanceof HTMLButtonElement ? card.dataset.model ?? "" : "",
      lastEvent: performance.now(),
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
    drag.current.lastEvent = performance.now();
    if (Math.abs(delta) > 6) drag.current.moved = true;
    const clone = node.querySelector("[data-copy='1']");
    const span = clone instanceof HTMLElement ? clone.offsetLeft : node.scrollWidth / 2;
    let next = drag.current.startLeft - delta;
    if (span > 1) {
      next %= span;
      if (next < 0) next += span;
    }
    node.scrollLeft = next;
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const modelId = drag.current.modelId;
    const moved = drag.current.moved;
    drag.current.active = false;
    drag.current.pointerId = -1;
    drag.current.modelId = "";
    cruiseHold.current = performance.now() + (moved ? 500 : 0);
    setGrabbing(false);
    const node = scroller.current;
    if (node) {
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
        {[0, 1].map((copy) =>
          stripModels.map((model, index) => (
            <button
              aria-hidden={copy === 1 ? true : undefined}
              aria-pressed={selected === model.id}
              className="home-model"
              data-copy={copy === 1 && index === 0 ? "1" : undefined}
              data-model={model.id}
              key={`${model.id}-${copy}`}
              onClick={() => choose(model.id)}
              onPointerEnter={() => {
                if (!drag.current.active) paused.current = true;
              }}
              onPointerLeave={() => {
                if (!drag.current.active) paused.current = false;
              }}
              tabIndex={copy === 1 ? -1 : undefined}
              type="button"
            >
              <img alt="" draggable={false} src={model.still} />
              <span>
                <strong>{model.name}</strong>
              </span>
            </button>
          )),
        )}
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
