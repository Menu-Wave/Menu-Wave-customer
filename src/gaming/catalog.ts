import type { ComponentType } from "react";
import { CookingPot, type LucideIcon } from "lucide-react";
import { WordKitchen } from "./WordKitchen";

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
];
