import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { parseBuffer } from "music-metadata";

const s3Client = new S3Client({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY!,
    secretAccessKey: process.env.AWS_ACCESS_SECRET!,
  },
});

export interface AudioMetadata {
  duration: number;
  format: string;
  bitrate?: number;
  sampleRate?: number;
}

/**
 * Extract audio metadata from file buffer with fallback for corrupted files
 */
export async function extractAudioMetadata(
  fileBuffer: Buffer,
  fileName?: string
): Promise<AudioMetadata> {
  try {
    const metadata = await parseBuffer(fileBuffer);

    return {
      duration: Math.round(metadata.format.duration || 0),
      format: metadata.format.container || metadata.format.codec || "unknown",
      bitrate: metadata.format.bitrate
        ? Math.round(metadata.format.bitrate / 1000)
        : undefined,
      sampleRate: metadata.format.sampleRate,
    };
  } catch (error) {
    console.warn("Could not extract full metadata, using fallback:", error);

    // Fallback: Try to guess format from file extension or use defaults
    let fallbackFormat = "unknown";
    if (fileName) {
      const ext = fileName.split(".").pop()?.toLowerCase();
      if (
        ext &&
        ["mp3", "mpeg", "wav", "flac", "aac", "m4a", "ogg"].includes(ext)
      ) {
        fallbackFormat = ext === "mp3" ? "mpeg" : ext;
      }
    }

    // Return minimal metadata for corrupted/unofficial files
    return {
      duration: 0, // Will need manual update
      format: fallbackFormat,
      bitrate: undefined,
      sampleRate: undefined,
    };
  }
}

/**
 * Upload a music file to S3 bucket
 * @param file - The file to upload
 * @param fileName - Custom file name (optional, will sanitize if provided)
 * @returns The S3 file URL and metadata
 */
export async function uploadMusicToS3(
  file: File,
  fileName?: string
): Promise<{
  fileUrl: string;
  fileSize: number;
  metadata: AudioMetadata;
}> {
  try {
    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Extract audio metadata with fallback
    const metadata = await extractAudioMetadata(buffer, file.name);

    // Sanitize filename
    const sanitizedFileName =
      fileName || file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const timestamp = Date.now();
    const key = `music/${timestamp}-${sanitizedFileName}`;

    // Upload to S3
    const upload = new Upload({
      client: s3Client,
      params: {
        Bucket: process.env.AWS_BUCKET!,
        Key: key,
        Body: buffer,
        ContentType: file.type || "audio/mpeg",
      },
    });

    await upload.done();

    // Construct the S3 URL
    const fileUrl = `https://${process.env.AWS_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

    return {
      fileUrl,
      fileSize: buffer.length,
      metadata,
    };
  } catch (error) {
    console.error("Error uploading to S3:", error);
    throw new Error("Failed to upload file to S3");
  }
}

/**
 * Upload multiple files to S3
 */
export async function uploadMultipleFiles(files: File[]): Promise<
  Array<{
    fileUrl: string;
    fileSize: number;
    metadata: AudioMetadata;
    originalName: string;
  }>
> {
  const uploadPromises = files.map(async (file) => {
    const result = await uploadMusicToS3(file);
    return {
      ...result,
      originalName: file.name,
    };
  });

  return Promise.all(uploadPromises);
}

/**
 * Delete a file from S3 bucket by URL
 * @param fileUrl - The S3 URL of the file to delete
 */
export async function deleteFileFromS3(fileUrl: string): Promise<void> {
  try {
    // Extract the key from the URL
    // Example URL: https://bucket-name.s3.region.amazonaws.com/music/timestamp-filename.mp3
    const url = new URL(fileUrl);
    const key = url.pathname.substring(1); // Remove leading slash

    const command = new DeleteObjectCommand({
      Bucket: process.env.AWS_BUCKET!,
      Key: key,
    });

    await s3Client.send(command);
    console.log(`Successfully deleted file from S3: ${key}`);
  } catch (error) {
    console.error("Error deleting file from S3:", error);
    throw new Error("Failed to delete file from S3");
  }
}
