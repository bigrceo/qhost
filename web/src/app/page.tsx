import { ClockStrip, Story, OlderCoins } from "@/components/q/Home";
import { Timeline } from "@/components/q/Timeline";
import { ElysiumBody } from "@/components/q/ElysiumBody";

export default function Page() {
  return (
    <>
      <ElysiumBody />
      <ClockStrip />
      <Story />
      <Timeline />
      <OlderCoins />
    </>
  );
}
