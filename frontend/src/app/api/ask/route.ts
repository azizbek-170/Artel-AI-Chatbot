import { askBackend, questionSchema } from "@/features/chat/ask-backend";
import { createRateLimiter } from "@/features/chat/rate-limit";

const HEADERS = { "Cache-Control": "no-store" };
const retryAfter = createRateLimiter(Number(process.env.RATE_LIMIT_PER_IP) || 15);

export async function POST(request: Request) {
  const contentType = request.headers
    .get("content-type")
    ?.split(";")[0]
    ?.trim()
    .toLowerCase();
  if (contentType !== "application/json") {
    return Response.json(
      { error: "invalid_content_type" },
      { status: 415, headers: HEADERS },
    );
  }

  const data: unknown = await request.json().catch(() => null);
  const question = questionSchema.safeParse(data);
  if (!question.success) {
    return Response.json(
      { error: "invalid_question" },
      { status: 422, headers: HEADERS },
    );
  }

  // Oxirgi qiymatni ishonchli reverse proxy qo‘shadi; proxy’siz bu sarlavhani soxtalashtirish
  // mumkin, shuning uchun backend’da umumiy limit ham bor.
  const ip = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
  const wait = retryAfter(ip);
  if (wait) {
    return Response.json(
      { error: "too_many_requests" },
      { status: 429, headers: { ...HEADERS, "Retry-After": String(wait) } },
    );
  }

  const result = await askBackend(question.data.question, question.data.history, request.signal);
  if (!result.ok) {
    return Response.json(
      { error: "answer_unavailable" },
      { status: result.status, headers: HEADERS },
    );
  }

  return new Response(result.body, {
    headers: { ...HEADERS, "Content-Type": "application/x-ndjson", "X-Accel-Buffering": "no" },
  });
}
