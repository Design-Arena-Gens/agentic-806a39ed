import { NextResponse } from "next/server";
import { simulateWorkflow } from "@/lib/simulation";
import { SimulationRequestBody } from "@/types";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as SimulationRequestBody;

    if (!payload?.agent || !payload?.task) {
      return NextResponse.json(
        { error: "agent ve task bilgileri zorunludur." },
        { status: 400 },
      );
    }

    const result = simulateWorkflow(payload);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error: "Simülasyon sırasında bir hata oluştu.",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}
