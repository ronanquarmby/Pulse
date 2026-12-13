"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from "react";

import type { BrandRules } from "@pulse/db/content";
import { Button, Card, Input, Select } from "@pulse/ui";

type BrandRecord = {
  id: string;
  organizationId: string;
  name: string;
  niche: string;
  audienceDescription: string;
  tone: string;
  timezone: string;
  rules: BrandRules;
  hashtags: string[];
};

const emptyRules: BrandRules = {
  captionLimit: 120,
  forbiddenWords: [],
  aspectRatio: "4:5",
  overlayTemplate: "clean",
  overlayMargins: { top: 48, right: 48, bottom: 64, left: 48 },
  audienceRegion: "US",
  automaticPosting: true,
  offer: "",
  voice: "",
  audienceAges: "",
  markets: "",
  languages: "",
  visualStyle: "",
  avoidVisuals: "",
  postingWindows: "",
  colors: [],
  hashtagMax: 3,
};

const niches = ["Local service", "Retail shop", "Cafe or restaurant", "Health and wellness", "Beauty", "Fitness", "Education", "Professional services", "Creator", "Real estate"];
const tones = ["Warm", "Direct", "Playful", "Calm", "Expert", "Bold", "Friendly", "Formal"];
const voices = ["Speaks like a neighbor", "Short and clear", "Practical tips", "Story first", "Explains without jargon", "Confident and quiet"];
const looks = ["Natural light", "Clean backgrounds", "Close detail", "People in real places", "Product centered", "Soft color", "Bold color", "Outdoor"];
const ageOptions = ["13–17", "18–24", "25–34", "35–44", "45–54", "55–64", "65+"];
const regionOptions = ["South Africa", "United States", "United Kingdom", "Europe", "Africa", "Asia", "Middle East", "Latin America", "Nearby only", "Worldwide"];
const languageOptions = ["English", "Afrikaans", "Zulu", "Xhosa", "Spanish", "French", "Portuguese", "Arabic", "Hindi"];
const windowOptions = ["Weekday mornings", "Weekday middays", "Weekday evenings", "Saturday", "Sunday", "Early morning", "Late evening"];
const timezones = ["Africa/Johannesburg", "Africa/Lagos", "Europe/London", "America/New_York", "America/Chicago", "America/Los_Angeles", "Asia/Dubai", "Asia/Kolkata", "Australia/Sydney", "UTC"];
const steps = ["Identity", "Audience", "Look", "Words", "Timing"] as const;

