// Uxlab qolmasligi uchun tashqi pinger (masalan cron-job.org) shu manzilga murojaat qiladi.
// Javob kichik, shuning uchun “output too large” xatosi chiqmaydi.
export function GET() {
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
