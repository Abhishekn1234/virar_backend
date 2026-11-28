const fs = require("fs/promises");
const path = require("path");
const { randomUUID } = require("crypto");
const httpError = require("../utils/httpError");

const uploadDirectory = path.resolve(__dirname, "../../uploads");

function getImageType(buffer) {
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { extension: "png", mimeType: "image/png" };
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { extension: "jpg", mimeType: "image/jpeg" };
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { extension: "webp", mimeType: "image/webp" };
  }
  throw httpError(400, "Choose a valid PNG, JPEG, or WebP image");
}

async function saveProductImage(file) {
  if (!file) throw httpError(400, "Select an image to upload");
  const imageType = getImageType(file.buffer);
  const filename = `${randomUUID()}.${imageType.extension}`;
  await fs.mkdir(uploadDirectory, { recursive: true });
  await fs.writeFile(path.join(uploadDirectory, filename), file.buffer, { flag: "wx" });
  return {
    image: `/api/uploads/${filename}`,
    mimeType: imageType.mimeType,
  };
}

module.exports = { saveProductImage };