const presets = [
  { name: "Local service", detail: "A nearby business posting practical updates for people in the area.", niche: "Local service", tone: "Warm, Direct", voice: "Speaks like a neighbor, Practical tips", visualStyle: "People in real places, Natural light", audienceAges: "25–34, 35–44", languages: "English", postingWindows: "Weekday mornings, Weekday evenings", audience: "People nearby who need the service and want to know what to do next." },
  { name: "Shop", detail: "A store posting products, offers, and what just arrived.", niche: "Retail shop", tone: "Friendly, Playful", voice: "Short and clear", visualStyle: "Product centered, Clean backgrounds", audienceAges: "18–24, 25–34", languages: "English", postingWindows: "Weekday middays, Saturday", audience: "Shoppers who want to see the product before they visit or buy." },
  { name: "Cafe", detail: "A cafe or restaurant posting the food, the room, and regulars.", niche: "Cafe or restaurant", tone: "Warm, Playful", voice: "Story first, Speaks like a neighbor", visualStyle: "Close detail, Natural light", audienceAges: "18–24, 25–34, 35–44", languages: "English", postingWindows: "Weekday mornings, Saturday", audience: "People who choose where to eat from a picture and a short note." },
  { name: "Creator", detail: "A person posting their own work and the story behind it.", niche: "Creator", tone: "Bold, Direct", voice: "Short and clear, Story first", visualStyle: "People in real places, Bold color", audienceAges: "18–24, 25–34", languages: "English", postingWindows: "Weekday evenings, Sunday", audience: "People who follow the person and want the next piece of work." },
  { name: "Practice", detail: "A specialist posting plain explanations people can trust.", niche: "Professional services", tone: "Calm, Expert", voice: "Explains without jargon, Confident and quiet", visualStyle: "Clean backgrounds, Natural light", audienceAges: "35–44, 45–54", languages: "English", postingWindows: "Weekday mornings", audience: "People comparing a specialist and looking for a plain explanation." },
  { name: "AI influencer", detail: "A virtual person posting a point of view and daily updates.", niche: "AI influencer", tone: "Bold, Direct", voice: "Short and clear, Confident and quiet", visualStyle: "People in real places, Clean backgrounds", audienceAges: "18–24, 25–34", languages: "English", postingWindows: "Weekday evenings, Sunday", audience: "People who follow a person and want the next thing they make." },
  { name: "Anime", detail: "An illustrated brand posting characters, scenes, and new releases.", niche: "Anime", tone: "Playful, Bold", voice: "Story first, Short and clear", visualStyle: "Bold color, Close detail", audienceAges: "13–17, 18–24", languages: "English", postingWindows: "Weekday evenings, Saturday", audience: "Fans who want the next scene, character, or drop." },
  { name: "Cartoon", detail: "A cartoon brand posting characters, jokes, and simple lessons.", niche: "Cartoon", tone: "Playful, Friendly", voice: "Story first, Short and clear", visualStyle: "Bold color, Clean backgrounds", audienceAges: "13–17, 18–24, 25–34", languages: "English", postingWindows: "Weekday middays, Saturday", audience: "People who stop for a character and a short idea." },
  { name: "Kids", detail: "A family brand posting clear, friendly ideas for parents.", niche: "Kids", tone: "Warm, Playful", voice: "Short and clear, Explains without jargon", visualStyle: "Soft color, Clean backgrounds", audienceAges: "25–34, 35–44", languages: "English", postingWindows: "Weekday mornings, Saturday", audience: "Parents choosing something clear and friendly for their family." },
  { name: "Fitness", detail: "A training brand posting workouts, form, and a reason to start.", niche: "Fitness", tone: "Direct, Bold", voice: "Practical tips, Short and clear", visualStyle: "People in real places, Outdoor", audienceAges: "18–24, 25–34, 35–44", languages: "English", postingWindows: "Early morning, Weekday evenings", audience: "People who want a workout they can picture themselves doing." },
  { name: "Beauty", detail: "A beauty brand posting skin, hair, and the finished result.", niche: "Beauty", tone: "Calm, Friendly", voice: "Short and clear, Practical tips", visualStyle: "Close detail, Soft color", audienceAges: "18–24, 25–34", languages: "English", postingWindows: "Weekday evenings, Sunday", audience: "People comparing a look and wanting to see the result." },
  { name: "Fashion", detail: "A clothing brand posting outfits and how they are worn.", niche: "Fashion", tone: "Bold, Direct", voice: "Short and clear, Story first", visualStyle: "People in real places, Clean backgrounds", audienceAges: "18–24, 25–34", languages: "English", postingWindows: "Weekday middays, Saturday", audience: "People who decide from an outfit and a short note." },
  { name: "Food", detail: "A food brand posting dishes people choose from a picture.", niche: "Cafe or restaurant", tone: "Warm, Playful", voice: "Story first, Short and clear", visualStyle: "Close detail, Natural light", audienceAges: "25–34, 35–44", languages: "English", postingWindows: "Weekday middays, Weekday evenings", audience: "People choosing what to eat from a picture." },
  { name: "Travel", detail: "A travel brand posting places and how to reach them.", niche: "Travel", tone: "Warm, Bold", voice: "Story first, Practical tips", visualStyle: "Outdoor, Natural light", audienceAges: "25–34, 35–44", languages: "English", postingWindows: "Sunday, Weekday evenings", audience: "People planning a trip from a place they want to see." },
  { name: "Real estate", detail: "A property brand posting homes and who each one suits.", niche: "Real estate", tone: "Calm, Direct", voice: "Short and clear, Confident and quiet", visualStyle: "Natural light, Clean backgrounds", audienceAges: "25–34, 35–44, 45–54", languages: "English", postingWindows: "Weekday evenings, Sunday", audience: "People picturing a home and wanting the useful details." },
  { name: "Education", detail: "A teaching brand posting one lesson someone can use today.", niche: "Education", tone: "Expert, Friendly", voice: "Explains without jargon, Practical tips", visualStyle: "Clean backgrounds, Close detail", audienceAges: "18–24, 25–34, 35–44", languages: "English", postingWindows: "Weekday mornings, Weekday evenings", audience: "People who want one clear idea they can try." },
  { name: "Wellness", detail: "A wellness brand posting calm habits people can keep.", niche: "Health and wellness", tone: "Calm, Warm", voice: "Confident and quiet, Practical tips", visualStyle: "Soft color, Natural light", audienceAges: "25–34, 35–44, 45–54", languages: "English", postingWindows: "Early morning, Sunday", audience: "People looking for a small change that feels possible." },
  { name: "Music", detail: "An artist or label posting songs, shows, and new releases.", niche: "Music", tone: "Bold, Playful", voice: "Story first, Short and clear", visualStyle: "Bold color, People in real places", audienceAges: "13–17, 18–24, 25–34", languages: "English", postingWindows: "Weekday evenings, Saturday", audience: "Listeners who want the next song or show." },
  { name: "Gaming", detail: "A game brand posting clips, moments, and how to play.", niche: "Gaming", tone: "Playful, Direct", voice: "Short and clear, Practical tips", visualStyle: "Bold color, Close detail", audienceAges: "13–17, 18–24", languages: "English", postingWindows: "Weekday evenings, Late evening", audience: "Players who want a clip and a reason to try it." },
  { name: "Photography", detail: "A photographer posting the subject, the light, and the frame.", niche: "Photography", tone: "Calm, Expert", voice: "Story first, Confident and quiet", visualStyle: "Natural light, Close detail", audienceAges: "25–34, 35–44", languages: "English", postingWindows: "Sunday, Weekday evenings", audience: "People who stay for the picture before the caption." },
  { name: "Coach", detail: "A coach posting one problem and the next step to take.", niche: "Professional services", tone: "Direct, Expert", voice: "Practical tips, Explains without jargon", visualStyle: "People in real places, Clean backgrounds", audienceAges: "25–34, 35–44, 45–54", languages: "English", postingWindows: "Weekday mornings, Weekday middays", audience: "People who want help and a plain next step." },
  { name: "Luxury", detail: "A luxury brand posting fine detail with very few words.", niche: "Luxury", tone: "Formal, Calm", voice: "Confident and quiet, Short and clear", visualStyle: "Clean backgrounds, Close detail", audienceAges: "25–34, 35–44, 45–54", languages: "English", postingWindows: "Weekday evenings, Sunday", audience: "People who expect the product to speak before the caption." },
  { name: "Pets", detail: "A pet brand posting animals, owners, and small daily moments.", niche: "Pets", tone: "Warm, Playful", voice: "Story first, Speaks like a neighbor", visualStyle: "Natural light, People in real places", audienceAges: "25–34, 35–44", languages: "English", postingWindows: "Weekday evenings, Saturday", audience: "People who stop for an animal and a short story." },
  { name: "Home", detail: "A home brand posting rooms and how to improve them.", niche: "Home", tone: "Warm, Calm", voice: "Practical tips, Short and clear", visualStyle: "Natural light, Clean backgrounds", audienceAges: "25–34, 35–44, 45–54", languages: "English", postingWindows: "Sunday, Weekday evenings", audience: "People improving a room and looking for a clear idea." },
  { name: "Tech", detail: "A tech brand posting what a product does and proof it works.", niche: "Tech", tone: "Direct, Expert", voice: "Explains without jargon, Short and clear", visualStyle: "Product centered, Clean backgrounds", audienceAges: "18–24, 25–34, 35–44", languages: "English", postingWindows: "Weekday middays, Weekday mornings", audience: "People deciding if a product solves a real task." },
  { name: "Nonprofit", detail: "A cause posting the people it helps and how to take part.", niche: "Nonprofit", tone: "Warm, Direct", voice: "Story first, Practical tips", visualStyle: "People in real places, Natural light", audienceAges: "25–34, 35–44, 45–54", languages: "English", postingWindows: "Weekday evenings, Sunday", audience: "People who need a reason to care and a way to act." },
  { name: "Sports", detail: "A team or athlete posting the game, the effort, and the result.", niche: "Sports", tone: "Bold, Direct", voice: "Short and clear, Story first", visualStyle: "Outdoor, People in real places", audienceAges: "13–17, 18–24, 25–34", languages: "English", postingWindows: "Weekday evenings, Saturday", audience: "Fans who want the moment and what it meant." },
  { name: "Podcast", detail: "A show posting the guest, the idea, and why to listen.", niche: "Podcast", tone: "Expert, Friendly", voice: "Story first, Explains without jargon", visualStyle: "People in real places, Clean backgrounds", audienceAges: "25–34, 35–44", languages: "English", postingWindows: "Weekday mornings, Weekday middays", audience: "Listeners choosing an episode from one clear idea." },
  { name: "Salon", detail: "A salon posting cuts, color, and the finished look.", niche: "Beauty", tone: "Friendly, Playful", voice: "Short and clear, Speaks like a neighbor", visualStyle: "Close detail, People in real places", audienceAges: "18–24, 25–34, 35–44", languages: "English", postingWindows: "Saturday, Weekday middays", audience: "People booking from a before-and-after they can trust." },
] as const;

