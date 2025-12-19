"use client";

import { useEffect, useMemo, useState } from "react";
import { usePersistentState } from "@/hooks/usePersistentState";
import {
  AgentProfile,
  AgentTool,
  SimulationResult,
  TaskBlueprint,
} from "@/types";

type DraftAgent = AgentProfile;

const toneOptions: AgentProfile["tone"][] = [
  "analytical",
  "formal",
  "friendly",
  "casual",
];

const toolModes: AgentTool["mode"][] = [
  "search",
  "action",
  "calculator",
  "custom",
];

const createAgentTemplate = (): DraftAgent => {
  const timestamp = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name: "Yeni Ajan",
    mission: "",
    persona: "",
    strengths: [],
    knowledgeBase: "",
    tone: "analytical",
    tools: [],
    createdAt: timestamp,
    updatedAt: timestamp,
  };
};

const createTaskTemplate = (): TaskBlueprint => ({
  id: crypto.randomUUID(),
  title: "Yeni Görev",
  context: "",
  objective: "",
  successCriteria: "",
});

const defaultAgent: AgentProfile = {
  id: crypto.randomUUID(),
  name: "Atlas",
  mission: "Teknoloji projelerinde stratejik planlama yapan kıdemli danışman.",
  persona:
    "Sistematik düşünen, hızlı risk analizi yapan ve veri odaklı konuşan ajan.",
  strengths: [
    "Önceliklendirme",
    "Risk analizi",
    "İletişim",
    "Proje planlama",
  ],
  knowledgeBase:
    "Ürün geliştirme metodolojileri, OKR odaklı takım yönetimi, SaaS büyüme taktikleri.",
  tone: "analytical",
  tools: [
    {
      id: crypto.randomUUID(),
      name: "Eylem Sprint Planlayıcı",
      description: "Görevleri sprintlere dağıtarak süre ve sahip ataması yapar.",
      mode: "action",
    },
    {
      id: crypto.randomUUID(),
      name: "Pazar Arama Motoru",
      description: "Rakip ve trend analizi için hızlı masa başı araştırması.",
      mode: "search",
    },
  ],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

export function AgentWorkbench() {
  const [agents, setAgents] = usePersistentState<AgentProfile[]>(
    "agentic-workbench.agents",
    [defaultAgent],
  );
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(() =>
    agents.length > 0 ? agents[0].id : null,
  );
  const [agentDraft, setAgentDraft] = useState<DraftAgent>(() =>
    agents.length > 0 ? agents[0] : createAgentTemplate(),
  );
  const [strengthDraft, setStrengthDraft] = useState<string>(() =>
    agentDraft.strengths.join("\n"),
  );
  const [taskDraft, setTaskDraft] = useState<TaskBlueprint>(createTaskTemplate);
  const [memory, setMemory] = useState("");
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedAgent = useMemo(
    () => agents.find((item) => item.id === selectedAgentId) ?? null,
    [agents, selectedAgentId],
  );

  useEffect(() => {
    if (selectedAgent) {
      setAgentDraft(selectedAgent);
      setStrengthDraft(selectedAgent.strengths.join("\n"));
    }
  }, [selectedAgent]);

  const handleAgentField =
    <K extends keyof DraftAgent>(key: K) =>
    (value: DraftAgent[K]) => {
      setAgentDraft((prev) => ({
        ...prev,
        [key]: value,
        updatedAt: new Date().toISOString(),
      }));
    };

  const handleStrengthsChange = (value: string) => {
    setStrengthDraft(value);
    handleAgentField("strengths")(
      value
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean),
    );
  };

  const handleAddTool = (tool: Omit<AgentTool, "id">) => {
    setAgentDraft((prev) => ({
      ...prev,
      tools: [
        ...prev.tools,
        { ...tool, id: crypto.randomUUID(), description: tool.description },
      ],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleRemoveTool = (toolId: string) => {
    setAgentDraft((prev) => ({
      ...prev,
      tools: prev.tools.filter((item) => item.id !== toolId),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleSaveAgent = () => {
    const now = new Date().toISOString();
    const payload: AgentProfile = {
      ...agentDraft,
      strengths: agentDraft.strengths,
      updatedAt: now,
      createdAt: agentDraft.createdAt ?? now,
    };

    setAgents((prev) => {
      const exists = prev.some((item) => item.id === payload.id);
      if (exists) {
        return prev.map((item) => (item.id === payload.id ? payload : item));
      }
      return [...prev, payload];
    });
    setSelectedAgentId(payload.id);
  };

  const handleCreateNewAgent = () => {
    const template = createAgentTemplate();
    setAgentDraft(template);
    setStrengthDraft("");
    setSelectedAgentId(template.id);
  };

  const handleSelectAgent = (agent: AgentProfile) => {
    setSelectedAgentId(agent.id);
    setAgentDraft(agent);
    setStrengthDraft(agent.strengths.join("\n"));
  };

  const handleSimulate = async () => {
    setIsSimulating(true);
    setError(null);
    setSimulation(null);

    try {
      const response = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agent: agentDraft,
          task: taskDraft,
          memory,
        }),
      });

      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload.error ?? "Simülasyon tamamlanamadı.");
      }

      const payload = (await response.json()) as SimulationResult;
      setSimulation(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu.");
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 py-12">
      <section className="rounded-3xl border border-slate-700/40 bg-slate-900/40 p-10 shadow-xl shadow-slate-900/40 backdrop-blur">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs uppercase tracking-wide text-emerald-300">
              Agentic Launchpad
            </span>
            <h1 className="text-3xl font-semibold text-white md:text-4xl">
              Yapay Zeka Ajan Stüdyosu
            </h1>
            <p className="max-w-2xl text-balance text-sm text-slate-300 md:text-base">
              Ajan personanızı tanımlayın, araç seti oluşturun, görev senaryoları
              tasarlayın ve tek tuşla simüle edin. MVP deneyimi; üretim
              öncesinde stratejik kurgularınızı doğrulamanız için tasarlandı.
            </p>
          </div>
          <div className="flex items-center gap-3 text-slate-300">
            <div className="text-right">
              <p className="text-sm uppercase tracking-wide text-slate-400">
                Kaydedilmiş Ajan
              </p>
              <p className="text-2xl font-semibold text-white">
                {agents.length.toString().padStart(2, "0")}
              </p>
            </div>
            <div className="h-12 w-px bg-slate-700/50" />
            <div className="text-right">
              <p className="text-sm uppercase tracking-wide text-slate-400">
                Simülasyon
              </p>
              <p className="text-2xl font-semibold text-white">
                {simulation ? "Aktif" : "Hazır"}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="rounded-3xl border border-slate-700/40 bg-slate-900/30 p-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-white">
              Ajan Profili
            </h2>
            <div className="flex items-center gap-3 text-sm">
              <button
                type="button"
                onClick={handleCreateNewAgent}
                className="rounded-full border border-slate-600/60 px-4 py-1 text-xs uppercase tracking-wide text-slate-200 transition hover:border-emerald-400/60 hover:text-emerald-300"
              >
                Yeni
              </button>
              <button
                type="button"
                onClick={handleSaveAgent}
                className="rounded-full bg-emerald-500 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-slate-950 shadow-lg shadow-emerald-500/40 transition hover:bg-emerald-400"
              >
                Kaydet
              </button>
            </div>
          </div>

          <div className="mt-6 space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Ajan Adı
                </span>
                <input
                  className="w-full rounded-xl border border-slate-700/60 bg-slate-900/50 px-3 py-3 text-sm text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
                  value={agentDraft.name}
                  onChange={(event) => handleAgentField("name")(event.target.value)}
                  placeholder="Örn: Atlas, Nova, Verda"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Ses Tonu
                </span>
                <select
                  className="w-full rounded-xl border border-slate-700/60 bg-slate-900/50 px-3 py-3 text-sm text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
                  value={agentDraft.tone}
                  onChange={(event) =>
                    handleAgentField("tone")(event.target.value as AgentProfile["tone"])
                  }
                >
                  {toneOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="space-y-1">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Misyon
              </span>
              <textarea
                className="h-24 w-full rounded-xl border border-slate-700/60 bg-slate-900/50 px-3 py-3 text-sm leading-relaxed text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
                value={agentDraft.mission}
                onChange={(event) =>
                  handleAgentField("mission")(event.target.value)
                }
                placeholder="Ajanın varoluş amacı ve odaklandığı değer önerisini tanımlayın."
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Persona
              </span>
              <textarea
                className="h-24 w-full rounded-xl border border-slate-700/60 bg-slate-900/50 px-3 py-3 text-sm leading-relaxed text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
                value={agentDraft.persona}
                onChange={(event) =>
                  handleAgentField("persona")(event.target.value)
                }
                placeholder="İletişim tarzı, öncelikleri, tuzakları ve çalışma ritmi."
              />
            </label>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Güçlü Yönler
                </span>
                <textarea
                  className="h-24 w-full rounded-xl border border-slate-700/60 bg-slate-900/50 px-3 py-3 text-sm leading-relaxed text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
                  value={strengthDraft}
                  onChange={(event) => handleStrengthsChange(event.target.value)}
                  placeholder="Her satıra bir güçlü yön yazın."
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Bilgi Bankası
                </span>
                <textarea
                  className="h-24 w-full rounded-xl border border-slate-700/60 bg-slate-900/50 px-3 py-3 text-sm leading-relaxed text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
                  value={agentDraft.knowledgeBase}
                  onChange={(event) =>
                    handleAgentField("knowledgeBase")(event.target.value)
                  }
                  placeholder="Ajanın hakim olduğu veri kaynakları, dokümanlar ve öğrenme setleri."
                />
              </label>
            </div>

            <div className="rounded-2xl border border-slate-700/60 bg-slate-900/40 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Araç Seti
                  </h3>
                  <p className="text-xs text-slate-400">
                    Ajanın çağırabileceği fonksiyonları ve etkilerini tanımlayın.
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-4">
                {agentDraft.tools.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Henüz araç eklenmedi. Aşağıdan en az bir araç tanımlayın.
                  </p>
                ) : (
                  agentDraft.tools.map((tool) => (
                    <div
                      key={tool.id}
                      className="flex flex-col gap-2 rounded-xl border border-slate-700/40 bg-slate-900/60 p-4 md:flex-row md:items-center md:justify-between"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">
                          {tool.name}
                        </p>
                        <p className="text-xs text-slate-400">{tool.description}</p>
                        <p className="mt-1 text-[11px] uppercase tracking-wide text-emerald-300">
                          {tool.mode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveTool(tool.id)}
                        className="self-start rounded-full border border-red-500/40 px-3 py-1 text-xs uppercase tracking-wide text-red-300 transition hover:bg-red-500/10 md:self-center"
                      >
                        Kaldır
                      </button>
                    </div>
                  ))
                )}
              </div>

              <NewToolForm onAddTool={handleAddTool} />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-8">
          <div className="rounded-3xl border border-slate-700/40 bg-slate-900/30 p-8">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-white">
                Görev Simülasyonu
              </h2>
            </div>

            <div className="mt-6 space-y-5">
              <label className="space-y-1">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Görev Başlığı
                </span>
                <input
                  className="w-full rounded-xl border border-slate-700/60 bg-slate-900/50 px-3 py-3 text-sm text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
                  value={taskDraft.title}
                  onChange={(event) =>
                    setTaskDraft((prev) => ({ ...prev, title: event.target.value }))
                  }
                  placeholder="Örn: Yeni kullanıcı segmentasyonu tasarla"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Görev Bağlamı
                </span>
                <textarea
                  className="h-24 w-full rounded-xl border border-slate-700/60 bg-slate-900/50 px-3 py-3 text-sm leading-relaxed text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
                  value={taskDraft.context}
                  onChange={(event) =>
                    setTaskDraft((prev) => ({
                      ...prev,
                      context: event.target.value,
                    }))
                  }
                  placeholder="Aktif projeler, hedef metrikler, kısıtlar..."
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Hedef
                </span>
                <textarea
                  className="h-24 w-full rounded-xl border border-slate-700/60 bg-slate-900/50 px-3 py-3 text-sm leading-relaxed text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
                  value={taskDraft.objective}
                  onChange={(event) =>
                    setTaskDraft((prev) => ({
                      ...prev,
                      objective: event.target.value,
                    }))
                  }
                  placeholder="Bu görev tamamlandığında ne elde edilmiş olmalı?"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Başarı Kriterleri
                </span>
                <textarea
                  className="h-20 w-full rounded-xl border border-slate-700/60 bg-slate-900/50 px-3 py-3 text-sm leading-relaxed text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
                  value={taskDraft.successCriteria}
                  onChange={(event) =>
                    setTaskDraft((prev) => ({
                      ...prev,
                      successCriteria: event.target.value,
                    }))
                  }
                  placeholder="Metriği, çıktıyı veya teslim kriterini belirtin."
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Hafıza Notları
                </span>
                <textarea
                  className="h-24 w-full rounded-xl border border-slate-700/60 bg-slate-900/50 px-3 py-3 text-sm leading-relaxed text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
                  value={memory}
                  onChange={(event) => setMemory(event.target.value)}
                  placeholder="Örn: Son toplantıda alınan kararlar, engeller, paydaş notları..."
                />
              </label>
            </div>

            <button
              type="button"
              onClick={handleSimulate}
              disabled={isSimulating}
              className="mt-6 flex w-full items-center justify-center rounded-2xl bg-emerald-500 py-3 text-sm font-semibold uppercase tracking-wide text-slate-950 shadow-lg shadow-emerald-500/40 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSimulating ? "Simülasyon Çalışıyor..." : "Simülasyonu Başlat"}
            </button>
            {error ? (
              <p className="mt-3 text-xs text-red-400">{error}</p>
            ) : null}
          </div>

          <div className="rounded-3xl border border-slate-700/40 bg-slate-900/20 p-8">
            <h2 className="text-lg font-semibold text-white">
              Kayıtlı Ajanlar
            </h2>
            <div className="mt-4 space-y-3">
              {agents.map((agent) => (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => handleSelectAgent(agent)}
                  className={`w-full rounded-2xl border px-4 py-3 text-left transition ${
                    agent.id === selectedAgentId
                      ? "border-emerald-400/50 bg-emerald-500/10"
                      : "border-slate-700/60 bg-slate-900/30 hover:border-emerald-400/40 hover:bg-slate-900/50"
                  }`}
                >
                  <p className="text-sm font-semibold text-white">{agent.name}</p>
                  <p className="text-xs text-slate-400">{agent.mission}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {simulation ? (
        <SimulationPreview simulation={simulation} />
      ) : (
        <PlaceholderPreview />
      )}
    </div>
  );
}

function NewToolForm({
  onAddTool,
}: {
  onAddTool: (tool: Omit<AgentTool, "id">) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [mode, setMode] = useState<AgentTool["mode"]>("search");

  const reset = () => {
    setName("");
    setDescription("");
    setMode("search");
  };

  const handleSubmit = () => {
    if (!name.trim() || !description.trim()) {
      return;
    }
    onAddTool({
      name,
      description,
      mode,
    });
    reset();
  };

  return (
    <div className="mt-6 space-y-3 rounded-xl border border-slate-700/60 bg-slate-900/50 p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        Yeni Araç Ekle
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="space-y-1">
          <span className="text-xs text-slate-400">Araç Adı</span>
          <input
            className="w-full rounded-lg border border-slate-700/60 bg-slate-900/40 px-3 py-2 text-xs text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-slate-400">Çalışma Modu</span>
          <select
            className="w-full rounded-lg border border-slate-700/60 bg-slate-900/40 px-3 py-2 text-xs text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
            value={mode}
            onChange={(event) =>
              setMode(event.target.value as AgentTool["mode"])
            }
          >
            {toolModes.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="space-y-1">
        <span className="text-xs text-slate-400">Açıklama</span>
        <textarea
          className="h-20 w-full rounded-lg border border-slate-700/60 bg-slate-900/40 px-3 py-2 text-xs text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </label>
      <button
        type="button"
        onClick={handleSubmit}
        className="w-full rounded-lg bg-emerald-500 py-2 text-xs font-semibold uppercase tracking-wide text-slate-950 transition hover:bg-emerald-400"
      >
        Aracı Ekle
      </button>
    </div>
  );
}

function SimulationPreview({ simulation }: { simulation: SimulationResult }) {
  return (
    <section className="space-y-6 rounded-3xl border border-slate-700/40 bg-slate-900/30 p-10">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-white">Simülasyon Sonucu</h2>
          <p className="text-sm text-slate-400">
            Planlanan adımlar, diyalog akışı ve risk değerlendirmesi.
          </p>
        </div>
        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs uppercase tracking-wide text-emerald-300">
          Güven: {(simulation.confidence * 100).toFixed(0)}%
        </span>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Analiz" description={simulation.analysis} />
        <Card title="Özet" description={simulation.summary} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-700/60 bg-slate-900/40 p-6">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
            Planlanan Adımlar
          </h3>
          <ul className="mt-4 space-y-3 text-sm text-slate-200">
            {simulation.plan.map((step, index) => (
              <li
                key={step.id}
                className="rounded-xl border border-slate-700/50 bg-slate-900/60 p-4"
              >
                <p className="text-xs text-emerald-300">Adım {index + 1}</p>
                <p className="font-semibold text-white">{step.title}</p>
                <p className="text-xs text-slate-400">{step.detail}</p>
                {step.toolSuggestion ? (
                  <p className="mt-2 text-[11px] uppercase tracking-wide text-sky-300">
                    Araç: {step.toolSuggestion}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-700/60 bg-slate-900/40 p-6">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
            Diyalog Akışı
          </h3>
          <div className="mt-4 space-y-3">
            {simulation.dialogue.map((turn) => (
              <div
                key={turn.id}
                className="rounded-xl border border-slate-700/40 bg-slate-900/60 p-4"
              >
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  {turn.role}
                </p>
                <p className="text-sm text-slate-200">{turn.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <TagList title="Riskler" items={simulation.risks} tone="warning" />
        <TagList title="Takip Aksiyonları" items={simulation.followUps} tone="success" />
        <TagList
          title="Uygulama Notları"
          items={simulation.executionNotes}
          tone="info"
        />
      </div>
    </section>
  );
}

function PlaceholderPreview() {
  return (
    <div className="rounded-3xl border border-dashed border-slate-700/60 bg-slate-900/10 p-10 text-center text-slate-500">
      <p className="text-sm">
        Simülasyon çıktıları burada görünecek. Ajanınızı kaydedin ve görev
        simülasyonunu başlatın.
      </p>
    </div>
  );
}

function Card({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-slate-700/60 bg-slate-900/40 p-6">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
        {title}
      </h3>
      <p className="mt-3 text-sm text-slate-200 leading-relaxed">{description}</p>
    </div>
  );
}

function TagList({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: "warning" | "success" | "info";
}) {
  const toneStyles: Record<"warning" | "success" | "info", string> = {
    warning: "border-amber-400/50 bg-amber-500/10 text-amber-200",
    success: "border-emerald-400/50 bg-emerald-500/10 text-emerald-200",
    info: "border-sky-400/50 bg-sky-500/10 text-sky-200",
  };

  return (
    <div className="rounded-2xl border border-slate-700/60 bg-slate-900/40 p-6">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
        {title}
      </h3>
      <div className="mt-4 flex flex-wrap gap-2">
        {items.map((item) => (
          <span
            key={item}
            className={`rounded-full border px-3 py-1 text-xs ${toneStyles[tone]}`}
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

export default AgentWorkbench;
