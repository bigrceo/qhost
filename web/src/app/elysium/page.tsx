import { redirect } from "next/navigation";

/** Everything about Elysium lives on the homepage now. */
export default function ElysiumPage() {
  redirect("/");
}
