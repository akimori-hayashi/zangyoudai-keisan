import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

interface RequestBody {
  calculationData: string;
  isDetailed: boolean;
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY が設定されていません。" },
      { status: 500 }
    );
  }

  let body: RequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "リクエストの形式が正しくありません。" }, { status: 400 });
  }

  const { calculationData, isDetailed } = body;

  if (!calculationData) {
    return NextResponse.json({ error: "計算データが含まれていません。" }, { status: 400 });
  }

  const model = isDetailed
    ? "claude-sonnet-4-5-20250929"
    : "claude-haiku-4-5-20251001";

  const prompt = isDetailed
    ? `以下の労働時間・残業代計算結果について詳しく（最大400文字程度で）説明してください。割増賃金の仕組み、法的な背景、計算の根拠なども含めて解説してください。\n\n${calculationData}`
    : `以下の労働時間・残業代計算結果について簡潔に説明してください。ポイントを絞って分かりやすく解説してください。\n\n${calculationData}`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 700,
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Anthropic API error:", response.status, errText);
      return NextResponse.json(
        { error: `AI APIエラー: ${response.status}` },
        { status: 502 }
      );
    }

    const data = await response.json();
    const explanation =
      data.content?.[0]?.text ?? "解説を取得できませんでした。";

    return NextResponse.json({ explanation });
  } catch (err) {
    console.error("Fetch error:", err);
    return NextResponse.json(
      { error: "AI APIへの接続に失敗しました。" },
      { status: 503 }
    );
  }
}
