// Runs before every test file. Tests use a SEPARATE database — never your Atlas one.
process.env.NODE_ENV = "test";
process.env.MONGO_URI = process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017/skillconnect_test";
process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-tests-0123456789";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.GEMINI_API_KEY = "";
process.env.CLOUDINARY_CLOUD_NAME = "";
process.env.SMTP_HOST = "";
