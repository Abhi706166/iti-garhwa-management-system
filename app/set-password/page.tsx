
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function SetPasswordPage() {
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      const { data, error } =
        await supabase.auth.getUser();

      if (!active) return;

      setAuthorized(!error && !!data.user);
      setEmail(data.user?.email ?? "");
      setChecking(false);
    }

    const { data: listener } =
      supabase.auth.onAuthStateChange(
        (_event, session) => {
          if (!active) return;

          if (session?.user) {
            setAuthorized(true);
            setEmail(session.user.email ?? "");
            setChecking(false);
          }
        }
      );

    void checkSession();

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function handleSetPassword(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setMessage("");

    if (password.length < 12) {
      setMessage(
        "Password must contain at least 12 characters."
      );
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setSaving(true);

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        setMessage(
          "Your invitation session has expired. Request a new invitation."
        );
        setAuthorized(false);
        return;
      }

      const { error } =
        await supabase.auth.updateUser({
          password,
        });

      if (error) {
        setMessage(error.message);
        return;
      }

      setSuccess(true);
      setMessage(
        "Your password has been created successfully."
      );
      setPassword("");
      setConfirmPassword("");

      // Let the administrator sign in normally afterward.
      await supabase.auth.signOut();

    } catch (error) {
      console.error("Password setup error:", error);

      setMessage(
        "Unable to set password. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center px-4 py-10">

      <div
        className="bg-white p-8 rounded-2xl shadow-xl w-full"
        style={{ maxWidth: "440px" }}
      >
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-blue-900">
            Set Admin Password
          </h1>

          <p className="text-gray-500 mt-3">
            Government ITI Garhwa Management System
          </p>
        </div>

        {checking ? (
          <p className="text-center text-gray-600">
            Verifying invitation...
          </p>

        ) : success ? (
          <div className="text-center">
            <p
              role="status"
              className="text-green-700 font-semibold mb-5"
            >
              {message}
            </p>

            <Link
              href="/login"
              className="inline-block bg-blue-900 text-white px-6 py-3 rounded-lg"
            >
              Go to Login
            </Link>
          </div>

        ) : !authorized ? (
          <div className="text-center">
            <p className="text-red-600 mb-4">
              No valid authenticated invitation session
              was found. Open your invitation email
              link again.
            </p>

            <Link
              href="/login"
              className="text-blue-900 font-semibold"
            >
              Return to Login
            </Link>
          </div>

        ) : (
          <form
            onSubmit={handleSetPassword}
            className="space-y-5"
          >
            <div>
              <label className="block text-sm font-semibold mb-2">
                Administrator Email
              </label>

              <input
                type="email"
                value={email}
                readOnly
                className="w-full border p-3 rounded-lg bg-gray-100 text-gray-600"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                New Password
              </label>

              <input
                type="password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                autoComplete="new-password"
                minLength={12}
                required
                className="w-full border p-3 rounded-lg"
                placeholder="At least 12 characters"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Confirm Password
              </label>

              <input
                type="password"
                value={confirmPassword}
                onChange={(e) =>
                  setConfirmPassword(e.target.value)
                }
                autoComplete="new-password"
                minLength={12}
                required
                className="w-full border p-3 rounded-lg"
                placeholder="Confirm your password"
              />
            </div>

            {message && (
              <p
                role="alert"
                className="text-red-600 text-sm"
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-blue-900 text-white py-3 rounded-lg hover:bg-blue-800 disabled:opacity-60"
            >
              {saving
                ? "Saving Password..."
                : "Set Password"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
