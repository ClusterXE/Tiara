import { db } from "@/db";
import { saves } from "@/db/schema";
import { and, eq, lt, desc } from "drizzle-orm";
import { fromSave, toSave } from "@/game/migrate";
import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
async function handle(r: NextRequest) {
  try {
    const owner =
      z.uuid().safeParse(r.cookies.get("tiara")?.value).data ??
      crypto.randomUUID();
    let result: unknown = [];
    if (r.method === "POST") {
      if (
        !r.headers.get("content-type")?.startsWith("application/json") ||
        Number(r.headers.get("content-length")) > 32768
      )
        return new Response(null, { status: 400 });
      const data = toSave(fromSave(JSON.parse(await r.text())));
      const stamp = data.date;
      await db
        .insert(saves)
        .values({ owner, id: data.id, data, stamp })
        .onConflictDoUpdate({
          target: saves.id,
          set: { data, stamp },
          setWhere: and(eq(saves.owner, owner), lt(saves.stamp, stamp)),
        });
    } else
      result = (
        await db
          .select()
          .from(saves)
          .where(eq(saves.owner, owner))
          .orderBy(desc(saves.stamp))
          .limit(20)
      ).map((s) => s.data);
    const res = NextResponse.json(result);
    res.cookies.set("tiara", owner, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 31536000,
      path: "/",
    });
    return res;
  } catch (error) {
    console.error("[saves]", error);
    return new Response(null, {
      status:
        error instanceof z.ZodError || error instanceof SyntaxError ? 400 : 503,
    });
  }
}
export { handle as GET, handle as POST };
