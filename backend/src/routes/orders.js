
import { Router } from "express";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";
import { auth } from "../middleware/auth.js";
import { prisma } from "../lib/prisma.js";

const router = Router();

router.use(auth);

const storage = multer.diskStorage({
  destination: process.env.VERCEL ? "/tmp" : "uploads/",
  filename: (req, file, cb) => {
    cb(null, randomUUID() + path.extname(file.originalname).toLowerCase());
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf"
    ];

    if (!allowed.includes(file.mimetype)) {
      return cb(new Error("Format bukti harus JPG, PNG, WEBP, atau PDF."));
    }

    cb(null, true);
  }
});

const orderInclude = {
  items: true,
  address: true,
  trackingUpdates: {
    orderBy: { createdAt: "asc" }
  }
};

// =====================================
// MEMBUAT PESANAN
// =====================================

router.post("/", async (req, res, next) => {
  try {
    const { items, address, paymentMethod, shippingMethod } = req.body;

    const allowedPayments = [
      "BANK_TRANSFER",
      "E_WALLET",
      "QRIS",
      "COD"
    ];

    if (
      !Array.isArray(items) ||
      !items.length ||
      !address?.recipient ||
      !address?.phone ||
      !address?.addressLine ||
      !allowedPayments.includes(paymentMethod) ||
      !shippingMethod
    ) {
      return res.status(400).json({
        message: "Data checkout belum lengkap."
      });
    }

    const ids = items.map(item => item.productId);

    if (new Set(ids).size !== ids.length) {
      return res.status(400).json({
        message: "Produk yang sama tidak boleh dimasukkan berulang."
      });
    }

    const products = await prisma.product.findMany({
      where: {
        id: { in: ids },
        isActive: true
      }
    });

    if (products.length !== ids.length) {
      return res.status(400).json({
        message: "Ada produk yang tidak tersedia."
      });
    }

    let subtotal = 0;
    const orderItems = [];

    for (const item of items) {
      const product = products.find(p => p.id === item.productId);
      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        product.stock < quantity
      ) {
        return res.status(400).json({
          message: `Stok ${product.name} tidak mencukupi.`
        });
      }

      subtotal += product.price * quantity;

      orderItems.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity
      });
    }

    const shippingCost =
      shippingMethod === "Ambil di toko" ? 0 : 10000;

    const order = await prisma.$transaction(async tx => {
      for (const item of orderItems) {
        const result = await tx.product.updateMany({
          where: {
            id: item.productId,
            stock: { gte: item.quantity }
          },
          data: {
            stock: { decrement: item.quantity }
          }
        });

        if (result.count !== 1) {
          throw new Error(`Stok ${item.name} tidak mencukupi.`);
        }
      }

      const addr = await tx.address.create({
        data: {
          userId: req.user.id,
          ...address
        }
      });

      return tx.order.create({
        data: {
          orderNumber: "KMK-" + Date.now(),
          userId: req.user.id,
          addressId: addr.id,
          paymentMethod,
          shippingMethod,
          shippingCost,
          subtotal,
          total: subtotal + shippingCost,
          items: { create: orderItems },
          trackingUpdates: {
            create: {
              status: "WAITING_PAYMENT",
              location: "Toko KosMedan Kampus",
              note: "Pesanan berhasil dibuat. Menunggu pembayaran."
            }
          }
        },
        include: orderInclude
      });
    });

    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
});

// =====================================
// DAFTAR PESANAN PEMBELI
// =====================================

router.get("/mine/list", async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      include: orderInclude,
      orderBy: { createdAt: "desc" }
    });

    res.json(orders);
  } catch (error) {
    next(error);
  }
});

// =====================================
// DETAIL PESANAN
// =====================================

router.get("/:id", async (req, res, next) => {
  try {
    const order = await prisma.order.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id
      },
      include: orderInclude
    });

    if (!order) {
      return res.status(404).json({
        message: "Pesanan tidak ditemukan."
      });
    }

    res.json(order);
  } catch (error) {
    next(error);
  }
});

// =====================================
// UPLOAD BUKTI TRANSFER
// =====================================

