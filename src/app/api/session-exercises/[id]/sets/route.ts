import { json, refuseCrossSite, requireOwner } from "@/lib/auth";
import { addSet } from "@/lib/store";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const auth = await requireOwner(request);
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  try {
    return json(await addSet(auth.owner, id));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not add a set." }, 400);
  }
}
