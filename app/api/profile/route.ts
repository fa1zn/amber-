import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  const wallet = request.nextUrl.searchParams.get("wallet");

  if (!wallet) {
    return NextResponse.json(
      { success: false, error: "Missing wallet address" },
      { status: 400 }
    );
  }

  try {
    const { data: profile, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("wallet_address", wallet.toLowerCase())
      .single();

    if (error && error.code !== "PGRST116") {
      console.error("Error fetching profile:", error);
      return NextResponse.json(
        { success: false, error: "Failed to fetch profile" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      profile: profile || null,
    });
  } catch (err) {
    console.error("Profile fetch error:", err);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { wallet, displayName, email, dateOfBirth, location, bio } = body;

    if (!wallet) {
      return NextResponse.json(
        { success: false, error: "Missing wallet address" },
        { status: 400 }
      );
    }

    const profileData = {
      wallet_address: wallet.toLowerCase(),
      display_name: displayName || null,
      email: email || null,
      date_of_birth: dateOfBirth || null,
      location: location || null,
      bio: bio || null,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("user_profiles")
      .upsert(profileData, {
        onConflict: "wallet_address",
      })
      .select()
      .single();

    if (error) {
      console.error("Error saving profile:", error);
      return NextResponse.json(
        { success: false, error: "Failed to save profile" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      profile: data,
    });
  } catch (err) {
    console.error("Profile save error:", err);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
