import { admin } from "../../../../lib/admin";
import { requireStaff } from "../../../../lib/auth";

export async function GET() {
  await requireStaff();
  const { data } = await admin.from("notes").select("*");
  return Response.json(data);
}
