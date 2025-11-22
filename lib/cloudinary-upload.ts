import { v2 as cloudinary } from "cloudinary";

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export interface CloudinaryUploadResult {
  imageUrl: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  size: number;
}

/**
 * Upload an image to Cloudinary
 * @param file - The image file to upload
 * @param folder - Optional folder name in Cloudinary (default: "music-covers")
 * @returns The Cloudinary URL and metadata
 */
export async function uploadImageToCloudinary(
  file: File,
  folder: string = "music-covers"
): Promise<CloudinaryUploadResult> {
  try {
    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Convert buffer to base64 data URI
    const base64Data = buffer.toString("base64");
    const dataURI = `data:${file.type};base64,${base64Data}`;

    // Upload to Cloudinary
    const result = await cloudinary.uploader.upload(dataURI, {
      folder: folder,
      resource_type: "image",
      transformation: [
        { width: 1000, height: 1000, crop: "limit" }, // Limit max dimensions
        { quality: "auto" }, // Auto quality optimization
        { fetch_format: "auto" }, // Auto format selection (WebP when supported)
      ],
    });

    return {
      imageUrl: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
      size: result.bytes,
    };
  } catch (error) {
    console.error("Error uploading to Cloudinary:", error);
    throw new Error("Failed to upload image to Cloudinary");
  }
}

/**
 * Upload multiple images to Cloudinary
 * @param files - Array of image files to upload
 * @param folder - Optional folder name in Cloudinary
 * @returns Array of Cloudinary URLs and metadata
 */
export async function uploadMultipleImagesToCloudinary(
  files: File[],
  folder: string = "music-covers"
): Promise<CloudinaryUploadResult[]> {
  const uploadPromises = files.map((file) =>
    uploadImageToCloudinary(file, folder)
  );
  return Promise.all(uploadPromises);
}

/**
 * Delete an image from Cloudinary by public ID
 * @param publicId - The public ID of the image to delete
 */
export async function deleteImageFromCloudinary(
  publicId: string
): Promise<{ success: boolean }> {
  try {
    await cloudinary.uploader.destroy(publicId);
    return { success: true };
  } catch (error) {
    console.error("Error deleting from Cloudinary:", error);
    throw new Error("Failed to delete image from Cloudinary");
  }
}
