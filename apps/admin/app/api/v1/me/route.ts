import { NextResponse } from "next/server";
import { serializeUser } from "@iconic/db/serialize";
import { guard } from "../_lib/helpers";

export async function GET(req: Request) {
  const { user, deny } = await guard(req);
  if (!user) return deny;
  return NextResponse.json(serializeUser(user));
}
