import express from "express";
import donationController from "../controllers/donationController.js";
import { validateAuthCookie } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Todas las rutas de donaciones requieren autenticación
router.use(validateAuthCookie(["donor", "admin"]));

// Crear donación (donante)
router.post("/", donationController.createDonation);

// Obtener mis donaciones (donante)
router.get("/my-donations", donationController.getMyDonations);

// Obtener todas las donaciones (solo admin)
router.get("/all", validateAuthCookie(["admin"]), donationController.getAllDonations);

// Obtener, actualizar o eliminar una donación específica
router
  .route("/:id")
  .get(donationController.getDonationById)
  .put(donationController.updateDonation)
  .delete(validateAuthCookie(["admin"]), donationController.deleteDonation);

// Actualizar estado de pago (solo admin)
router.patch(
  "/:id/payment-status",
  validateAuthCookie(["admin"]),
  donationController.updatePaymentStatus
);

export default router;