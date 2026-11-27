import type { Metadata } from "next";

// The page with the demo controls, for comparing designs. Back to SponsorsPage before launch.
import { SponsorsPageDemo } from "@/components/sponsors/sponsor-demo-controls";

export const metadata: Metadata = {
  title: "Partners",
  description:
    "The companies that support KTH AI Society with services and resources.",
};

export default SponsorsPageDemo;
