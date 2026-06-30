import bcrypt from "bcryptjs";
import jsonwebtoken from "jsonwebtoken";
import crypto from "crypto";
import nodemailer from "nodemailer";

import User from "../models/user.js";
import { config } from "../../config.js";

const userController = {};

// REGISTRO DE USUARIO
userController.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Validar campos requeridos
    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    // Verificar si el usuario ya existe
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Encriptar contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generar código de verificación
    const verificationCode = crypto.randomBytes(3).toString("hex");

    // Guardar en token
    const token = jsonwebtoken.sign(
      {
        name,
        email,
        password: hashedPassword,
        role: role || "donor",
        verificationCode,
        isVerified: false,
      },
      config.jwt.secret,
      { expiresIn: "15m" }
    );

    // Guardar token en cookie
    res.cookie("registrationCookie", token, {
      maxAge: 15 * 60 * 1000,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });

    // Enviar email con código (si está configurado)
    // Como dice el PDF: "El registro de usuarios debe realizarse localmente ya que en Render no funciona el envío de correos"
    // Por lo tanto, solo intentamos enviar email si estamos en desarrollo
    if (process.env.NODE_ENV !== "production") {
      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: config.email.user_email,
            pass: config.email.user_password,
          },
        });

        await transporter.sendMail({
          from: config.email.user_email,
          to: email,
          subject: "Verifica tu cuenta",
          html: `
            <h1>¡Bienvenido!</h1>
            <p>Tu código de verificación es: <strong>${verificationCode}</strong></p>
            <p>Este código expira en 15 minutos.</p>
          `,
        });
      } catch (emailError) {
        console.log("Email error (ignored):", emailError);
      }
    }

    return res.status(200).json({
      message: "User registered. Please verify your email with the code.",
      // En desarrollo, devolvemos el código para pruebas
      ...(process.env.NODE_ENV !== "production" && { verificationCode }),
    });
  } catch (error) {
    console.log("Register error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// VERIFICAR CÓDIGO
userController.verifyCode = async (req, res) => {
  try {
    const { code } = req.body;
    const token = req.cookies.registrationCookie;

    if (!token) {
      return res.status(400).json({ message: "No registration session found" });
    }

    const decoded = jsonwebtoken.verify(token, config.jwt.secret);

    if (code !== decoded.verificationCode) {
      return res.status(400).json({ message: "Invalid verification code" });
    }

    // Crear usuario en la base de datos
    const newUser = new User({
      name: decoded.name,
      email: decoded.email,
      password: decoded.password,
      role: decoded.role || "donor",
      isVerified: true,
      loginAttempts: 0,
      timeOut: null,
    });

    await newUser.save();

    // Limpiar cookie
    res.clearCookie("registrationCookie");

    return res.status(201).json({ message: "User verified and created successfully" });
  } catch (error) {
    console.log("Verify code error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// LOGIN
userController.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password required" });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Verificar si está bloqueado
    if (user.timeOut && user.timeOut > new Date()) {
      return res.status(403).json({
        message: "Account locked. Try again later.",
        timeOut: user.timeOut,
      });
    }

    // Verificar contraseña
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      user.loginAttempts = (user.loginAttempts || 0) + 1;

      if (user.loginAttempts >= 5) {
        user.timeOut = new Date(Date.now() + 5 * 60 * 1000); // 5 minutos
        user.loginAttempts = 0;
        await user.save();
        return res.status(403).json({
          message: "Account locked due to multiple failed attempts",
        });
      }

      await user.save();
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Resetear intentos
    user.loginAttempts = 0;
    user.timeOut = null;
    await user.save();

    // Generar token
    const token = jsonwebtoken.sign(
      { id: user._id, email: user.email, role: user.role },
      config.jwt.secret,
      { expiresIn: "30d" }
    );

    res.cookie("authCookie", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    console.log("Login error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// LOGOUT
userController.logout = async (req, res) => {
  res.clearCookie("authCookie");
  return res.status(200).json({ message: "Logged out successfully" });
};

// OBTENER PERFIL
userController.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.status(200).json(user);
  } catch (error) {
    console.log("Get profile error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export default userController;