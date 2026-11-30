import type { ComponentType } from "react";
import { CookingPot, Play, type LucideIcon } from "lucide-react";
import { WordKitchen } from "./WordKitchen";
import { Snake } from "./Snake";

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
    title: "Memory Match",
    icon: Grid2X2,
    description: "Find the matching pairs on the board.",
    Game: Memory,
  },
];
