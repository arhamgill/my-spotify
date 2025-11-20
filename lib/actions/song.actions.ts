"use server";

import connectDB from "@/lib/db";
import Song from "@/models/Song";
import { uploadMusicToS3 } from "@/lib/s3-upload";

export interface CreateSongInput {
  name: string;
  artist: string;
  album?: string;
  genre?: string;
  releaseYear?: number;
  imageUrl?: string;
  tags?: string[];
  lyrics?: string;
}

export interface CreateSongResult {
  success: boolean;
  message: string;
  song?: any;
  error?: string;
}

/**
 * Server action to create a new song with file upload
 * @param formData - Form data containing song details and audio file
 */
export async function createSong(
  formData: FormData
): Promise<CreateSongResult> {
  try {
    // Connect to database
    await connectDB();

    // Extract file
    const file = formData.get("file") as File;
    if (!file) {
      return {
        success: false,
        message: "No file provided",
        error: "FILE_REQUIRED",
      };
    }

    // Validate file type
    const validAudioTypes = [
      "audio/mpeg",
      "audio/wav",
      "audio/flac",
      "audio/aac",
      "audio/ogg",
    ];
    if (!validAudioTypes.includes(file.type)) {
      return {
        success: false,
        message: "Invalid file type. Please upload an audio file.",
        error: "INVALID_FILE_TYPE",
      };
    }

    // Extract song details from form data
    const name = formData.get("name") as string;
    const artist = formData.get("artist") as string;
    const album = formData.get("album") as string | undefined;
    const genre = formData.get("genre") as string | undefined;
    const releaseYear = formData.get("releaseYear")
      ? parseInt(formData.get("releaseYear") as string)
      : undefined;
    const imageUrl = formData.get("imageUrl") as string | undefined;
    const lyrics = formData.get("lyrics") as string | undefined;
    const tagsString = formData.get("tags") as string | undefined;
    const tags = tagsString
      ? tagsString.split(",").map((tag) => tag.trim())
      : [];

    // Validate required fields
    if (!name || !artist) {
      return {
        success: false,
        message: "Name and artist are required fields",
        error: "MISSING_REQUIRED_FIELDS",
      };
    }

    // Upload file to S3
    const { fileUrl, fileSize, metadata } = await uploadMusicToS3(file);

    // Create song in database
    const song = await Song.create({
      name,
      artist,
      album,
      genre,
      releaseYear,
      duration: metadata.duration,
      fileUrl,
      imageUrl,
      fileSize,
      format: metadata.format,
      bitrate: metadata.bitrate,
      tags,
      lyrics,
    });

    return {
      success: true,
      message: "Song uploaded successfully!",
      song: JSON.parse(JSON.stringify(song)),
    };
  } catch (error: any) {
    console.error("Error creating song:", error);
    return {
      success: false,
      message: "Failed to create song",
      error: error.message || "UNKNOWN_ERROR",
    };
  }
}

/**
 * Server action to get all songs
 */
export async function getAllSongs() {
  try {
    await connectDB();
    const songs = await Song.find().sort({ uploadedAt: -1 });
    return {
      success: true,
      songs: JSON.parse(JSON.stringify(songs)),
    };
  } catch (error: any) {
    console.error("Error fetching songs:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Server action to get a single song by ID
 */
export async function getSongById(id: string) {
  try {
    await connectDB();
    const song = await Song.findById(id);

    if (!song) {
      return {
        success: false,
        error: "Song not found",
      };
    }

    return {
      success: true,
      song: JSON.parse(JSON.stringify(song)),
    };
  } catch (error: any) {
    console.error("Error fetching song:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Server action to update play count
 */
export async function incrementPlayCount(id: string) {
  try {
    await connectDB();
    const song = await Song.findById(id);

    if (!song) {
      return {
        success: false,
        error: "Song not found",
      };
    }

    await song.incrementPlayCount();

    return {
      success: true,
      song: JSON.parse(JSON.stringify(song)),
    };
  } catch (error: any) {
    console.error("Error incrementing play count:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Server action to toggle favorite status
 */
export async function toggleFavorite(id: string) {
  try {
    await connectDB();
    const song = await Song.findById(id);

    if (!song) {
      return {
        success: false,
        error: "Song not found",
      };
    }

    await song.toggleFavorite();

    return {
      success: true,
      song: JSON.parse(JSON.stringify(song)),
    };
  } catch (error: any) {
    console.error("Error toggling favorite:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Server action to delete a song
 */
export async function deleteSong(id: string) {
  try {
    await connectDB();
    const song = await Song.findByIdAndDelete(id);

    if (!song) {
      return {
        success: false,
        error: "Song not found",
      };
    }

    return {
      success: true,
      message: "Song deleted successfully",
    };
  } catch (error: any) {
    console.error("Error deleting song:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Server action to search songs
 */
export async function searchSongs(query: string) {
  try {
    await connectDB();
    const songs = await Song.find({
      $or: [
        { name: { $regex: query, $options: "i" } },
        { artist: { $regex: query, $options: "i" } },
        { album: { $regex: query, $options: "i" } },
        { tags: { $regex: query, $options: "i" } },
      ],
    }).sort({ uploadedAt: -1 });

    return {
      success: true,
      songs: JSON.parse(JSON.stringify(songs)),
    };
  } catch (error: any) {
    console.error("Error searching songs:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Server action to get favorite songs
 */
export async function getFavoriteSongs() {
  try {
    await connectDB();
    const songs = await Song.getFavorites();
    return {
      success: true,
      songs: JSON.parse(JSON.stringify(songs)),
    };
  } catch (error: any) {
    console.error("Error fetching favorite songs:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}
