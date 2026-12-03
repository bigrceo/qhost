import { Hero, Chains, ClockStrip, Story, Spec, CanarySection, Outro, OlderCoins } from "@/components/q/Home";
import { SafestCoins } from "@/components/q/SafestCoins";
import { LiveCoins } from "@/components/q/LiveCoins";
import { Timeline } from "@/components/q/Timeline";
import { Watchtower } from "@/components/q/Watchtower";

export default function Page() {
  return (
    <>
      <Hero />
      <Chains />
      <ClockStrip />
      <LiveCoins />
      <Story />
      <Spec />
      <CanarySection />
      <SafestCoins />
      <Timeline />
      <Watchtower />
      <Outro />
      <OlderCoins />
    </>
  );
}
