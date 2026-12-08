import { brickyard } from "@/brands/brickyard";
import { polarfox } from "@/brands/polarfox";
import type { BrandId, BrandPack } from "@/brands/types";

const packs: Record<BrandId, BrandPack> = { polarfox, brickyard };

/** The brand this build was made for. Set by the Vite mode, see vite.config.ts. */
export const brand: BrandPack = packs[import.meta.env.VITE_BRAND as BrandId] ?? polarfox;
