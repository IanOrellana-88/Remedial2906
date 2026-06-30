import app from "./app.js";
import { connectDB } from "./database.js";
import { config } from "./config.js";

const PORT = config.port || 3000;

connectDB();

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});