router.post(
  "/:id/payment-proof",
  upload.single("proof"),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "Pilih bukti pembayaran maksimal 5 MB."
        });
      }

      const order = await prisma.order.findFirst({
        where: {
          id: req.params.id,
          userId: req.user.id
        }
      });

      if (!order) {
        return res.status(404).json({
          message: "Pesanan tidak ditemukan."
        });
      }

      if (order.paymentMethod !== "BANK_TRANSFER") {
        return res.status(400).json({
          message: "Upload bukti hanya untuk transfer bank."
        });
      }

      if (order.paymentStatus === "VERIFIED") {
        return res.status(400).json({
          message: "Pembayaran sudah lunas."
        });
      }

      const proof =
        `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;

      const updated = await prisma.$transaction(async tx => {
        const result = await tx.order.update({
          where: { id: order.id },
          data: {
            paymentProofUrl: proof,
            paymentStatus: "PENDING_VERIFICATION",
            status: "PAYMENT_REVIEW"
          }
        });

        await tx.trackingUpdate.create({
          data: {
            orderId: order.id,
            status: "PAYMENT_REVIEW",
            location: "Toko KosMedan Kampus",
            note: "Bukti transfer berhasil diunggah."
          }
        });

        return result;
      });

      res.json({
        message: "Bukti transfer berhasil diunggah.",
        order: updated
      });
    } catch (error) {
      next(error);
    }
  }
);

// =====================================
// PEMBAYARAN SIMULASI
// =====================================

router.post("/:id/simulate-payment", async (req, res, next) => {
  try {
    const order = await prisma.order.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id
      }
    });

    if (!order) {
      return res.status(404).json({
        message: "Pesanan tidak ditemukan."
      });
    }

    if (order.paymentMethod === "COD") {
      return res.status(400).json({
        message: "Pesanan COD tidak menggunakan pembayaran ini."
      });
    }

    if (order.paymentStatus === "VERIFIED") {
      return res.status(400).json({
        message: "Pembayaran sudah lunas."
      });
    }

    if (
      !["WAITING_PAYMENT", "PAYMENT_REVIEW"].includes(order.status)
    ) {
      return res.status(400).json({
        message: "Pesanan tidak dapat dibayar."
      });
    }

    if (
      order.paymentMethod === "BANK_TRANSFER" &&
      !order.paymentProofUrl
    ) {
      return res.status(400).json({
        message: "Upload bukti transfer terlebih dahulu."
      });
    }

    const paidAt = new Date();

    const updated = await prisma.$transaction(async tx => {
      await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: "VERIFIED",
          status: "PAID"
        }
      });

      await tx.trackingUpdate.create({
        data: {
          orderId: order.id,
          status: "PAID",
          location: "Toko KosMedan Kampus",
          note: "Pembayaran simulasi berhasil. Pesanan sudah LUNAS."
        }
      });

      return tx.order.findUnique({
        where: { id: order.id },
        include: orderInclude
      });
    });

    res.json({
      message: "Pembayaran berhasil! Pesanan sudah LUNAS.",
      order: updated,
      receipt: {
        transactionNumber: "SIM-" + order.orderNumber,
        orderNumber: order.orderNumber,
        paymentMethod: order.paymentMethod,
        total: order.total,
        status: "LUNAS",
        paidAt
      }
    });
  } catch (error) {
    next(error);
  }
});

// =====================================
// PEMBELI KONFIRMASI BARANG DITERIMA
// =====================================

router.post("/:id/received", async (req, res, next) => {
  try {
    const order = await prisma.order.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id
      }
    });

    if (!order) {
      return res.status(404).json({
        message: "Pesanan tidak ditemukan."
      });
    }

    if (order.status === "COMPLETED") {
      return res.status(400).json({
        message: "Pesanan sudah diselesaikan."
      });
    }

    if (order.status !== "DELIVERED") {
      return res.status(400).json({
        message: "Pesanan belum sampai."
      });
    }

    if (
      order.paymentMethod !== "COD" &&
      order.paymentStatus !== "VERIFIED"
    ) {
      return res.status(400).json({
        message: "Pembayaran belum lunas."
      });
    }

    const updated = await prisma.$transaction(async tx => {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "COMPLETED",
          ...(order.paymentMethod === "COD"
            ? { paymentStatus: "VERIFIED" }
            : {}),
          receivedAt: new Date()
        }
      });

      await tx.trackingUpdate.create({
        data: {
          orderId: order.id,
          status: "COMPLETED",
          location: "Alamat penerima",
          note: "Pembeli telah mengonfirmasi barang diterima. Pesanan selesai."
        }
      });

      return tx.order.findUnique({
        where: { id: order.id },
        include: orderInclude
      });
    });

    res.json({
      message: "Pesanan selesai! Silakan berikan rating.",
      order: updated
    });
  } catch (error) {
    next(error);
  }
});

export default router;
