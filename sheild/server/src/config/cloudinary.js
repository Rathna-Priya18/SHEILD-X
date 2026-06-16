import v2 from "cloudinary";
import dotenv from "dotenv";

dotenv.config();

const cloudinary = v2.v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export default cloudinary;
