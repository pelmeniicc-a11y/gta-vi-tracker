import type { Metadata } from "next";
import { seedParts, vehicleProfile } from "@/lib/bmw/seed";
import { BmwWorkspace } from "./BmwWorkspace";

export const metadata: Metadata = {
  title: "My BMW E91 · Pelmeniicc Wiki",
  description: "Interactive BMW E91 320d parts, maintenance, faults and supplier comparison system for WBAVU31090KY01909.",
  openGraph: { title: "My BMW E91 · Pelmeniicc Wiki", description: "Interactive technical record for BMW E91 320d Touring WBAVU31090KY01909.", images: [] },
  twitter: { title: "My BMW E91 · Pelmeniicc Wiki", description: "Interactive technical record for BMW E91 320d Touring WBAVU31090KY01909.", images: [] },
};

export default function BmwPage() { return <BmwWorkspace initialParts={seedParts} vehicle={vehicleProfile} />; }

