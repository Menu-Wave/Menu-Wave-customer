import type { ComponentType } from "react";
import type { LucideIcon } from "lucide-react";

type Game = {
  title: string;
  icon: LucideIcon;
  description: string;
  Game: ComponentType<{ onFinish: (points: number) => void }>;
};

export const games: Game[] = [
];
