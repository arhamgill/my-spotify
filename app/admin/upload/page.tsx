"use client";

import { createSong, createBulkSongs } from "@/lib/actions/song.actions";
import { useState, useRef } from "react";

type UploadMode = "single" | "bulk";

interface FileWithMetadata {
  file: File;
  id: string;
  status: "pending" | "uploading" | "success" | "error";
  result?: any;
  image?: File;
  metadata?: {
    name?: string;
    artist?: string;
    releaseYear?: number;
  };
}

export default function UploadPage() {
  const [mode, setMode] = useState<UploadMode>("single");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  // Bulk upload states
  const [bulkFiles, setBulkFiles] = useState<FileWithMetadata[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Single upload handler
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    const formElement = e.currentTarget;

    try {
      const formData = new FormData(formElement);
      const response = await createSong(formData);
      setResult(response);

      if (response.success && formElement) {
        formElement.reset();
      }
    } catch (error: any) {
      console.error("Upload error:", error);
      setResult({
        success: false,
        message: "Upload failed",
        error: error.message || "Unknown error occurred",
      });
    } finally {
      setLoading(false);
    }
  }

  // Bulk upload handlers
  function handleDrag(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = Array.from(e.dataTransfer.files).filter((file) =>
      file.type.startsWith("audio/")
    );
    addFiles(files);
  }

  function handleBulkFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      addFiles(files);
    }
  }

  function addFiles(files: File[]) {
    const newFiles: FileWithMetadata[] = files.map((file) => ({
      file,
      id: `${file.name}-${Date.now()}-${Math.random()}`,
      status: "pending" as const,
      metadata: extractMetadataFromFilename(file.name),
    }));
    setBulkFiles((prev) => [...prev, ...newFiles]);
  }

  function extractMetadataFromFilename(filename: string): {
    name?: string;
    artist?: string;
  } {
    // Remove extension
    const nameWithoutExt = filename.replace(/\.[^/.]+$/, "");

    // Try to parse "Artist - Song" format
    if (nameWithoutExt.includes(" - ")) {
      const [artist, name] = nameWithoutExt.split(" - ");
      return { artist: artist.trim(), name: name.trim() };
    }

    return { name: nameWithoutExt };
  }

  function removeFile(id: string) {
    setBulkFiles((prev) => prev.filter((f) => f.id !== id));
  }

  function updateFileMetadata(
    id: string,
    field: string,
    value: string | number
  ) {
    setBulkFiles((prev) =>
      prev.map((f) =>
        f.id === id ? { ...f, metadata: { ...f.metadata, [field]: value } } : f
      )
    );
  }

  function updateFileImage(id: string, imageFile: File | null) {
    setBulkFiles((prev) =>
      prev.map((f) =>
        f.id === id ? { ...f, image: imageFile || undefined } : f
      )
    );
  }

  async function handleBulkUpload() {
    if (bulkFiles.length === 0) return;

    setLoading(true);
    setBulkProgress({ current: 0, total: bulkFiles.length });

    // Mark all as uploading
    setBulkFiles((prev) =>
      prev.map((f) => ({ ...f, status: "uploading" as const }))
    );

    // Upload each file sequentially to show progress
    for (let i = 0; i < bulkFiles.length; i++) {
      const fileData = bulkFiles[i];
      const formData = new FormData();

      formData.append("file", fileData.file);
      formData.append("name", fileData.metadata?.name || fileData.file.name);
      formData.append("artist", fileData.metadata?.artist || "Unknown Artist");

      if (fileData.metadata?.releaseYear) {
        formData.append(
          "releaseYear",
          fileData.metadata.releaseYear.toString()
        );
      }
      if (fileData.image) {
        formData.append("image", fileData.image);
      }

      try {
        const response = await createSong(formData);

        setBulkFiles((prev) =>
          prev.map((f) =>
            f.id === fileData.id
              ? {
                  ...f,
                  status: response.success ? "success" : "error",
                  result: response,
                }
              : f
          )
        );
      } catch (error: any) {
        setBulkFiles((prev) =>
          prev.map((f) =>
            f.id === fileData.id
              ? {
                  ...f,
                  status: "error",
                  result: { success: false, message: error.message },
                }
              : f
          )
        );
      }

      setBulkProgress({ current: i + 1, total: bulkFiles.length });
    }

    setLoading(false);
  }

  function clearCompleted() {
    setBulkFiles((prev) => prev.filter((f) => f.status === "pending"));
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">Upload Music to Library</h1>
        <p className="text-gray-600 mb-6">
          Upload your music files to S3 and MongoDB
        </p>

        {/* Mode Tabs */}
        <div className="flex gap-2 mb-6 border-b border-gray-200">
          <button
            type="button"
            onClick={() => setMode("single")}
            className={`px-6 py-3 font-semibold transition-colors ${
              mode === "single"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Single Upload
          </button>
          <button
            type="button"
            onClick={() => setMode("bulk")}
            className={`px-6 py-3 font-semibold transition-colors ${
              mode === "bulk"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Bulk Upload
          </button>
        </div>

        {/* Single Upload Mode */}
        {mode === "single" && (
          <form
            onSubmit={handleSubmit}
            className="bg-white shadow-md rounded-lg p-6 space-y-4"
          >
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Song Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                placeholder="Enter song name"
                required
                className="border border-gray-300 rounded-md p-2 w-full focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Artist <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="artist"
                placeholder="Enter artist name"
                required
                className="border border-gray-300 rounded-md p-2 w-full focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Release Year
              </label>
              <input
                type="number"
                name="releaseYear"
                placeholder="e.g., 2024"
                min="1900"
                max={new Date().getFullYear()}
                className="border border-gray-300 rounded-md p-2 w-full focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Cover Image
              </label>
              <input
                type="file"
                name="image"
                accept="image/*"
                className="border border-gray-300 rounded-md p-2 w-full focus:ring-2 focus:ring-blue-500 focus:border-transparent file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100"
              />
              <p className="text-xs text-gray-500 mt-1">
                Supported formats: JPEG, PNG, WebP, GIF (optional)
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Audio File <span className="text-red-500">*</span>
              </label>
              <input
                type="file"
                name="file"
                accept="audio/*"
                required
                className="border border-gray-300 rounded-md p-2 w-full focus:ring-2 focus:ring-blue-500 focus:border-transparent file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              <p className="text-xs text-gray-500 mt-1">
                Supported formats: MP3, WAV, FLAC, AAC, OGG
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white font-semibold py-3 px-4 rounded-md transition-colors duration-200"
            >
              {loading ? "Uploading to S3 and MongoDB..." : "Upload Song"}
            </button>
          </form>
        )}

        {mode === "single" && result && (
          <div
            className={`mt-6 p-4 rounded-lg ${
              result.success
                ? "bg-green-50 border border-green-200"
                : "bg-red-50 border border-red-200"
            }`}
          >
            <h3
              className={`font-semibold mb-2 ${
                result.success ? "text-green-800" : "text-red-800"
              }`}
            >
              {result.success ? "✅ Success!" : "❌ Error"}
            </h3>
            <p
              className={`mb-3 ${
                result.success ? "text-green-700" : "text-red-700"
              }`}
            >
              {result.message}
            </p>
            <details className="cursor-pointer">
              <summary className="text-sm font-medium mb-2">
                View Details
              </summary>
              <pre className="text-xs bg-white p-3 rounded border overflow-x-auto">
                {JSON.stringify(result, null, 2)}
              </pre>
            </details>
          </div>
        )}

        {/* Bulk Upload Mode */}
        {mode === "bulk" && (
          <div className="space-y-4">
            {/* Drag & Drop Zone */}
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
                dragActive
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-300 bg-white"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="audio/*"
                onChange={handleBulkFileInput}
                className="hidden"
              />

              <div className="space-y-4">
                <div className="text-6xl">🎵</div>
                <div>
                  <p className="text-lg font-semibold text-gray-700 mb-2">
                    Drop your audio files here
                  </p>
                  <p className="text-sm text-gray-500 mb-4">
                    or click the button below to browse
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-blue-500 hover:bg-blue-600 text-white font-semibold py-2 px-6 rounded-md transition-colors"
                  >
                    Select Files
                  </button>
                </div>
                <p className="text-xs text-gray-400">
                  Supported: MP3, WAV, FLAC, AAC, OGG
                </p>
              </div>
            </div>

            {/* File List */}
            {bulkFiles.length > 0 && (
              <div className="bg-white shadow-md rounded-lg p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold">
                    Upload Queue ({bulkFiles.length} files)
                  </h3>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={clearCompleted}
                      disabled={
                        loading ||
                        !bulkFiles.some((f) => f.status !== "pending")
                      }
                      className="text-sm text-gray-600 hover:text-gray-800 disabled:text-gray-400"
                    >
                      Clear Completed
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkFiles([])}
                      disabled={loading}
                      className="text-sm text-red-600 hover:text-red-800 disabled:text-red-400"
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                {loading && (
                  <div className="mb-4">
                    <div className="flex justify-between text-sm text-gray-600 mb-2">
                      <span>Uploading...</span>
                      <span>
                        {bulkProgress.current} / {bulkProgress.total}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all"
                        style={{
                          width: `${
                            (bulkProgress.current / bulkProgress.total) * 100
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* File Items */}
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {bulkFiles.map((fileData) => (
                    <div
                      key={fileData.id}
                      className={`border rounded-lg p-4 ${
                        fileData.status === "success"
                          ? "bg-green-50 border-green-200"
                          : fileData.status === "error"
                          ? "bg-red-50 border-red-200"
                          : fileData.status === "uploading"
                          ? "bg-blue-50 border-blue-200"
                          : "bg-gray-50 border-gray-200"
                      }`}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium text-gray-700">
                              {fileData.file.name}
                            </span>
                            {fileData.status === "success" && (
                              <span className="text-green-600">✓</span>
                            )}
                            {fileData.status === "error" && (
                              <span className="text-red-600">✗</span>
                            )}
                            {fileData.status === "uploading" && (
                              <span className="text-blue-600">↻</span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500">
                            {(fileData.file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                        {fileData.status === "pending" && (
                          <button
                            type="button"
                            onClick={() => removeFile(fileData.id)}
                            className="text-red-500 hover:text-red-700"
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      {/* Metadata Inputs (only for pending files) */}
                      {fileData.status === "pending" && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              placeholder="Song name"
                              value={fileData.metadata?.name || ""}
                              onChange={(e) =>
                                updateFileMetadata(
                                  fileData.id,
                                  "name",
                                  e.target.value
                                )
                              }
                              className="text-sm border border-gray-300 rounded px-2 py-1"
                            />
                            <input
                              type="text"
                              placeholder="Artist"
                              value={fileData.metadata?.artist || ""}
                              onChange={(e) =>
                                updateFileMetadata(
                                  fileData.id,
                                  "artist",
                                  e.target.value
                                )
                              }
                              className="text-sm border border-gray-300 rounded px-2 py-1"
                            />
                          </div>
                          <input
                            type="number"
                            placeholder="Release Year (optional)"
                            value={fileData.metadata?.releaseYear || ""}
                            onChange={(e) =>
                              updateFileMetadata(
                                fileData.id,
                                "releaseYear",
                                e.target.value ? parseInt(e.target.value) : ""
                              )
                            }
                            min="1900"
                            max={new Date().getFullYear()}
                            className="text-sm border border-gray-300 rounded px-2 py-1 w-full"
                          />
                          <div>
                            <label className="text-xs text-gray-600 block mb-1">
                              Cover Image (optional)
                            </label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) =>
                                updateFileImage(
                                  fileData.id,
                                  e.target.files?.[0] || null
                                )
                              }
                              className="text-xs border border-gray-300 rounded px-2 py-1 w-full file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100"
                            />
                            {fileData.image && (
                              <p className="text-xs text-green-600 mt-1">
                                ✓ {fileData.image.name}
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Error/Success Message */}
                      {fileData.result && (
                        <div className="mt-2">
                          <p className="text-xs">{fileData.result.message}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Upload Button */}
                <button
                  type="button"
                  onClick={handleBulkUpload}
                  disabled={
                    loading ||
                    bulkFiles.length === 0 ||
                    !bulkFiles.some((f) => f.status === "pending")
                  }
                  className="w-full mt-4 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white font-semibold py-3 px-4 rounded-md transition-colors"
                >
                  {loading
                    ? `Uploading ${bulkProgress.current}/${bulkProgress.total}...`
                    : `Upload ${
                        bulkFiles.filter((f) => f.status === "pending").length
                      } Songs`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
