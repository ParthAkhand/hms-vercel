import "@/components/home/home.css";
import { HeroStage } from "@/components/hero/HeroStage";
import { Careers } from "@/components/home/Careers";
import { Closing } from "@/components/home/Closing";
import { Pillars } from "@/components/home/Pillars";
import { ProofBand } from "@/components/home/ProofBand";
import { Recognition } from "@/components/home/Recognition";
import { WhoWeServe } from "@/components/home/WhoWeServe";
import { Timeline } from "@/components/timeline/Timeline";

export default function Home() {
  return (
    <>
      <HeroStage />
      <ProofBand />
      <Pillars />
      <Timeline />
      <WhoWeServe />
      <Recognition />
      <Careers />
      <Closing />
    </>
  );
}
