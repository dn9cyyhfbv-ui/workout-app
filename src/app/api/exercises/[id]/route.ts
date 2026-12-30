import { json, requireOwner } from "@/lib/auth";
import { exerciseHistory } from "@/lib/store";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireOwner(request);
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  if (!/^[a-z0-9-]{1,80}$/i.test(id)) return json({ error: "Unknown exercise." }, 400);
  const history = await exerciseHistory(auth.owner, id);
  if (!history) return json({ error: "Exercise not found." }, 404);
  return json(history);
}