function PresetRail({
  selected,
  onPick,
}: {
  selected: string;
  onPick: (preset: (typeof presets)[number] | null) => void;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ pointer: -1, startX: 0, scroll: 0, moved: false, handled: false });

  useEffect(() => {
    const node = railRef.current;
    if (!node) return;
    function onWheel(event: WheelEvent) {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      node.scrollLeft += event.deltaY;
      event.preventDefault();
    }
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, []);

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const node = railRef.current;
    if (!node) return;
    drag.current = { pointer: event.pointerId, startX: event.clientX, scroll: node.scrollLeft, moved: false, handled: false };
    node.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const node = railRef.current;
    if (!node || drag.current.pointer !== event.pointerId) return;
    const dx = event.clientX - drag.current.startX;
    if (Math.abs(dx) > 6) drag.current.moved = true;
    node.scrollLeft = drag.current.scroll - dx;
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (drag.current.pointer !== event.pointerId) return;
    const moved = drag.current.moved;
    drag.current.pointer = -1;
    if (moved) return;
    const card = document.elementFromPoint(event.clientX, event.clientY)?.closest(".brand-preset");
    const name = card?.getAttribute("data-name");
    const preset = presets.find((item) => item.name === name);
    if (!preset) return;
    drag.current.handled = true;
    onPick(selected === preset.name ? null : preset);
  }

  return (
    <div>
      <p className="pulse-label brand-preset-label">
        Presets <small>Optional</small>
      </p>
      <div
        aria-label="Presets"
        className="brand-presets"
        onPointerCancel={onPointerUp}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        ref={railRef}
        role="listbox"
      >
        {presets.map((preset) => (
          <button
            aria-selected={selected === preset.name}
            className="brand-preset"
            data-name={preset.name}
            key={preset.name}
            onClick={() => {
              if (drag.current.handled || drag.current.moved) {
                drag.current.handled = false;
                drag.current.moved = false;
                return;
              }
              onPick(selected === preset.name ? null : preset);
            }}
            role="option"
            type="button"
          >
            <strong>{preset.name}</strong>
            <span>{preset.detail}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function partsFrom(value: string) {
  const seen = new Set<string>();
  const parts: string[] = [];
  for (const part of value.split(",")) {
    const item = part.trim();
    const key = item.toLowerCase();
    if (!item || seen.has(key)) continue;
    seen.add(key);
    parts.push(item);
  }
  return parts;
}

function joinParts(parts: string[]) {
  return parts.join(", ");
}

function ChoiceField({
  label,
  options,
  value,
  onChange,
  single = false,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  single?: boolean;
}) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [own, setOwn] = useState("");
  const selected = partsFrom(value);
  const extras = selected.filter((item) => !options.some((option) => option.toLowerCase() === item.toLowerCase()));
  const choices = [...options, ...extras];

  useEffect(() => {
    if (!open) return;
    function closeOnOutside(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function pick(option: string) {
    const exists = selected.some((item) => item.toLowerCase() === option.toLowerCase());
    if (single) {
      onChange(exists ? "" : option);
      setOpen(false);
      return;
    }
    onChange(joinParts(exists ? selected.filter((item) => item.toLowerCase() !== option.toLowerCase()) : [...selected, option]));
  }

  function addOwn(event: FormEvent) {
    event.preventDefault();
    const next = partsFrom(own);
    if (next.length === 0) return;
    onChange(single ? next[0] ?? "" : joinParts([...selected, ...next]));
    setOwn("");
    if (single) setOpen(false);
  }

  return (
    <div className="brand-menu" data-open={open ? "true" : "false"} ref={rootRef}>
      <p className="pulse-label">{label}</p>
      <button
        aria-controls={panelId}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={label}
        className="pulse-select brand-menu-button"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <span data-empty={selected.length === 0 ? "true" : undefined}>{selected.length === 0 ? "Select" : selected.join(", ")}</span>
      </button>
      {open ? (
        <div className="brand-menu-panel" id={panelId}>
          <div aria-label={label} aria-multiselectable={single ? undefined : true} role="listbox">
            {choices.map((option) => {
              const pressed = selected.some((item) => item.toLowerCase() === option.toLowerCase());
              return (
                <button aria-selected={pressed} className="brand-menu-option" key={option} onClick={() => pick(option)} role="option" type="button">
                  {option}
                </button>
              );
            })}
          </div>
          <form className="brand-menu-own" onSubmit={addOwn}>
            <input aria-label={`Add your own ${label}`} className="pulse-input" onChange={(event) => setOwn(event.target.value)} placeholder="Add your own" value={own} />
            <button className="brand-add" type="submit">
              Add
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function tagsFrom(value: string) {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const part of value.split(",")) {
    const tag = part.trim().replace(/^#+/, "");
    const key = tag.toLowerCase();
    if (!tag || seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
  }
  return tags;
}

export function AccountBrandForm({ brand, organizationId }: { brand: BrandRecord | null; organizationId: string }) {
  const saved = brand?.rules;
  const [name, setName] = useState(brand?.name ?? "");
  const [niche, setNiche] = useState(brand?.niche ?? "");
  const [offer, setOffer] = useState(saved?.offer ?? "");
  const [tone, setTone] = useState(brand?.tone ?? "");
  const [voice, setVoice] = useState(saved?.voice ?? "");
  const [audience, setAudience] = useState(brand?.audienceDescription ?? "");
  const [ages, setAges] = useState(saved?.audienceAges ?? "");
  const [markets, setMarkets] = useState(saved?.markets ?? "");
  const [languages, setLanguages] = useState(saved?.languages ?? "");
  const [visualStyle, setVisualStyle] = useState(saved?.visualStyle ?? "");
  const [avoidVisuals, setAvoidVisuals] = useState(saved?.avoidVisuals ?? "");
  const [colors, setColors] = useState<string[]>(saved?.colors ?? []);
  const [aspect, setAspect] = useState<BrandRules["aspectRatio"]>(saved?.aspectRatio ?? "4:5");
  const [hashtags, setHashtags] = useState((brand?.hashtags ?? []).join(", "));
  const [forbidden, setForbidden] = useState((saved?.forbiddenWords ?? []).join(", "));
  const [limit, setLimit] = useState(saved?.captionLimit ?? 120);
  const [timezone, setTimezone] = useState(brand?.timezone ?? "Africa/Johannesburg");
  const [windows, setWindows] = useState(saved?.postingWindows ?? "");
  const [presetName, setPresetName] = useState("");
  const [message, setMessage] = useState("");
  const [brandId, setBrandId] = useState(brand?.id ?? "");
  const [pending, setPending] = useState(false);
  const [step, setStep] = useState(0);
  const [visited, setVisited] = useState<number[]>([]);

  const tagList = tagsFrom(hashtags);

  function applyPreset(preset: (typeof presets)[number]) {
    setPresetName(preset.name);
    setNiche(preset.niche);
    setTone(preset.tone);
    setVoice(preset.voice);
    setVisualStyle(preset.visualStyle);
    setAges(preset.audienceAges);
    setLanguages(preset.languages);
    setWindows(preset.postingWindows);
    setAudience(preset.audience);
  }

  function choose(setter: (value: string) => void) {
    return (value: string) => {
      setPresetName("");
      setter(value);
    };
  }

  function markVisited(index: number) {
    setVisited((current) => (current.includes(index) ? current : [...current, index]));
  }

  async function save() {
    setPending(true);
    setMessage("");
    const rules: BrandRules = {
      ...emptyRules,
      ...saved,
      captionLimit: limit,
      forbiddenWords: forbidden.split(",").map((word) => word.trim()).filter(Boolean),
      aspectRatio: aspect,
      audienceRegion: saved?.audienceRegion ?? "US",
      automaticPosting: saved?.automaticPosting ?? true,
      overlayTemplate: saved?.overlayTemplate ?? "clean",
      overlayMargins: saved?.overlayMargins ?? emptyRules.overlayMargins,
      offer,
      voice,
      audienceAges: ages,
      markets,
      languages,
      visualStyle,
      avoidVisuals,
      postingWindows: windows,
      colors,
      hashtagMax: 3,
    };
    const payload = {
      organizationId,
      name,
      niche,
      audienceDescription: audience,
      tone,
      timezone,
      rules,
      hashtags: tagList,
    };
    const response = await fetch(brandId ? `/api/brands/${brandId}` : "/api/brands", {
      method: brandId ? "PATCH" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(brandId ? { ...payload, organizationId: undefined } : payload),
    });
    const body = (await response.json()) as { id?: string; error?: { message: string } };
    setPending(false);
    if (!response.ok || !body.id) {
      setMessage(body.error?.message ?? "The brand was not saved.");
      return false;
    }
    setBrandId(body.id);
    markVisited(step);
    setMessage("Saved. You can continue, or leave the rest blank.");
    return true;
  }

  function nextStep() {
    markVisited(step);
    setMessage("");
    setStep((current) => Math.min(current + 1, steps.length - 1));
  }

  async function finish() {
    const savedBrand = await save();
    if (savedBrand) setVisited([0, 1, 2, 3, 4]);
  }

  return (
    <div className="brand-board">
      <header className="settings-head">
        <p className="pulse-eyebrow">Brand</p>
        <h1 className="pulse-h1">Brand DNA</h1>
        <p>Brand DNA tells Mirevana who this brand is, so it can create content that fits the audience, the voice, and the look.</p>
      </header>
      <nav aria-label="Brand DNA progress" className="brand-progress">
        {steps.map((label, index) => (
          <button
            aria-current={index === step ? "step" : undefined}
            className="brand-step"
            data-done={visited.includes(index) ? "true" : "false"}
            key={label}
            onClick={() => {
              setMessage("");
              setStep(index);
            }}
            type="button"
          >
            <i />
            <span>
              {index + 1}. {label}
            </span>
          </button>
        ))}
      </nav>
      <Card className="settings-card">
        <h2>{steps[step] ?? "Identity"}</h2>
        {step === 0 ? (
          <div className="brand-fields">
            <PresetRail
              onPick={(preset) => {
                if (preset) applyPreset(preset);
                else setPresetName("");
              }}
              selected={presetName}
            />
            <div className="brand-pair">
              <Input label="Brand name" onChange={(event) => setName(event.target.value)} value={name} />
              <Input label="Offer" onChange={(event) => setOffer(event.target.value)} placeholder="Products or services" value={offer} />
            </div>
            <ChoiceField label="Niche" onChange={choose(setNiche)} options={niches} single value={niche} />
            <div className="brand-pair">
              <ChoiceField label="Tone" onChange={choose(setTone)} options={tones} value={tone} />
              <ChoiceField label="Voice" onChange={choose(setVoice)} options={voices} value={voice} />
            </div>
          </div>
        ) : null}
        {step === 1 ? (
          <div className="brand-fields">
            <Input label="Audience" onChange={(event) => setAudience(event.target.value)} placeholder="Who the posts are for" value={audience} />
            <div className="brand-pair">
              <ChoiceField label="Age groups" onChange={choose(setAges)} options={ageOptions} value={ages} />
              <ChoiceField label="Regions" onChange={choose(setMarkets)} options={regionOptions} value={markets} />
            </div>
            <ChoiceField label="Languages" onChange={choose(setLanguages)} options={languageOptions} value={languages} />
          </div>
        ) : null}
        {step === 2 ? (
          <div className="brand-fields">
            <div className="brand-choice-head">
              <p className="pulse-label">Brand colors</p>
              {colors.length < 6 ? (
                <button className="brand-add" onClick={() => setColors([...colors, "#009fff"])} type="button">
                  Add a color
                </button>
              ) : null}
            </div>
            {colors.length > 0 ? (
              <div className="brand-colors">
                {colors.map((color, index) => (
                  <div className="brand-swatch" key={`${color}-${index}`}>
                    <input
                      aria-label={`Brand color ${index + 1}`}
                      onChange={(event) => setColors(colors.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))}
                      type="color"
                      value={color}
                    />
                    <span>{color}</span>
                    <button aria-label={`Remove color ${color}`} onClick={() => setColors(colors.filter((_, itemIndex) => itemIndex !== index))} type="button">
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            <ChoiceField label="Visual direction" onChange={choose(setVisualStyle)} options={looks} value={visualStyle} />
            <div className="brand-pair">
              <Input label="Avoid" onChange={(event) => setAvoidVisuals(event.target.value)} placeholder="Leave out of pictures" value={avoidVisuals} />
              <Select
                label="Shape"
                onChange={(event) => {
                  if (event.target.value === "4:5" || event.target.value === "1:1") setAspect(event.target.value);
                }}
                value={aspect}
              >
                <option value="4:5">4:5 portrait</option>
                <option value="1:1">1:1 square</option>
              </Select>
            </div>
          </div>
        ) : null}
        {step === 3 ? (
          <div className="brand-fields">
            <Input label="Hashtags" onChange={(event) => setHashtags(event.target.value)} placeholder="1 to 3 used per post" value={hashtags} />
            {tagList.length > 0 ? (
              <ul className="brand-tags">
                {tagList.map((tag) => (
                  <li key={tag}>#{tag}</li>
                ))}
              </ul>
            ) : null}
            <div className="brand-pair">
              <Input label="Words to avoid" onChange={(event) => setForbidden(event.target.value)} placeholder="Comma separated" value={forbidden} />
              <Input label="Caption limit" min={20} max={2200} onChange={(event) => setLimit(Number(event.target.value) || 20)} type="number" value={limit} />
            </div>
          </div>
        ) : null}
        {step === 4 ? (
          <div className="brand-fields">
            <div className="brand-pair">
              <Select label="Timezone" onChange={(event) => setTimezone(event.target.value)} value={timezone}>
                {(timezones.includes(timezone) ? timezones : [timezone, ...timezones]).map((zone) => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </Select>
              <ChoiceField label="Days and times" onChange={choose(setWindows)} options={windowOptions} value={windows} />
            </div>
          </div>
        ) : null}
        <div className="brand-nav">
          <Button disabled={step === 0} onClick={() => setStep((current) => Math.max(current - 1, 0))} type="button" variant="secondary">
            Back
          </Button>
          <div className="brand-nav-actions">
            <Button disabled={pending} onClick={() => void save()} type="button" variant="secondary">
              {pending ? "Saving" : "Save"}
            </Button>
            {step < steps.length - 1 ? (
              <Button onClick={nextStep} type="button">
                Next
              </Button>
            ) : (
              <Button disabled={pending} onClick={() => void finish()} type="button">
                {pending ? "Saving" : "Save and finish"}
              </Button>
            )}
          </div>
        </div>
        {message ? <p className="brand-status" role="status">{message}</p> : null}
      </Card>
    </div>
  );
}
