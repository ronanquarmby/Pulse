import { z } from "zod";

export const displayNameSchema = z.string().trim().min(1).max(80);

export const accountEmailSchema = z
  .string()
  .trim()
  .max(160)
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);

export const avatarDataSchema = z
  .string()
  .max(12000)
  .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/);
