
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type AdminProfile = {
  id: string;
  username: string;
  email: string;
  full_name: string | null;
  role: "admin" | "super_admin";
};

type Notification = {
  message: string;
  type: "error" | "success";
};

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [notification, setNotification] =
    useState<Notification | null>(null);

  const notificationTimer =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clear notification timer when leaving this page
  useEffect(() => {
    return () => {
      if (notificationTimer.current) {
        clearTimeout(notificationTimer.current);
      }
    };
  }, []);

  // Professional popup notification
  const showNotification = (
    message: string,
    type: "error" | "success" = "error"
  ) => {
    if (notificationTimer.current) {
      clearTimeout(notificationTimer.current);
    }

    setNotification({ message, type });

    notificationTimer.current = setTimeout(() => {
      setNotification(null);
      notificationTimer.current = null;
    }, 4500);
  };

  const handleLogin = async () => {
    if (loading) return;

    // Validate individual fields
    if (!email.trim()) {
      showNotification("Please enter your email address.");
      return;
    }

    if (!username.trim()) {
      showNotification("Please enter your Admin ID / Username.");
      return;
    }

    if (!password) {
      showNotification("Please enter your password.");
      return;
    }

    setLoading(true);
    setNotification(null);

    try {
      sessionStorage.removeItem("adminSession");

      // 1. Authenticate with Supabase Auth
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (authError || !authData.user) {
        if (authError?.status === 429) {
          showNotification(
            "Too many login attempts. Please try again later."
          );
        } else {
          showNotification(
            "Incorrect email or password."
          );
        }
        return;
      }

      // 2. Retrieve the verified administrator profile
      const { data, error: profileError } =
        await supabase
          .rpc("get_my_admin_profile")
          .maybeSingle();

      const profile = data as AdminProfile | null;

      if (profileError || !profile) {
        await supabase.auth.signOut();

        showNotification(
          "Administrator access denied. Contact your Super Admin."
        );
        return;
      }

      // 3. Check the Admin ID / Username
      const correctUsername =
        profile.username.trim().toLowerCase() ===
        username.trim().toLowerCase();

      if (!correctUsername) {
        await supabase.auth.signOut();

        showNotification(
          "Incorrect Admin ID / Username."
        );
        return;
      }

      // 4. Confirm email matches authorized profile
      const correctEmail =
        profile.email.trim().toLowerCase() ===
        (authData.user.email || "").trim().toLowerCase();

      if (!correctEmail) {
        await supabase.auth.signOut();

        showNotification(
          "Administrator account information does not match."
        );
        return;
      }

      // 5. Confirm role
      if (
        profile.role !== "super_admin" &&
        profile.role !== "admin"
      ) {
        await supabase.auth.signOut();

        showNotification(
          "Administrator access denied."
        );
        return;
      }

      // 6. Existing dashboard display compatibility only.
      // Supabase Auth is the real authentication session.
      // Never trust sessionStorage for access control.
      sessionStorage.setItem(
        "adminSession",
        JSON.stringify({
          id: profile.id,
          username: profile.username,
          full_name: profile.full_name,
          email: profile.email,
          role: profile.role,
          loginTime: Date.now(),
        })
      );

      // 7. Redirect according to verified role
      if (profile.role === "super_admin") {
        router.replace("/dashboard/super_admin");
      } else {
        router.replace("/dashboard");
      }

    } catch (error) {
      console.error("Login error:", error);

      await supabase.auth.signOut().catch(() => {});
      sessionStorage.removeItem("adminSession");

      showNotification(
        "Something went wrong. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">

      {/* POPUP NOTIFICATION */}
      {notification && (
        <div
          role="alert"
          className={`
            fixed top-5 right-5 left-5 sm:left-auto
            z-50 sm:w-[380px] max-w-[calc(100vw-40px)]
            rounded-xl border-l-4 p-4
            shadow-2xl flex items-start gap-3
            animate-in fade-in
            ${
              notification.type === "error"
                ? "bg-white border-red-500 text-red-700"
                : "bg-white border-green-500 text-green-700"
            }
          `}
        >
          <span className="text-xl font-bold">
            {notification.type === "error" ? "⚠" : "✓"}
          </span>

          <div className="flex-1">
            <p className="font-semibold">
              {notification.type === "error"
                ? "Login Failed"
                : "Success"}
            </p>

            <p className="mt-1 text-sm">
              {notification.message}
            </p>
          </div>

          <button
            type="button"
            aria-label="Close notification"
            onClick={() => setNotification(null)}
            className="text-gray-500 hover:text-black text-xl"
          >
            ×
          </button>
        </div>
      )}

      {/* EXISTING LOGIN FORM */}
      <div
        className="bg-white p-8 rounded-2xl shadow-xl"
        style={{
          width: "100%",
          maxWidth: "400px",
          margin: "0 auto",
          boxSizing: "border-box",
        }}
      >

        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-blue-900">
            Login
          </h1>

          <p className="text-gray-500 mt-2">
            Login to access dashboard
          </p>
        </div>

        <form
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void handleLogin();
          }}
        >

          <input
            type="email"
            placeholder="Email"
            aria-label="Email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border p-3 rounded-lg outline-none focus:ring-2 focus:ring-blue-600"
          />

          <input
            type="text"
            placeholder="Admin ID / Username"
            aria-label="Admin ID / Username"
            autoComplete="off"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full border p-3 rounded-lg outline-none focus:ring-2 focus:ring-blue-600"
          />

          <input
            type="password"
            placeholder="Password"
            aria-label="Password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border p-3 rounded-lg outline-none focus:ring-2 focus:ring-blue-600"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-900 text-white py-3 rounded-lg hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Logging in..." : "Login"}
          </button>

        </form>
      </div>
    </div>
  );
}
