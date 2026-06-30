import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: process.env.PORT || 3000,
  mongoUri: process.env.MONGO_URI,
  jwt: {
    secret: process.env.JWT_SECRET,
  },
  email: {
    user_email: process.env.EMAIL_USER,
    user_password: process.env.EMAIL_PASS,
  },
  wompi: {
    client_id: process.env.WOMPI_CLIENT_ID,
    client_secret: process.env.WOMPI_CLIENT_SECRET,
    audience: process.env.WOMPI_AUDIENCE,
    grant_type: process.env.WOMPI_GRANT_TYPE,
  },
};