import "@/components/services/services.css";
import type { Metadata } from "next";
import { BuyerBar } from "@/components/services/BuyerBar";
import { BuyerParts } from "@/components/services/BuyerParts";
import { BuyerProvider } from "@/components/services/BuyerProvider";
import { Catalogue } from "@/components/services/Catalogue";
import { HowWeWork } from "@/components/services/HowWeWork";
import { PillarPanels } from "@/components/services/PillarPanels";
import { ServicesClosing } from "@/components/services/ServicesClosing";
import { ServicesHero } from "@/components/services/ServicesHero";
import { ServicesProof } from "@/components/services/ServicesProof";

export const metadata: Metadata = { title: "Services | Human Matrix Group", description: "Estate management, clean city operations and technology, for cities, large companies and institutions." };

export default function ServicesPage() {
  return (
    <div className="has-bar">
      <ServicesHero />
      <BuyerProvider>
        <BuyerBar />
        <PillarPanels />
        <BuyerParts />
        <Catalogue />
      </BuyerProvider>
      <HowWeWork />
      <ServicesProof />
      <ServicesClosing />
    </div>
  );
}
