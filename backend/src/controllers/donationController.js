import Donation from "../models/donation.js";
import User from "../models/user.js";

const donationController = {};

// CREAR DONACIÓN (Donante)
donationController.createDonation = async (req, res) => {
  try {
    const { amount, paymentMethod, description } = req.body;
    const donorId = req.user.id;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: "Valid amount is required" });
    }

    // Verificar que el donante existe
    const donor = await User.findById(donorId);
    if (!donor) {
      return res.status(404).json({ message: "Donor not found" });
    }

    const newDonation = new Donation({
      donorId,
      amount,
      donationDate: new Date(),
      paymentStatus: "pending",
      paymentMethod: paymentMethod || "card",
      description,
    });

    await newDonation.save();

    return res.status(201).json({
      message: "Donation created successfully",
      donation: newDonation,
    });
  } catch (error) {
    console.log("Create donation error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// OBTENER TODAS LAS DONACIONES (Solo admin)
donationController.getAllDonations = async (req, res) => {
  try {
    const donations = await Donation.find()
      .populate("donorId", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json(donations);
  } catch (error) {
    console.log("Get all donations error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// OBTENER DONACIONES DE UN USUARIO (Donante)
donationController.getMyDonations = async (req, res) => {
  try {
    const donations = await Donation.find({ donorId: req.user.id })
      .sort({ createdAt: -1 });

    return res.status(200).json(donations);
  } catch (error) {
    console.log("Get my donations error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// OBTENER DONACIÓN POR ID
donationController.getDonationById = async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.id)
      .populate("donorId", "name email");

    if (!donation) {
      return res.status(404).json({ message: "Donation not found" });
    }

    // Verificar que el usuario es el donante o admin
    if (donation.donorId._id.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }

    return res.status(200).json(donation);
  } catch (error) {
    console.log("Get donation by id error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// ACTUALIZAR DONACIÓN
donationController.updateDonation = async (req, res) => {
  try {
    const { amount, paymentStatus, description } = req.body;
    const donationId = req.params.id;

    const donation = await Donation.findById(donationId);
    if (!donation) {
      return res.status(404).json({ message: "Donation not found" });
    }

    // Verificar permisos (solo el donante o admin)
    if (donation.donorId.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }

    // Solo admin puede cambiar paymentStatus
    const updateData = {};
    if (amount) updateData.amount = amount;
    if (description) updateData.description = description;
    if (paymentStatus && req.user.role === "admin") {
      updateData.paymentStatus = paymentStatus;
    }

    const updatedDonation = await Donation.findByIdAndUpdate(
      donationId,
      updateData,
      { new: true }
    );

    return res.status(200).json({
      message: "Donation updated successfully",
      donation: updatedDonation,
    });
  } catch (error) {
    console.log("Update donation error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// ELIMINAR DONACIÓN (Solo admin)
donationController.deleteDonation = async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: "Donation not found" });
    }

    await Donation.findByIdAndDelete(req.params.id);

    return res.status(200).json({ message: "Donation deleted successfully" });
  } catch (error) {
    console.log("Delete donation error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// ACTUALIZAR ESTADO DE PAGO (Admin)
donationController.updatePaymentStatus = async (req, res) => {
  try {
    const { paymentStatus, transactionId } = req.body;
    const donationId = req.params.id;

    const validStatuses = ["pending", "completed", "failed", "cancelled"];
    if (!validStatuses.includes(paymentStatus)) {
      return res.status(400).json({ message: "Invalid payment status" });
    }

    const donation = await Donation.findByIdAndUpdate(
      donationId,
      {
        paymentStatus,
        ...(transactionId && { transactionId }),
      },
      { new: true }
    );

    if (!donation) {
      return res.status(404).json({ message: "Donation not found" });
    }

    return res.status(200).json({
      message: "Payment status updated",
      donation,
    });
  } catch (error) {
    console.log("Update payment status error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export default donationController;