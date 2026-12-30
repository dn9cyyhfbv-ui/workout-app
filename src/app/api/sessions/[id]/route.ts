import { json, requireOwner } from "@/lib/auth";
import { getSession } from "@/lib/store";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireOwner(request);
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  const session = await getSession(auth.owner, id);
  if (!session) return json({ error: "Workout not found." }, 404);
  return json(session);
}
