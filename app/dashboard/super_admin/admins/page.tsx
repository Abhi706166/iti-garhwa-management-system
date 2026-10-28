
"use client";

import {
  useState,
  useEffect,
  useCallback,
  type ChangeEvent,
} from "react";

import { Plus } from "lucide-react";
import { supabase } from "@/lib/supabase";

// ======================================
// TYPES
// ======================================

type Admin = {
  id: string;
  full_name: string | null;
  username: string;
  email: string;
  role: string;
  created_at: string;
  auth_user_id: string | null;
};

type AdminForm = {
  full_name: string;
  username: string;
  email: string;
};

const emptyForm: AdminForm = {
  full_name: "",
  username: "",
  email: "",
};

export default function AdminsPage() {
  const [admins, setAdmins] = useState<Admin[]>([]);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");

  const [showModal, setShowModal] = useState(false);

  const [formData, setFormData] =
    useState<AdminForm>(emptyForm);

  // ======================================
  // GET SUPABASE AUTH ACCESS TOKEN
  // ======================================

  const getAccessToken = async () => {
    const { data, error } =
      await supabase.auth.getSession();

    if (error || !data.session?.access_token) {
      throw new Error(
        "Your login session has expired. Please log in again."
      );
    }

    return data.session.access_token;
  };

  // ======================================
  // FETCH ADMINISTRATORS THROUGH API
  // ======================================

  const fetchAdmins = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const { data, error } =
        await supabase.auth.getSession();

      if (error || !data.session?.access_token) {
        throw new Error(
          "Your login session has expired. Please log in again."
        );
      }

      const response = await fetch("/api/admins", {
        method: "GET",

        headers: {
          Authorization:
            `Bearer ${data.session.access_token}`,
        },

        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to load administrators."
        );
      }

      setAdmins(result.admins ?? []);

    } catch (error) {
      console.error("Fetch admins error:", error);

      setAdmins([]);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load administrators."
      );

    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAdmins();
  }, [fetchAdmins]);

  // ======================================
  // HANDLE FORM INPUTS
  // ======================================

  const handleChange = (
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ======================================
  // ADD ADMIN THROUGH PROTECTED API
  // ======================================

  const handleAddAdmin = async () => {
    if (saving) return;

    if (
      !formData.full_name.trim() ||
      !formData.username.trim() ||
      !formData.email.trim()
    ) {
      alert("Please fill all required fields.");
      return;
    }

    setSaving(true);

    try {
      // Get the signed-in Super Admin token
      const accessToken = await getAccessToken();

      // Send the details to the protected API
      const response = await fetch("/api/admins", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },

        body: JSON.stringify({
          full_name: formData.full_name.trim(),
          username: formData.username.trim(),
          email: formData.email.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to invite administrator."
        );
      }

      alert(
        "Admin invitation sent successfully!\n\n" +
        "The new administrator should open their " +
        "invitation email and set their password."
      );

      // Reset form after successful invitation
      setFormData({
        full_name: "",
        username: "",
        email: "",
      });

      setShowModal(false);

      // Refresh administrator list
      await fetchAdmins();

    } catch (error) {
      console.error("Add admin error:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );

    } finally {
      setSaving(false);
    }
  };

  // ======================================
  // PAGE DESIGN
  // ======================================

  return (
    <div>

      {/* HEADER */}
      <div className="flex justify-between items-center mb-8">

        <div>
          <h1 className="text-4xl font-bold text-gray-800">
            Admin Management
          </h1>

          <p className="text-gray-500 mt-2">
            Manage all administrators
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl flex items-center gap-2 shadow-lg"
        >
          <Plus size={20} />
          Add Admin
        </button>

      </div>

      {/* ERROR MESSAGE */}
      {errorMessage && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
        >
          {errorMessage}
        </div>
      )}

      {/* ADMIN TABLE */}
      <div className="bg-white rounded-3xl shadow-xl overflow-hidden">

        <div className="overflow-x-auto">

          <table className="w-full min-w-[620px]">

            <thead className="bg-blue-900 text-white">
              <tr>

                <th className="p-5 text-left">
                  Name
                </th>

                <th className="p-5 text-left">
                  Username
                </th>

                <th className="p-5 text-left">
                  Email
                </th>

                <th className="p-5 text-left">
                  Role
                </th>

              </tr>
            </thead>

            <tbody>
              {loading ? (

                <tr>
                  <td
                    colSpan={4}
                    className="text-center p-8"
                  >
                    Loading administrators...
                  </td>
                </tr>

              ) : admins.length === 0 ? (

                <tr>
                  <td
                    colSpan={4}
                    className="text-center p-8 text-gray-500"
                  >
                    {errorMessage
                      ? "Unable to load administrator records."
                      : "No Admins Found"}
                  </td>
                </tr>

              ) : (

                admins.map((admin) => (
                  <tr
                    key={admin.id}
                    className="border-b hover:bg-gray-50"
                  >

                    <td className="p-5">
                      {admin.full_name || "—"}
                    </td>

                    <td className="p-5">
                      {admin.username}
                    </td>

                    <td className="p-5">
                      {admin.email}
                    </td>

                    <td className="p-5">
                      <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm">
                        {admin.role}
                      </span>
                    </td>

                  </tr>
                ))

              )}
            </tbody>

          </table>
        </div>
      </div>

      {/* ADD ADMIN MODAL */}
      {showModal && (

        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4">

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="addAdminTitle"
            className="bg-white rounded-3xl p-8 w-full max-w-[500px] shadow-2xl"
          >

            <h2
              id="addAdminTitle"
              className="text-3xl font-bold mb-3"
            >
              Add Admin
            </h2>

            <p className="text-gray-500 text-sm mb-6">
              Enter the administrator details.
              An invitation will be sent to their email.
              They will create their own password.
            </p>

            <div className="space-y-4">

              <input
                type="text"
                name="full_name"
                placeholder="Full Name"
                aria-label="Full Name"
                value={formData.full_name}
                onChange={handleChange}
                className="w-full border p-4 rounded-xl"
              />

              <input
                type="text"
                name="username"
                placeholder="Username / Admin ID"
                aria-label="Username / Admin ID"
                value={formData.username}
                onChange={handleChange}
                className="w-full border p-4 rounded-xl"
              />

              <input
                type="email"
                name="email"
                placeholder="Email"
                aria-label="Email"
                value={formData.email}
                onChange={handleChange}
                className="w-full border p-4 rounded-xl"
              />

            </div>

            <div className="flex justify-end gap-4 mt-6">

              <button
                type="button"
                onClick={() => setShowModal(false)}
                disabled={saving}
                className="px-5 py-3 rounded-xl bg-gray-300 text-gray-900 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleAddAdmin()}
                disabled={saving}
                className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
              >
                {saving
                  ? "Sending Invitation..."
                  : "Save Admin"}
              </button>

            </div>

          </div>
        </div>

      )}
    </div>
  );
}
