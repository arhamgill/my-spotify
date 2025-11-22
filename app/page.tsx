import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="text-center mb-12">
          <h1 className="text-6xl font-bold text-gray-900 mb-4">
            🎵 My Spotify
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Your personal music library management system
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Admin Panel Card */}
          <Link href="/admin">
            <div className="bg-white rounded-xl shadow-lg p-8 hover:shadow-xl transition-shadow cursor-pointer border-2 border-transparent hover:border-blue-500">
              <div className="text-5xl mb-4">🎛️</div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Admin Panel
              </h2>
              <p className="text-gray-600 mb-4">
                View statistics, manage all songs, edit metadata, and delete
                tracks with S3 cleanup
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                  Dashboard
                </span>
                <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                  Edit
                </span>
                <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">
                  Delete
                </span>
              </div>
            </div>
          </Link>

          {/* Upload Card */}
          <Link href="/upload">
            <div className="bg-white rounded-xl shadow-lg p-8 hover:shadow-xl transition-shadow cursor-pointer border-2 border-transparent hover:border-purple-500">
              <div className="text-5xl mb-4">📤</div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Upload Music
              </h2>
              <p className="text-gray-600 mb-4">
                Upload single or multiple songs to S3 and MongoDB with automatic
                Cloudinary image hosting
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">
                  Single Upload
                </span>
                <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">
                  Bulk Upload
                </span>
              </div>
            </div>
          </Link>
        </div>

        <div className="mt-12 text-center">
          <div className="bg-white rounded-lg shadow-md p-6 inline-block">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Features
            </h3>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>✅ AWS S3 storage for audio files</li>
              <li>✅ Cloudinary for cover images</li>
              <li>✅ MongoDB for metadata</li>
              <li>✅ Bulk upload support</li>
              <li>✅ Complete CRUD operations</li>
              <li>✅ Automatic file cleanup on delete</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
