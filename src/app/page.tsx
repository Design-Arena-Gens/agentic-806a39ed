import AgentWorkbench from "@/components/AgentWorkbench";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900 text-slate-50">
      <main className="px-4 pb-16 pt-12 sm:px-6 lg:px-10">
        <AgentWorkbench />
      </main>
    </div>
  );
}
