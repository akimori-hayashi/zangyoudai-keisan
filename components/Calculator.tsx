"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";

interface CalculatorInputs {
  baseSalary: number;
  scheduledHours: number;
  actualHours: number;
  nightHours: number;
  holidayHours: number;
  overtimeRate: number;
  nightRate: number;
  holidayRate: number;
}

interface CalculationResult {
  baseHourlyRate: number;
  overtimeHours: number;
  overtimePay: number;
  nightPay: number;
  holidayPay: number;
  totalOvertimePay: number;
  totalPay: number;
}

const DEFAULT_INPUTS: CalculatorInputs = {
  baseSalary: 300000,
  scheduledHours: 160,
  actualHours: 180,
  nightHours: 5,
  holidayHours: 8,
  overtimeRate: 25,
  nightRate: 25,
  holidayRate: 35,
};

function formatNumber(num: number): string {
  return Math.floor(num).toLocaleString("ja-JP");
}

function calculate(inputs: CalculatorInputs): CalculationResult {
  const baseHourlyRate = inputs.baseSalary / inputs.scheduledHours;
  const overtimeHours = Math.max(0, inputs.actualHours - inputs.scheduledHours);
  const overtimePay = baseHourlyRate * (1 + inputs.overtimeRate / 100) * overtimeHours;
  const nightPay = baseHourlyRate * (inputs.nightRate / 100) * inputs.nightHours;
  const holidayPay = baseHourlyRate * (1 + inputs.holidayRate / 100) * inputs.holidayHours;
  const totalOvertimePay = overtimePay + nightPay + holidayPay;
  const totalPay = inputs.baseSalary + totalOvertimePay;

  return {
    baseHourlyRate,
    overtimeHours,
    overtimePay,
    nightPay,
    holidayPay,
    totalOvertimePay,
    totalPay,
  };
}

