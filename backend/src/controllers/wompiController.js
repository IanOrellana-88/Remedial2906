import fetch from "node-fetch";
import { config } from "../../config.js";

const wompiController = {};

// GENERAR TOKEN DE Wompi
wompiController.generateToken = async (req, res) => {
  try {
    const response = await fetch("https://id.wompi.sv/connect/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: config.wompi.grant_type,
        audience: config.wompi.audience,
        client_id: config.wompi.client_id,
        client_secret: config.wompi.client_secret,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      return res.status(response.status).json({ error });
    }

    const data = await response.json();
    return res.status(200).json(data);
  } catch (error) {
    console.log("Generate token error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// TRANSACCIÓN DE PRUEBA
wompiController.paymentTest = async (req, res) => {
  try {
    const { token, formData } = req.body;

    if (!token || !formData) {
      return res.status(400).json({
        message: "Token and formData are required",
      });
    }

    const response = await fetch(
      "https://api.wompi.sv/TransaccionCompra/TokenizadaSin3Ds",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      return res.status(response.status).json({ error });
    }

    const data = await response.json();
    return res.status(200).json(data);
  } catch (error) {
    console.log("Payment test error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// TRANSACCIÓN REAL (3DS)
wompiController.payment3DS = async (req, res) => {
  try {
    const { token, formData } = req.body;

    if (!token || !formData) {
      return res.status(400).json({
        message: "Token and formData are required",
      });
    }

    const response = await fetch(
      "https://api.wompi.sv/TransaccionCompra/3Ds",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      return res.status(response.status).json({ error });
    }

    const data = await response.json();
    return res.status(200).json(data);
  } catch (error) {
    console.log("Payment 3DS error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export default wompiController;