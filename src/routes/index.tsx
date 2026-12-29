import { createFileRoute } from "@tanstack/react-router";
import { RivenLab } from "@/components/riven-lab";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <main className="min-h-screen bg-bg text-fg">
      <RivenLab />
    </main>
  );
}
