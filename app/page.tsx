import { Suspense } from "react";
import Calculator from "@/components/Calculator";

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            残業代計算ツール
          </h1>
          <p className="text-gray-600">
            労働時間・残業代を簡単に計算。時間外・深夜・休日の割増賃金を自動算出します。
          </p>
        </div>
        <Suspense fallback={<div className="text-center text-gray-500">読み込み中...</div>}>
          <Calculator />
        </Suspense>
      </div>
    </main>
  );
}
