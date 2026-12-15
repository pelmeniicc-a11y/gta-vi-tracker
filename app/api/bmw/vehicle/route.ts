import { vehicleProfile } from "@/lib/bmw/seed";

export async function GET() {
  return Response.json({ vehicle: vehicleProfile, priority: ["VIN-specific", "production-date", "M47N2", "E91 320d", "general E91"] }, { headers: { "cache-control": "public, max-age=300" } });
}

