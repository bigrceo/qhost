import { Hero, ClockStrip, Story, Spec, CanarySection, Outro } from "@/components/q/Home";
import { SafestCoins } from "@/components/q/SafestCoins";
import { LiveCoins } from "@/components/q/LiveCoins";
import { Timeline } from "@/components/q/Timeline";
import { Watchtower } from "@/components/q/Watchtower";

export default function Page() {
  return (
    <>
      <Hero />
      <ClockStrip />
      <LiveCoins />
      <Story />
      <Spec />
      <CanarySection />
      <SafestCoins />
      <Timeline />
      <Watchtower />
      <Outro />
    </>
  );
}
