import { Hero, ClockStrip, Story, Spec, CanarySection, OlderCoins } from "@/components/q/Home";
import { Timeline } from "@/components/q/Timeline";
import { ElysiumBody } from "@/components/q/ElysiumBody";

export default function Page() {
  return (
    <>
      <Hero />
      <ClockStrip />
      <Story />
      <Spec />
      <CanarySection />
      <ElysiumBody />
      <Timeline />
      <OlderCoins />
    </>
  );
}
