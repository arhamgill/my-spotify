"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  getDashboardStats,
  getAllSongs,
  deleteSong,
  updateSong,
} from "@/lib/actions/song.actions";

interface Song {
  _id: string;
  name: string;
  artist: string;
  album?: string;
  genre?: string;
  releaseYear?: number;
  duration: number;
  fileUrl: string;
  imageUrl?: string;
  fileSize: number;
  format: string;
  playCount: number;
  isFavorite: boolean;
  uploadedAt: string;
}

interface Stats {
  totalSongs: number;
  totalPlays: number;
  totalFavorites: number;
  totalStorage: number;
  recentSongs: Array<{
    _id: string;
    name: string;
    artist: string;
    uploadedAt: string;
  }>;
  topPlayed: Array<{
    _id: string;
    name: string;
    artist: string;
    playCount: number;
  }>;
}

export default function AdminPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "songs">("overview");
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [statsRes, songsRes] = await Promise.all([
        getDashboardStats(),
        getAllSongs(),
      ]);

      if (statsRes.success && statsRes.stats) {
        setStats(statsRes.stats);
      }
      if (songsRes.success && songsRes.songs) {
        setSongs(songsRes.songs);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(songId: string) {
    if (deleteConfirm !== songId) {
      setDeleteConfirm(songId);
      return;
    }

    try {
      const result = await deleteSong(songId);
      if (result.success) {
        setSongs(songs.filter((s) => s._id !== songId));
        setDeleteConfirm(null);
        loadData(); // Refresh stats
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      console.error("Delete error:", error);
      alert("Failed to delete song");
    }
  }

  function formatBytes(bytes: number): string {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  }

  function formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Admin Panel</h1>
              <p className="text-sm text-gray-600">Manage your music library</p>
            </div>
            <Link
              href="/admin/upload"
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-semibold transition-colors"
            >
              + Upload New Song
            </Link>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="flex gap-4 mb-6 border-b">
          <button
            onClick={() => setActiveTab("overview")}
            className={`pb-3 px-2 font-semibold transition-colors ${
              activeTab === "overview"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab("songs")}
            className={`pb-3 px-2 font-semibold transition-colors ${
              activeTab === "songs"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            All Songs ({songs.length})
          </button>
        </div>

        {/* Overview Tab */}
        {activeTab === "overview" && stats && (
          <div className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Total Songs</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {stats.totalSongs}
                    </p>
                  </div>
                  <div className="bg-blue-100 p-3 rounded-full">
                    <span className="text-2xl">🎵</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Total Plays</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {stats.totalPlays.toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-green-100 p-3 rounded-full">
                    <span className="text-2xl">▶️</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Favorites</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {stats.totalFavorites}
                    </p>
                  </div>
                  <div className="bg-red-100 p-3 rounded-full">
                    <span className="text-2xl">❤️</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Storage Used</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {formatBytes(stats.totalStorage)}
                    </p>
                  </div>
                  <div className="bg-purple-100 p-3 rounded-full">
                    <span className="text-2xl">💾</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Songs and Top Played */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent Songs */}
              <div className="bg-white rounded-lg shadow">
                <div className="p-6 border-b">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Recently Added
                  </h3>
                </div>
                <div className="divide-y">
                  {stats.recentSongs.map((song) => (
                    <div key={song._id} className="p-4 hover:bg-gray-50">
                      <p className="font-medium text-gray-900">{song.name}</p>
                      <p className="text-sm text-gray-600">{song.artist}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(song.uploadedAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Played */}
              <div className="bg-white rounded-lg shadow">
                <div className="p-6 border-b">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Top Played
                  </h3>
                </div>
                <div className="divide-y">
                  {stats.topPlayed.map((song, idx) => (
                    <div
                      key={song._id}
                      className="p-4 hover:bg-gray-50 flex items-center gap-3"
                    >
                      <span className="text-lg font-bold text-gray-400 w-6">
                        {idx + 1}
                      </span>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{song.name}</p>
                        <p className="text-sm text-gray-600">{song.artist}</p>
                      </div>
                      <span className="text-sm text-gray-500">
                        {song.playCount} plays
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Songs Tab */}
        {activeTab === "songs" && (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Song
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Artist
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Year
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Duration
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Plays
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Size
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {songs.map((song) => (
                    <tr key={song._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {song.imageUrl && (
                            <img
                              src={song.imageUrl}
                              alt={song.name}
                              className="w-10 h-10 rounded object-cover"
                            />
                          )}
                          <div>
                            <p className="font-medium text-gray-900">
                              {song.name}
                            </p>
                            {song.isFavorite && (
                              <span className="text-red-500 text-xs">
                                ❤️ Favorite
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {song.artist}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {song.releaseYear || "-"}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {formatDuration(song.duration)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {song.playCount}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {formatBytes(song.fileSize)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setEditingSong(song)}
                            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(song._id)}
                            className={`text-sm font-medium ${
                              deleteConfirm === song._id
                                ? "text-red-700 hover:text-red-900"
                                : "text-red-600 hover:text-red-800"
                            }`}
                          >
                            {deleteConfirm === song._id ? "Confirm?" : "Delete"}
                          </button>
                          {deleteConfirm === song._id && (
                            <button
                              onClick={() => setDeleteConfirm(null)}
                              className="text-gray-600 hover:text-gray-800 text-sm"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingSong && (
        <EditSongModal
          song={editingSong}
          onClose={() => setEditingSong(null)}
          onSave={async (updates) => {
            const result = await updateSong(editingSong._id, updates);
            if (result.success) {
              setEditingSong(null);
              loadData();
            } else {
              alert(`Error: ${result.error}`);
            }
          }}
        />
      )}
    </div>
  );
}

// Edit Song Modal Component
function EditSongModal({
  song,
  onClose,
  onSave,
}: {
  song: Song;
  onClose: () => void;
  onSave: (updates: any) => void;
}) {
  const [formData, setFormData] = useState({
    name: song.name,
    artist: song.artist,
    album: song.album || "",
    genre: song.genre || "",
    releaseYear: song.releaseYear || "",
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave(formData);
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="p-6 border-b">
          <h3 className="text-xl font-semibold text-gray-900">Edit Song</h3>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Song Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Artist
            </label>
            <input
              type="text"
              value={formData.artist}
              onChange={(e) =>
                setFormData({ ...formData, artist: e.target.value })
              }
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Album
            </label>
            <input
              type="text"
              value={formData.album}
              onChange={(e) =>
                setFormData({ ...formData, album: e.target.value })
              }
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Genre
            </label>
            <input
              type="text"
              value={formData.genre}
              onChange={(e) =>
                setFormData({ ...formData, genre: e.target.value })
              }
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Release Year
            </label>
            <input
              type="number"
              value={formData.releaseYear}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  releaseYear: parseInt(e.target.value) || "",
                })
              }
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              min="1900"
              max={new Date().getFullYear()}
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-md transition-colors"
            >
              Save Changes
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 px-4 rounded-md transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
