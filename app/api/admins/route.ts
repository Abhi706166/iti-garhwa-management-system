
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Server-only Supabase client.
// Never expose SUPABASE_SECRET_KEY to browser code.
function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secret) {
    throw new Error("Supabase server configuration is missing");
  }

  return createClient(url, secret, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

// Verify the actual Supabase Auth user and role.
async function verifySuperAdmin(
  request: NextRequest,
  adminClient: ReturnType<typeof getAdminClient>
) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return false;
  }

  const accessToken = authorization.slice(7).trim();

  if (!accessToken) {
    return false;
  }

  // Validate the user with Supabase Auth.
  const { data: authData, error: authError } =
    await adminClient.auth.getUser(accessToken);

  if (authError || !authData.user) {
    return false;
  }

  // Check the protected database role.
  const { data: admin, error: roleError } =
    await adminClient
      .from("admin_users")
      .select("id, role")
      .eq("auth_user_id", authData.user.id)
      .eq("role", "super_admin")
      .maybeSingle();

  return !roleError && !!admin;
}

function json(
  body: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

// ========================================
// GET - Fetch administrator list
// ========================================

export async function GET(request: NextRequest) {
  try {
    const adminClient = getAdminClient();

    const authorized = await verifySuperAdmin(
      request,
      adminClient
    );

    if (!authorized) {
      return json(
        { error: "Super Admin access required." },
        403
      );
    }

    const { data, error } = await adminClient
      .from("admin_users")
      .select(
        "id, full_name, username, email, role, created_at, auth_user_id"
      )
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Admin list error:", error.message);

      return json(
        { error: "Unable to load administrators." },
        500
      );
    }

    return json({ admins: data ?? [] });
  } catch (error) {
    console.error("Admin GET error:", error);

    return json(
      { error: "Server error." },
      500
    );
  }
}

// ========================================
// POST - Invite a new administrator
// ========================================

export async function POST(request: NextRequest) {
  try {
    const adminClient = getAdminClient();

    const authorized = await verifySuperAdmin(
      request,
      adminClient
    );

    if (!authorized) {
      return json(
        { error: "Super Admin access required." },
        403
      );
    }

    const body = await request.json();

    const full_name =
      typeof body.full_name === "string"
        ? body.full_name.trim()
        : "";

    const username =
      typeof body.username === "string"
        ? body.username.trim()
        : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    if (!full_name || !username || !email) {
      return json(
        { error: "Full name, username and email are required." },
        400
      );
    }

    if (
      full_name.length > 150 ||
      username.length > 80 ||
      email.length > 254
    ) {
      return json(
        { error: "One or more fields are too long." },
        400
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json(
        { error: "Enter a valid email address." },
        400
      );
    }

    // Check existing profiles before sending an invitation.
    const { data: existingAdmins, error: checkError } =
      await adminClient
        .from("admin_users")
        .select("username, email");

    if (checkError) {
      return json(
        { error: "Unable to verify administrator details." },
        500
      );
    }

    const duplicate = (existingAdmins ?? []).some(
      (admin) =>
        admin.email?.toLowerCase() === email ||
        admin.username?.toLowerCase() ===
          username.toLowerCase()
    );

    if (duplicate) {
      return json(
        {
          error:
            "Email or username already exists. Existing administrators must be migrated separately.",
        },
        409
      );
    }

    const appBaseUrl =
      process.env.APP_BASE_URL?.replace(/\/+$/, "");

    if (!appBaseUrl) {
      return json(
        { error: "APP_BASE_URL is not configured." },
        500
      );
    }

    // Invite the new Admin using Supabase Auth.
    // They will set their own password.
    const { data: inviteData, error: inviteError } =
      await adminClient.auth.admin.inviteUserByEmail(
        email,
        {
          redirectTo: `${appBaseUrl}/set-password`,
          data: { full_name },
        }
      );

    if (inviteError || !inviteData.user) {
      console.error(
        "Admin invitation failed:",
        inviteError?.message
      );

      return json(
        {
          error:
            "Invitation failed. The email may already have a Supabase Auth account, or email delivery may be unavailable.",
        },
        400
      );
    }

    const invitedUserId = inviteData.user.id;

    // Legacy admin_users.password is NOT NULL.
    // Store an unusable random password hash.
    // Actual login passwords are managed by Supabase Auth.
    const randomPassword = randomBytes(32).toString("hex");
    const legacyPasswordHash = await bcrypt.hash(
      randomPassword,
      12
    );

    const { error: insertError } = await adminClient
      .from("admin_users")
      .insert({
        full_name,
        username,
        email,
        password: legacyPasswordHash,
        role: "admin",
        auth_user_id: invitedUserId,
      });

    if (insertError) {
      console.error(
        "Admin profile creation failed:",
        insertError.message
      );

      // The invitation created a new Auth identity.
      // Clean it up if profile creation failed.
      const { error: cleanupError } =
        await adminClient.auth.admin.deleteUser(
          invitedUserId
        );

      if (cleanupError) {
        console.error(
          "Auth cleanup failed:",
          cleanupError.message
        );
      }

      return json(
        {
          error: cleanupError
            ? "Admin profile creation failed. Check server logs and Supabase Auth before retrying."
            : "Admin profile creation failed. The invitation was rolled back.",
        },
        500
      );
    }

    return json(
      {
        success: true,
        message:
          "Admin invited successfully. They must accept the email invitation and set their password.",
      },
      201
    );
  } catch (error) {
    console.error("Admin POST error:", error);

    return json(
      { error: "Server error." },
      500
    );
  }
}
