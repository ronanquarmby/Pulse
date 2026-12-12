"use client";

import { useSyncExternalStore } from "react";

import type { PostStatus } from "@pulse/ui";

import {
  defaultBrand,
  demoPosts,
  statusAfterCaptionChange,
  type BrandDraft,
  type DemoStatus,
} from "@/content/workspace-demo";

const storageKey = "pulse-demo-drafts";

export type PostDraft = {
  caption: string;
  approvedCaption: string;
  status: DemoStatus;
};

export type WorkspaceDraft = {
  prompt: string;
  studioCaption: string;
  preset: string;
  preview: boolean;
  brand: BrandDraft;
  posts: Record<string, PostDraft>;
  scheduleLabel: string;
};

const listeners = new Set<() => void>();
let hydrated = false;

function createDefault(): WorkspaceDraft {
  const posts: Record<string, PostDraft> = {};
  for (const post of demoPosts) {
    posts[post.id] = {
      caption: post.caption,
      approvedCaption: post.caption,
      status: post.status,
    };
  }
  return {
    prompt: "",
    studioCaption: defaultBrand.caption,
    preset: "clean",
    preview: false,
    brand: defaultBrand,
    posts,
    scheduleLabel: "",
  };
}

let cache = createDefault();
const serverDraft = createDefault();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readStored(): WorkspaceDraft | null {
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WorkspaceDraft>;
    if (!parsed || typeof parsed !== "object" || !parsed.brand || !parsed.posts) return null;
    return {
      ...createDefault(),
      ...parsed,
      brand: { ...defaultBrand, ...parsed.brand },
      posts: { ...createDefault().posts, ...parsed.posts },
    };
  } catch {
    return null;
  }
}

function snapshot() {
  if (!hydrated) {
    hydrated = true;
    const stored = readStored();
    if (stored) cache = stored;
  }
  return cache;
}

function serverSnapshot() {
  return serverDraft;
}

function publish(next: WorkspaceDraft) {
  cache = next;
  window.sessionStorage.setItem(storageKey, JSON.stringify(next));
  for (const listener of listeners) listener();
}

export function useWorkspaceDraft() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}

export function patchDraft(partial: Partial<WorkspaceDraft>) {
  publish({ ...cache, ...partial });
}

export function patchBrand(partial: Partial<BrandDraft>) {
  publish({ ...cache, brand: { ...cache.brand, ...partial } });
}

export function patchPost(id: string, partial: Partial<PostDraft>) {
  const current = cache.posts[id];
  if (!current) return;
  const caption = partial.caption ?? current.caption;
  const status = partial.status ?? statusAfterCaptionChange(current.status, caption, current.approvedCaption);
  publish({
    ...cache,
    posts: {
      ...cache.posts,
      [id]: {
        ...current,
        ...partial,
        caption,
        status,
      },
    },
  });
}

export function approvePost(id: string) {
  const current = cache.posts[id];
  if (!current) return;
  publish({
    ...cache,
    posts: {
      ...cache.posts,
      [id]: { ...current, status: "approved", approvedCaption: current.caption },
    },
  });
}

export function asPillStatus(status: DemoStatus): PostStatus {
  return status;
}
