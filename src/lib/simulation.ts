import {
  AgentProfile,
  AgentTool,
  SimulationDialogueTurn,
  SimulationPlanStep,
  SimulationRequestBody,
  SimulationResult,
  TaskBlueprint,
} from "@/types";

interface StratifiedInsights {
  plan: SimulationPlanStep[];
  dialogue: SimulationDialogueTurn[];
  analysis: string;
  summary: string;
  confidence: number;
  risks: string[];
  followUps: string[];
  executionNotes: string[];
}

const toolFallbacks: AgentTool[] = [
  {
    id: "tool-search",
    name: "Evrensel Arama",
    description:
      "Web ve doküman araması yaparak ilgili içerikleri yüksek doğrulukla bulur.",
    mode: "search",
  },
  {
    id: "tool-calc",
    name: "Hesaplayıcı",
    description: "Hızlı matematiksel işlemler ve metrik hesaplamaları yapar.",
    mode: "calculator",
  },
  {
    id: "tool-action",
    name: "Eylem Planlayıcı",
    description: "Arka plan görevleri sıralar, takvim ve görev yönetimi sağlar.",
    mode: "action",
  },
];

const toneVocabulary: Record<AgentProfile["tone"], string> = {
  formal: "metodik ve resmi",
  friendly: "samimi ve destekleyici",
  analytical: "veri odaklı ve sorgulayıcı",
  casual: "rahat ve serbest",
};

const toneClosing: Record<AgentProfile["tone"], string> = {
  formal: "Saygılarımla",
  friendly: "Selamlar",
  analytical: "Analizle",
  casual: "Görüşmek üzere",
};

const toneConfidenceBoost: Record<AgentProfile["tone"], number> = {
  formal: 0.82,
  friendly: 0.77,
  analytical: 0.86,
  casual: 0.74,
};

function createSeededGenerator(seedText: string) {
  let hash = 0;
  for (let i = 0; i < seedText.length; i += 1) {
    hash = (hash << 5) - hash + seedText.charCodeAt(i);
    hash |= 0;
  }

  return () => {
    hash = (hash * 9301 + 49297) % 233280;
    return hash / 233280;
  };
}

function selectToolset(tools: AgentTool[]) {
  if (tools.length > 0) {
    return tools;
  }

  return toolFallbacks;
}

function craftAnalysis(agent: AgentProfile, task: TaskBlueprint) {
  const tone = toneVocabulary[agent.tone];
  return [
    `${agent.name} ajanı ${tone} yaklaşımıyla görevlendirildi.`,
    `Görev başlığı: ${task.title}.`,
    `Temel hedef: ${task.objective}.`,
    `Kapsam: ${task.context || "Belirtilmedi"}.`,
    `Başarı kriterleri: ${task.successCriteria || "Belirtilmedi"}.`,
    `Ajanın uzmanlık alanı: ${agent.knowledgeBase}.`,
  ].join(" ");
}

function derivePlan(
  agent: AgentProfile,
  task: TaskBlueprint,
  tools: AgentTool[],
  rand: () => number,
): SimulationPlanStep[] {
  const baseSteps: SimulationPlanStep[] = [
    {
      id: crypto.randomUUID(),
      title: "Problemi Anla",
      detail: `Görevin gereksinimlerini analiz et ve ${task.objective.toLowerCase()} hedefini netleştir.`,
      toolSuggestion: tools[0]?.name,
    },
    {
      id: crypto.randomUUID(),
      title: "Bilgi Topla",
      detail: `${task.context || "Bağlam"} içindeki mevcut verileri kontrol et ve eksikleri belirle.`,
      toolSuggestion: tools[1]?.name,
    },
    {
      id: crypto.randomUUID(),
      title: "Çözüm Planı Oluştur",
      detail: `${agent.mission} misyonuna uygun, uygulanabilir bir çözüm taslağı çıkar.`,
      toolSuggestion: tools[2]?.name,
    },
    {
      id: crypto.randomUUID(),
      title: "Riskleri Yönet",
      detail:
        "Potansiyel gecikmeleri, bağımlılıkları ve engelleri listeleyip çözüm önerileri hazırla.",
      toolSuggestion: tools[0]?.name,
    },
    {
      id: crypto.randomUUID(),
      title: "Sonuçları Sun",
      detail: `Başarı kriterlerine göre sonuçları özetle ve takip aksiyonlarını belirt.`,
      toolSuggestion: tools[1]?.name,
    },
  ];

  const variant = rand();
  if (variant > 0.65) {
    baseSteps.splice(2, 0, {
      id: crypto.randomUUID(),
      title: "Uzman Mülakatı Yap",
      detail:
        "Gerekirse konu uzmanlarından görüş alarak çözüm yaklaşımını doğrula.",
      toolSuggestion: "Uzman Ağı",
    });
  }

  return baseSteps;
}

