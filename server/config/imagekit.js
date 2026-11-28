const ImageKit = require('imagekit');

const PLACEHOLDER_PATTERNS = ['your_', 'placeholder', 'changeme', 'example'];

const isConfiguredValue = (value) => {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return !PLACEHOLDER_PATTERNS.some((pattern) => lower.includes(pattern));
};

const getImageKitClient = () => {
  const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT;

  if (
    !isConfiguredValue(publicKey) ||
    !isConfiguredValue(privateKey) ||
    !isConfiguredValue(urlEndpoint)
  ) {
    const error = new Error('ImageKit is not configured. Please update .env keys.');
    error.statusCode = 500;
    throw error;
  }

  return new ImageKit({
    publicKey: publicKey.trim(),
    privateKey: privateKey.trim(),
    urlEndpoint: urlEndpoint.trim(),
  });
};

const uploadPaymentScreenshot = async (fileBuffer, fileName) => {
  const client = getImageKitClient();
  const response = await client.upload({
    file: fileBuffer,
    fileName,
    folder: '/gym-payments',
  });

  return {
    url: response.url,
    fileId: response.fileId,
  };
};

module.exports = {
  uploadPaymentScreenshot,
};
