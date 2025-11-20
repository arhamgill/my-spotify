import mongoose, { Schema, Document, Model } from "mongoose";

// Define instance methods interface
export interface ISongMethods {
  incrementPlayCount(): Promise<ISong>;
  toggleFavorite(): Promise<ISong>;
}

// Define static methods interface
export interface ISongModel extends Model<ISong, {}, ISongMethods> {
  findByArtist(artist: string): Promise<ISong[]>;
  getFavorites(): Promise<ISong[]>;
  getRecentlyUploaded(limit?: number): Promise<ISong[]>;
}

export interface ISong extends Document, ISongMethods {
  name: string;
  artist: string;
  album?: string;
  genre?: string;
  duration: number; // in seconds
  releaseYear?: number;
  fileUrl: string; // S3 file link
  imageUrl?: string; // Cloudinary image link (optional)
  fileSize?: number; // in bytes
  format?: string; // e.g., mp3, wav, flac
  bitrate?: number; // e.g., 320 kbps
  playCount: number;
  isFavorite: boolean;
  tags?: string[];
  lyrics?: string;
  uploadedAt: Date;
  lastPlayedAt?: Date;
}

const SongSchema = new Schema<ISong, ISongModel, ISongMethods>(
  {
    name: {
      type: String,
      required: [true, "Song name is required"],
      trim: true,
      maxlength: [200, "Song name cannot exceed 200 characters"],
    },
    artist: {
      type: String,
      required: [true, "Artist name is required"],
      trim: true,
      maxlength: [200, "Artist name cannot exceed 200 characters"],
    },
    album: {
      type: String,
      trim: true,
      maxlength: [200, "Album name cannot exceed 200 characters"],
    },
    genre: {
      type: String,
      trim: true,
      maxlength: [50, "Genre cannot exceed 50 characters"],
    },
    duration: {
      type: Number,
      required: [true, "Song duration is required"],
      min: [0, "Duration must be positive"],
    },
    releaseYear: {
      type: Number,
      min: [1900, "Release year must be after 1900"],
      max: [new Date().getFullYear(), "Release year cannot be in the future"],
    },
    fileUrl: {
      type: String,
      required: [true, "File URL is required"],
      trim: true,
    },
    imageUrl: {
      type: String,
      trim: true,
    },
    fileSize: {
      type: Number,
      min: [0, "File size must be positive"],
    },
    format: {
      type: String,
      trim: true,
      lowercase: true,
      enum: [
        "mp3",
        "mpeg",
        "wav",
        "flac",
        "aac",
        "m4a",
        "ogg",
        "mp4",
        "webm",
        "unknown",
      ],
    },
    bitrate: {
      type: Number,
      min: [0, "Bitrate must be positive"],
    },
    playCount: {
      type: Number,
      default: 0,
      min: [0, "Play count cannot be negative"],
    },
    isFavorite: {
      type: Boolean,
      default: false,
    },
    tags: {
      type: [String],
      default: [],
    },
    lyrics: {
      type: String,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
    lastPlayedAt: {
      type: Date,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt fields
  }
);

// Indexes for better query performance
SongSchema.index({ name: 1 });
SongSchema.index({ artist: 1 });
SongSchema.index({ genre: 1 });
SongSchema.index({ isFavorite: 1 });
SongSchema.index({ uploadedAt: -1 });

// Virtual for formatted duration (mm:ss)
SongSchema.virtual("formattedDuration").get(function () {
  const minutes = Math.floor(this.duration / 60);
  const seconds = this.duration % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
});

// Method to increment play count
SongSchema.methods.incrementPlayCount = async function () {
  this.playCount += 1;
  this.lastPlayedAt = new Date();
  return await this.save();
};

// Method to toggle favorite status
SongSchema.methods.toggleFavorite = async function () {
  this.isFavorite = !this.isFavorite;
  return await this.save();
};

// Static method to get songs by artist
SongSchema.statics.findByArtist = function (artist: string) {
  return this.find({ artist: new RegExp(artist, "i") });
};

// Static method to get favorite songs
SongSchema.statics.getFavorites = function () {
  return this.find({ isFavorite: true }).sort({ lastPlayedAt: -1 });
};

// Static method to get recently uploaded songs
SongSchema.statics.getRecentlyUploaded = function (limit: number = 10) {
  return this.find().sort({ uploadedAt: -1 }).limit(limit);
};

// Ensure virtuals are included in JSON output
SongSchema.set("toJSON", { virtuals: true });
SongSchema.set("toObject", { virtuals: true });

const Song =
  (mongoose.models.Song as ISongModel) ||
  mongoose.model<ISong, ISongModel>("Song", SongSchema);

export default Song;