function craftDialogue(
  agent: AgentProfile,
  task: TaskBlueprint,
  plan: SimulationPlanStep[],
  rand: () => number,
): SimulationDialogueTurn[] {
  const intro: SimulationDialogueTurn = {
    id: crypto.randomUUID(),
    role: "system",
    message: `Görev: ${task.title}. Beklenen sonuç: ${task.successCriteria}.`,
  };

  const agentThought: SimulationDialogueTurn = {
    id: crypto.randomUUID(),
    role: "agent",
    message: `Öncelikle ${plan[0]?.title.toLowerCase()} adımını tamamlayarak bilgi boşluklarını tespit edeceğim.`,
  };

  const toolMessage: SimulationDialogueTurn = {
    id: crypto.randomUUID(),
    role: "tool",
    message: `Seçilen araç: ${plan[0]?.toolSuggestion ?? "el ile değerlendirme"}.`,
  };

  const followUp: SimulationDialogueTurn = {
    id: crypto.randomUUID(),
    role: "agent",
    message:
      rand() > 0.5
        ? "İlk bulgular hazır. Şimdi çözüm taslağını rafine edip riskleri minimize edeceğim."
        : "Toplanan veriler kritik bağlantılar içeriyor. Çıktıyı güvenceye almak için aksiyon planını genişletiyorum.",
  };

  const closing: SimulationDialogueTurn = {
    id: crypto.randomUUID(),
    role: "agent",
    message: `${toneClosing[agent.tone]}, ${agent.name}`,
  };

  return [intro, agentThought, toolMessage, followUp, closing];
}

function enumerateRisks(task: TaskBlueprint, rand: () => number): string[] {
  const risks = [
    "Zaman tahminlerinde sapma",
    "Kaynak yetersizliği",
    "Bağımlılıkların gecikmesi",
    "Beklenmeyen teknik borç",
    "Belirsiz paydaş beklentileri",
  ];

  if (!task.context) {
    risks.push("Eksik bağlam nedeniyle çözüm kapsamının dar olması");
  }

  const shuffled = [...risks].sort(() => rand() - 0.5);
  return shuffled.slice(0, 3);
}

function proposeFollowUps(agent: AgentProfile, rand: () => number): string[] {
  const options = [
    `${agent.name} için haftalık sprint retro toplantısı planla.`,
    "Paydaşlardan ek gereksinim topla.",
    "Performans metriklerini değerlendirmek için veri gözden geçirmesi yap.",
    "Prototip oluşturup kullanıcı geri bildirimi al.",
    "Riskleri güncelle ve yeni aksiyon sahipleri ata.",
  ];

  return options.sort(() => rand() - 0.5).slice(0, 3);
}

function generateNotes(rand: () => number): string[] {
  const notes = [
    "Araç çağrılarının loglarını sakla ve geri besleme döngüsü oluştur.",
    "Elde edilen çıktıları bir dokümantasyon deposunda paylaş.",
    "Takip görevleri için otomatik hatırlatıcı kur.",
    "Kritik kararları açıklayan kısa bir değerlendirme ekle.",
  ];

  if (rand() > 0.55) {
    notes.push("Takım üyelerine mikro eğitim düzenle.");
  }

  return notes.sort(() => rand() - 0.5).slice(0, 3);
}

export function runSimulation(input: SimulationRequestBody): StratifiedInsights {
  const { agent, task } = input;
  const tools = selectToolset(agent.tools);
  const seed = JSON.stringify({ agentId: agent.id, taskId: task.id });
  const random = createSeededGenerator(seed);

  const analysis = craftAnalysis(agent, task);
  const plan = derivePlan(agent, task, tools, random);
  const dialogue = craftDialogue(agent, task, plan, random);

  const toneConfidence = toneConfidenceBoost[agent.tone];
  const confidence =
    Math.min(
      0.98,
      toneConfidence +
        (agent.strengths.length > 0 ? 0.04 : 0) +
        (agent.tools.length > 0 ? 0.05 : -0.03),
    ) - random() * 0.1;

  const summary = [
    `${agent.name} görevi ${Math.round(confidence * 100)}% güven ile tamamlayabilir.`,
    `Ana aksiyon: ${plan[1]?.title ?? "Hazırlık"}.`,
    `Beklenen çıktı: ${task.successCriteria || "Tanımlanmış rapor"}.`,
  ].join(" ");

  const risks = enumerateRisks(task, random);
  const followUps = proposeFollowUps(agent, random);
  const executionNotes = generateNotes(random);

  return {
    plan,
    dialogue,
    analysis,
    summary,
    confidence: Number(confidence.toFixed(2)),
    risks,
    followUps,
    executionNotes,
  };
}

export function simulateWorkflow(
  body: SimulationRequestBody,
): SimulationResult {
  const simulation = runSimulation(body);
  return simulation;
}
