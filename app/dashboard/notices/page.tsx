"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Notice = {
  id: number;
  title: string;
  file_url: string;
  publish_date: string;
};

export default function NoticePage() {
  const [title, setTitle] =
    useState("");

  const [publishDate,
    setPublishDate] =
    useState("");

  const [file,
    setFile] =
    useState<File | null>(
      null
    );

    

  const [notices,
    setNotices] =
    useState<Notice[]>([]);

  useEffect(() => {
    fetchNotices();
  }, []);

  async function fetchNotices() {

    const { data, error } =
      await supabase
        .from("notices")
        .select("*")
        .order(
          "created_at",
          {
            ascending: false,
          }
        );

    if (error) {
      console.log(error);
      return;
    }

    setNotices(
      data || []
    );
  }

  async function uploadNotice() {

    if (!title.trim()) {
      alert(
        "Please enter notice title"
      );
      return;
    }

    if (!file) {
      alert(
        "Please select file"
      );
      return;
    }

    const allowedFiles = [
      "application/pdf",
      "image/jpeg",
      "image/jpg",
      "image/png",
    ];

    if (
      !allowedFiles.includes(
        file.type
      )
    ) {
      alert(
        "Only PDF, JPG, JPEG, PNG allowed"
      );
      return;
    }

    const fileName =
      `${Date.now()}-${file.name}`;

    const {
      error: uploadError,
    } =
      await supabase
        .storage
        .from(
          "notice-files"
        )
        .upload(
          fileName,
          file
        );

    if (uploadError) {
      console.log(
        uploadError
      );

      alert(
        "Upload failed"
      );

      return;
    }

    const { data } =
      supabase.storage
        .from(
          "notice-files"
        )
        .getPublicUrl(
          fileName
        );

    const fileUrl =
      data.publicUrl;

    const { error } =
      await supabase
        .from(
          "notices"
        )
        .insert([
          {
            title,
            file_url:
              fileUrl,
            publish_date:
              publishDate,
          },
        ]);

    if (error) {
      console.log(error);
      alert(
        "Database insert failed"
      );
      return;
    }

    alert(
      "Notice uploaded successfully"
    );

    setTitle("");
    setPublishDate("");
    setFile(null);

    fetchNotices();
  }

  async function deleteNotice(
    id: number
  ) {

    const confirmDelete =
      confirm(
        "Delete this notice?"
      );

    if (!confirmDelete)
      return;

    const { error } =
      await supabase
        .from(
          "notices"
        )
        .delete()
        .eq(
          "id",
          id
        );

    if (error) {
      console.log(error);
      return;
    }

    fetchNotices();
  }

  return (
    <div className="p-8">

      <h1 className="text-3xl font-bold mb-6">
        Notice Management
      </h1>

      <div className="bg-white shadow rounded-xl p-6 mb-8">

        <input
          type="text"
          placeholder="Notice Title"
          value={title}
          onChange={(e) =>
            setTitle(
              e.target.value
            )
          }
          className="w-full border p-3 rounded mb-4"
        />

        <input
          type="date"
          value={publishDate}
          onChange={(e) =>
            setPublishDate(
              e.target.value
            )
          }
          className="w-full border p-3 rounded mb-4"
        />

        <input
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) =>
            setFile(
              e.target.files?.[0] ||
                null
            )
          }
          className="mb-4"
        />

        <button
          onClick={
            uploadNotice
          }
          className="bg-blue-900 text-white px-6 py-3 rounded-lg"
        >
          Upload Notice
        </button>

      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">

        <table className="w-full">

          <thead className="bg-blue-900 text-white">

            <tr>
              <th className="p-4">
                S.No
              </th>

              <th className="p-4">
                Title
              </th>

              <th className="p-4">
                Date
              </th>

              <th className="p-4">
                Action
              </th>
            </tr>

          </thead>

          <tbody>

            {notices.map(
              (
                notice,
                index
              ) => (
                <tr
                  key={
                    notice.id
                  }
                  className="border-b"
                >

                  <td className="p-4">
                    {index + 1}
                  </td>

                  <td className="p-4">
                    {
                      notice.title
                    }
                  </td>

                  <td className="p-4">
                    {
                      notice.publish_date
                    }
                  </td>

                  <td className="p-4">

                    <button
                      onClick={() =>
                        deleteNotice(
                          notice.id
                        )
                      }
                      className="bg-red-500 text-white px-4 py-2 rounded"
                    >
                      Delete
                    </button>

                  </td>
                </tr>
              )
            )}

          </tbody>
        </table>

      </div>

    </div>
  );
}

