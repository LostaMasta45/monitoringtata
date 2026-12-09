import type { Metadata } from "next";
import { LoadingGallery } from "@/components/loading-showcase/loading-gallery";

export const metadata: Metadata = {
  title: "Loading Motion Lab",
  description:
    "Eksplorasi 3 ide loading motion untuk Page Dashboard dan 3 ide untuk Page Progress menggunakan GSAP dan Motion.",
};

export default function LoadingShowcasePage() {
  return <LoadingGallery />;
}
