import type { Metadata } from "next";
import EnchantingWorkspace from "./EnchantingWorkspace";
import "../minecraft.css";
import "./enchanting.css";

export const metadata: Metadata = {
  title: "Enchanting Guide · Minecraft Java 26.2 · Pelmeniicc Wiki",
  description: "Build compatible Minecraft Java 26.2 enchantments, compare armour sets and calculate the cheapest anvil combination tree for your actual items and books.",
};

export default function EnchantingPage() { return <EnchantingWorkspace />; }
