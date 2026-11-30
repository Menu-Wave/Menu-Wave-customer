import type { ComponentType } from "react";
import { CookingPot, Grid2X2, Play, Zap, type LucideIcon } from "lucide-react";
import { WordKitchen } from "./WordKitchen";
import { Snake } from "./Snake";
import { Memory } from "./Memory";
import { QuickTap } from "./QuickTap";

type Game = {
  title: string;
  icon: LucideIcon;
  description: string;
  Game: ComponentType<{ onFinish: (points: number) => void }>;
};

export const games: Game[] = [
  {
    title: "Word Kitchen",
    icon: CookingPot,
    description: "Build food words from a shared set of letters.",
    Game: WordKitchen,
  },
  {
    title: "Snake",
    icon: Play,
    description: "Collect berries and keep your tail out of the way.",
    Game: Snake,
  },
  {
    title: "Memory Match",
    icon: Grid2X2,
    description: "Find the matching pairs on the board.",
    Game: Memory,
  },
  {
    title: "Quick Tap",
    icon: Zap,
    description: "Tap each lit tile before it moves.",
    Game: QuickTap,
  },
];
