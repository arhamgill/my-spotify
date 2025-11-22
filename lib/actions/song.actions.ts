"use server";

import connectDB from "@/lib/db";
import Song from "@/models/Song";
import { uploadMusicToS3, deleteFileFromS3 } from "@/lib/s3-upload";
import {
  uploadImageToCloudinary,
  deleteImageFromCloudinary,
} from "@/lib/cloudinary-upload";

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
    const lyrics = formData.get("lyrics") as string | undefined;
    const tagsString = formData.get("tags") as string | undefined;
    const tags = tagsString
      ? tagsString.split(",").map((tag) => tag.trim())
      : [];

    // Handle image upload if provided
    let imageUrl: string | undefined = undefined;
    const imageFile = formData.get("image") as File | null;
    if (imageFile && imageFile.size > 0) {
      try {
        const imageResult = await uploadImageToCloudinary(imageFile);
        imageUrl = imageResult.imageUrl;
      } catch (error) {
        console.warn("Failed to upload image, continuing without it:", error);
      }
    }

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
 * Server action to update a song
 */
export async function updateSong(
  id: string,
  updates: Partial<CreateSongInput>
) {
  try {
    await connectDB();
    const song = await Song.findById(id);

    if (!song) {
      return {
        success: false,
        error: "Song not found",
      };
    }

    // Update the song with provided fields
    Object.assign(song, updates);
    await song.save();

    return {
      success: true,
      message: "Song updated successfully",
      song: JSON.parse(JSON.stringify(song)),
    };
  } catch (error: any) {
    console.error("Error updating song:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Server action to delete a song (with S3 and Cloudinary cleanup)
 */
export async function deleteSong(id: string) {
  try {
    await connectDB();
    const song = await Song.findById(id);

    if (!song) {
      return {
        success: false,
        error: "Song not found",
      };
    }

    // Delete file from S3
    if (song.fileUrl) {
      try {
        await deleteFileFromS3(song.fileUrl);
      } catch (error) {
        console.warn("Failed to delete file from S3:", error);
        // Continue with deletion even if S3 deletion fails
      }
    }

    // Delete image from Cloudinary if it exists and is a Cloudinary URL
    if (song.imageUrl && song.imageUrl.includes("cloudinary.com")) {
      try {
        // Extract public ID from Cloudinary URL
        const urlParts = song.imageUrl.split("/");
        const lastPart = urlParts[urlParts.length - 1];
        const publicId = `music-covers/${lastPart.split(".")[0]}`;
        await deleteImageFromCloudinary(publicId);
      } catch (error) {
        console.warn("Failed to delete image from Cloudinary:", error);
        // Continue with deletion even if Cloudinary deletion fails
      }
    }

    // Delete from database
    await Song.findByIdAndDelete(id);

    return {
      success: true,
      message: "Song and associated files deleted successfully",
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

/**
 * Server action to get dashboard statistics
 */
export async function getDashboardStats() {
  try {
    await connectDB();

    const totalSongs = await Song.countDocuments();
    const totalPlays = await Song.aggregate([
      { $group: { _id: null, total: { $sum: "$playCount" } } },
    ]);
    const totalFavorites = await Song.countDocuments({ isFavorite: true });
    const totalStorage = await Song.aggregate([
      { $group: { _id: null, total: { $sum: "$fileSize" } } },
    ]);

    const recentSongs = await Song.find()
      .sort({ uploadedAt: -1 })
      .limit(5)
      .select("name artist uploadedAt");

    const topPlayed = await Song.find()
      .sort({ playCount: -1 })
      .limit(5)
      .select("name artist playCount");

    return {
      success: true,
      stats: {
        totalSongs,
        totalPlays: totalPlays[0]?.total || 0,
        totalFavorites,
        totalStorage: totalStorage[0]?.total || 0,
        recentSongs: JSON.parse(JSON.stringify(recentSongs)),
        topPlayed: JSON.parse(JSON.stringify(topPlayed)),
      },
    };
  } catch (error: any) {
    console.error("Error fetching dashboard stats:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Server action to create multiple songs with file uploads (bulk upload)
 * @param formDataArray - Array of form data containing song details and audio files
 */
export async function createBulkSongs(formDataArray: FormData[]): Promise<{
  success: boolean;
  message: string;
  results: CreateSongResult[];
  successCount: number;
  failureCount: number;
}> {
  try {
    await connectDB();

    const results: CreateSongResult[] = [];
    let successCount = 0;
    let failureCount = 0;

    // Process each song upload
    for (const formData of formDataArray) {
      const result = await createSong(formData);
      results.push(result);

      if (result.success) {
        successCount++;
      } else {
        failureCount++;
      }
    }

    return {
      success: successCount > 0,
      message: `Uploaded ${successCount} songs successfully. ${failureCount} failed.`,
      results,
      successCount,
      failureCount,
    };
  } catch (error: any) {
    console.error("Error in bulk upload:", error);
    return {
      success: false,
      message: "Bulk upload failed",
      results: [],
      successCount: 0,
      failureCount: formDataArray.length,
    };
  }
}

/**
 * Server action to upload an image to Cloudinary
 * @param formData - Form data containing the image file
 * @returns The Cloudinary image URL and metadata
 */
export async function uploadImage(formData: FormData) {
  try {
    const file = formData.get("image") as File;

    if (!file) {
      return {
        success: false,
        message: "No image file provided",
        error: "FILE_REQUIRED",
      };
    }

    // Validate file type
    const validImageTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
      "image/gif",
    ];
    if (!validImageTypes.includes(file.type)) {
      return {
        success: false,
        message:
          "Invalid file type. Please upload an image file (JPEG, PNG, WebP, or GIF).",
        error: "INVALID_FILE_TYPE",
      };
    }

    // Upload to Cloudinary
    const result = await uploadImageToCloudinary(file);

    return {
      success: true,
      message: "Image uploaded successfully!",
      imageUrl: result.imageUrl,
      metadata: {
        publicId: result.publicId,
        width: result.width,
        height: result.height,
        format: result.format,
        size: result.size,
      },
    };
  } catch (error: any) {
    console.error("Error uploading image:", error);
    return {
      success: false,
      message: "Failed to upload image",
      error: error.message || "UNKNOWN_ERROR",
    };
  }
}