export default function Calculator() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const getInitialInputs = useCallback((): CalculatorInputs => {
    const get = (key: string, def: number) => {
      const val = searchParams.get(key);
      if (val !== null) {
        const parsed = parseFloat(val);
        if (!isNaN(parsed)) return parsed;
      }
      return def;
    };
    return {
      baseSalary: get("baseSalary", DEFAULT_INPUTS.baseSalary),
      scheduledHours: get("scheduledHours", DEFAULT_INPUTS.scheduledHours),
      actualHours: get("actualHours", DEFAULT_INPUTS.actualHours),
      nightHours: get("nightHours", DEFAULT_INPUTS.nightHours),
      holidayHours: get("holidayHours", DEFAULT_INPUTS.holidayHours),
      overtimeRate: get("overtimeRate", DEFAULT_INPUTS.overtimeRate),
      nightRate: get("nightRate", DEFAULT_INPUTS.nightRate),
      holidayRate: get("holidayRate", DEFAULT_INPUTS.holidayRate),
    };
  }, [searchParams]);

  const [inputs, setInputs] = useState<CalculatorInputs>(getInitialInputs);
  const [result, setResult] = useState<CalculationResult>(() => calculate(getInitialInputs()));
  const [explanation, setExplanation] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    setResult(calculate(inputs));
  }, [inputs]);

  const handleInputChange = (key: keyof CalculatorInputs, value: string) => {
    const parsed = parseFloat(value);
    if (!isNaN(parsed) && parsed >= 0) {
      setInputs((prev) => ({ ...prev, [key]: parsed }));
    } else if (value === "" || value === "-") {
      setInputs((prev) => ({ ...prev, [key]: 0 }));
    }
  };

  const buildShareUrl = (): string => {
    const params = new URLSearchParams();
    params.set("baseSalary", String(inputs.baseSalary));
    params.set("scheduledHours", String(inputs.scheduledHours));
    params.set("actualHours", String(inputs.actualHours));
    params.set("nightHours", String(inputs.nightHours));
    params.set("holidayHours", String(inputs.holidayHours));
    params.set("overtimeRate", String(inputs.overtimeRate));
    params.set("nightRate", String(inputs.nightRate));
    params.set("holidayRate", String(inputs.holidayRate));
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return `${origin}/?${params.toString()}`;
  };

  const handleCopyLink = async () => {
    const url = buildShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      setError("クリップボードへのコピーに失敗しました。");
    }
  };

  const buildCalculationText = (): string => {
    return `【計算条件】
基本給: ${formatNumber(inputs.baseSalary)}円/月
所定労働時間: ${inputs.scheduledHours}時間/月
実労働時間: ${inputs.actualHours}時間/月
深夜労働時間（22時〜5時）: ${inputs.nightHours}時間/月
休日労働時間: ${inputs.holidayHours}時間/月
割増率: 時間外${inputs.overtimeRate}%・深夜${inputs.nightRate}%・休日${inputs.holidayRate}%

【計算結果】
基礎時給: ${formatNumber(result.baseHourlyRate)}円/時
時間外労働時間: ${result.overtimeHours}時間
時間外割増賃金: ${formatNumber(result.overtimePay)}円
深夜割増賃金: ${formatNumber(result.nightPay)}円
休日割増賃金: ${formatNumber(result.holidayPay)}円
残業代合計: ${formatNumber(result.totalOvertimePay)}円
総支給額: ${formatNumber(result.totalPay)}円`;
  };

  const handleExplain = async (isDetailed: boolean) => {
    setIsLoading(true);
    setExplanation("");
    setError("");
    try {
      const response = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          calculationData: buildCalculationText(),
          isDetailed,
        }),
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `APIエラー: ${response.status}`);
      }
      const data = await response.json();
      setExplanation(data.explanation);
    } catch (err) {
      setError(err instanceof Error ? err.message : "解説の取得に失敗しました。");
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass =
    "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";

  return (
    <div className="space-y-6">
      {/* 入力フォーム */}
      <div className="bg-white rounded-2xl shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-5 flex items-center gap-2">
          <span className="inline-block w-1.5 h-6 bg-blue-500 rounded-full"></span>
          入力項目
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* 基本給 */}
          <div>
            <label className={labelClass}>基本給（月給）</label>
            <div className="relative">
              <input
                type="number"
                className={inputClass}
                value={inputs.baseSalary || ""}
                min={0}
                onChange={(e) => handleInputChange("baseSalary", e.target.value)}
              />
              <span className="absolute right-3 top-2 text-sm text-gray-500">円</span>
            </div>
          </div>

          {/* 所定労働時間 */}
          <div>
            <label className={labelClass}>所定労働時間（月間）</label>
            <div className="relative">
              <input
                type="number"
                className={inputClass}
                value={inputs.scheduledHours || ""}
                min={0}
                step={0.5}
                onChange={(e) => handleInputChange("scheduledHours", e.target.value)}
              />
              <span className="absolute right-3 top-2 text-sm text-gray-500">時間</span>
            </div>
          </div>

          {/* 実労働時間 */}
          <div>
            <label className={labelClass}>実労働時間（月間）</label>
            <div className="relative">
              <input
                type="number"
                className={inputClass}
                value={inputs.actualHours || ""}
                min={0}
                step={0.5}
                onChange={(e) => handleInputChange("actualHours", e.target.value)}
              />
              <span className="absolute right-3 top-2 text-sm text-gray-500">時間</span>
            </div>
          </div>

          {/* 深夜労働時間 */}
          <div>
            <label className={labelClass}>深夜労働時間（22時〜5時）</label>
            <div className="relative">
              <input
                type="number"
                className={inputClass}
                value={inputs.nightHours || ""}
                min={0}
                step={0.5}
                onChange={(e) => handleInputChange("nightHours", e.target.value)}
              />
              <span className="absolute right-3 top-2 text-sm text-gray-500">時間</span>
            </div>
          </div>

          {/* 休日労働時間 */}
          <div>
            <label className={labelClass}>休日労働時間</label>
            <div className="relative">
              <input
                type="number"
                className={inputClass}
                value={inputs.holidayHours || ""}
                min={0}
                step={0.5}
                onChange={(e) => handleInputChange("holidayHours", e.target.value)}
              />
              <span className="absolute right-3 top-2 text-sm text-gray-500">時間</span>
            </div>
          </div>
        </div>

        {/* 割増率設定 */}
        <div className="mt-6">
          <h3 className="text-base font-semibold text-gray-700 mb-3">割増率の設定</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>時間外割増率</label>
              <div className="relative">
                <input
                  type="number"
                  className={inputClass}
                  value={inputs.overtimeRate || ""}
                  min={0}
                  max={100}
                  onChange={(e) => handleInputChange("overtimeRate", e.target.value)}
                />
                <span className="absolute right-3 top-2 text-sm text-gray-500">%</span>
              </div>
            </div>
            <div>
              <label className={labelClass}>深夜割増率</label>
              <div className="relative">
                <input
                  type="number"
                  className={inputClass}
                  value={inputs.nightRate || ""}
                  min={0}
                  max={100}
                  onChange={(e) => handleInputChange("nightRate", e.target.value)}
                />
                <span className="absolute right-3 top-2 text-sm text-gray-500">%</span>
              </div>
            </div>
            <div>
              <label className={labelClass}>休日割増率</label>
              <div className="relative">
                <input
                  type="number"
                  className={inputClass}
                  value={inputs.holidayRate || ""}
                  min={0}
                  max={100}
                  onChange={(e) => handleInputChange("holidayRate", e.target.value)}
                />
                <span className="absolute right-3 top-2 text-sm text-gray-500">%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 計算結果 */}
      <div className="bg-white rounded-2xl shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-5 flex items-center gap-2">
          <span className="inline-block w-1.5 h-6 bg-green-500 rounded-full"></span>
          計算結果
        </h2>

        <div className="space-y-3">
          {/* 基礎時給 */}
          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <span className="text-sm text-gray-600">基礎時給</span>
            <span className="font-medium text-gray-800">
              {formatNumber(result.baseHourlyRate)} 円/時
            </span>
          </div>

          {/* 時間外労働時間 */}
          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <span className="text-sm text-gray-600">
              時間外労働時間（実労働 {inputs.actualHours}h − 所定 {inputs.scheduledHours}h）
            </span>
            <span className="font-medium text-gray-800">{result.overtimeHours} 時間</span>
          </div>

          {/* 時間外割増賃金 */}
          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <div>
              <span className="text-sm text-gray-600">時間外割増賃金</span>
              <p className="text-xs text-gray-400 mt-0.5">
                {formatNumber(result.baseHourlyRate)}円 × {1 + inputs.overtimeRate / 100} ×{" "}
                {result.overtimeHours}h
              </p>
            </div>
            <span className="font-medium text-blue-600">
              {formatNumber(result.overtimePay)} 円
            </span>
          </div>

          {/* 深夜割増賃金 */}
          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <div>
              <span className="text-sm text-gray-600">深夜割増賃金</span>
              <p className="text-xs text-gray-400 mt-0.5">
                {formatNumber(result.baseHourlyRate)}円 × {inputs.nightRate / 100} ×{" "}
                {inputs.nightHours}h
              </p>
            </div>
            <span className="font-medium text-purple-600">
              {formatNumber(result.nightPay)} 円
            </span>
          </div>

          {/* 休日割増賃金 */}
          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <div>
              <span className="text-sm text-gray-600">休日割増賃金</span>
              <p className="text-xs text-gray-400 mt-0.5">
                {formatNumber(result.baseHourlyRate)}円 × {1 + inputs.holidayRate / 100} ×{" "}
                {inputs.holidayHours}h
              </p>
            </div>
            <span className="font-medium text-orange-600">
              {formatNumber(result.holidayPay)} 円
            </span>
          </div>

          {/* 残業代合計 */}
          <div className="flex justify-between items-center py-3 bg-yellow-50 rounded-lg px-3">
            <span className="font-semibold text-gray-700">残業代合計</span>
            <span className="text-xl font-bold text-yellow-700">
              {formatNumber(result.totalOvertimePay)} 円
            </span>
          </div>

          {/* 総支給額 */}
          <div className="flex justify-between items-center py-3 bg-green-50 rounded-lg px-3">
            <span className="font-semibold text-gray-700">
              総支給額（基本給 + 残業代）
            </span>
            <span className="text-2xl font-bold text-green-700">
              {formatNumber(result.totalPay)} 円
            </span>
          </div>
        </div>
      </div>

      {/* AI解説・URLシェア */}
      <div className="bg-white rounded-2xl shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-5 flex items-center gap-2">
          <span className="inline-block w-1.5 h-6 bg-purple-500 rounded-full"></span>
          AI解説 / 共有
        </h2>

        <div className="flex flex-wrap gap-3 mb-4">
          <button
            onClick={() => handleExplain(false)}
            disabled={isLoading}
            className="px-5 py-2.5 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white text-sm font-medium rounded-lg transition-colors"
          >
            {isLoading ? "解説中..." : "簡単に解説"}
          </button>
          <button
            onClick={() => handleExplain(true)}
            disabled={isLoading}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-sm font-medium rounded-lg transition-colors"
          >
            {isLoading ? "解説中..." : "詳しく解説"}
          </button>
          <button
            onClick={handleCopyLink}
            className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
          >
            {isCopied ? (
              <>
                <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-green-700">コピー済み</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                リンクをコピー
              </>
            )}
          </button>
        </div>

        {/* ローディング */}
        {isLoading && (
          <div className="flex items-center gap-3 py-4 text-gray-500">
            <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            AI が解説を生成しています...
          </div>
        )}

        {/* エラー表示 */}
        {error && (
          <div className="mt-3 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        {/* AI解説表示 */}
        {explanation && !isLoading && (
          <div className="mt-3 p-4 bg-indigo-50 border border-indigo-200 rounded-lg">
            <p className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">{explanation}</p>
          </div>
        )}
      </div>

      {/* 法律メモ */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-sm text-amber-800">
        <p className="font-semibold mb-1">注意事項</p>
        <ul className="list-disc list-inside space-y-1 text-xs text-amber-700">
          <li>本ツールの計算結果はあくまでも参考値です。実際の賃金計算は労働契約・就業規則に従ってください。</li>
          <li>時間外労働の割増率は法定最低25%です（月60時間超は50%）。</li>
          <li>深夜割増（22時〜5時）は25%以上が義務付けられています。</li>
          <li>法定休日（週1日）の労働は35%以上の割増が必要です。</li>
        </ul>
      </div>
    </div>
  );
}
