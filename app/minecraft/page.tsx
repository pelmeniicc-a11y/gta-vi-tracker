import type { Metadata } from "next";
import MinecraftWorkspace from "./MinecraftWorkspace";
import "./minecraft.css";

export const metadata: Metadata = {
  title: "Minecraft World Map · Pelmeniicc Wiki",
  description: "Interactive map and looted-structure tracker for seed -764520313751052375 on Minecraft Java 26.2.",
};

export default function MinecraftPage() {
  return <MinecraftWorkspace />;
}
