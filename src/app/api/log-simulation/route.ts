import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { room_volume, occupants, activity, ventilation, co2_rate, steady_state, assessment, simulation_started } = body;

  const username = user.user_metadata?.username || "unknown";

  const { error } = await supabase.from("simulations").insert({
    user_id: user.id,
    username,
    room_volume,
    occupants,
    activity,
    ventilation,
    co2_rate,
    steady_state,
    assessment,
    simulation_started: simulation_started || 0,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
