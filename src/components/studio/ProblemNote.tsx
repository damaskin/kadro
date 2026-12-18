import type { ApiProblem } from "@/lib/api/contract";

/** Ответ бэкенда как есть — его можно выделить, скопировать и переслать разработчикам API. */
export function ApiSaid({ problem }: { problem: ApiProblem | null | undefined }) {
  if (!problem?.backend) return null;
  return <code className="api-said">Ответ API: {problem.backend}</code>;
}
