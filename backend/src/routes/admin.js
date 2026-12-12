
import { Router } from "express";
import { auth, adminOnly } from "../middleware/auth.js";
import { prisma } from "../lib/prisma.js";

const router = Router();

router.use(auth, adminOnly);

// =====================================
// MELIHAT SEMUA PESANAN
// =====================================

router.get("/orders", async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        },
        items: true,
        address: true,
        trackingUpdates: {
          orderBy: { createdAt: "asc" }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    res.json(orders);
  } catch (error) {
    next(error);
  }
});

// =====================================
// UPDATE STATUS PESANAN
// =====================================

router.patch("/orders/:id/status", async (req, res, next) => {
  try {
    const { status, location, note } = req.body;

    const allowedStatuses = [
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Status pengiriman tidak valid."
      });
    }

    const order = await prisma.order.findUnique({
      where: { id: req.params.id }
    });

    if (!order) {
      return res.status(404).json({
        message: "Pesanan tidak ditemukan."
      });
    }

    if (["COMPLETED", "CANCELLED"].includes(order.status)) {
      return res.status(400).json({
        message: "Pesanan sudah selesai atau dibatalkan."
      });
    }

    if (
      status !== "CANCELLED" &&
      order.paymentMethod !== "COD" &&
      order.paymentStatus !== "VERIFIED"
    ) {
      return res.status(400).json({
        message: "Pembayaran harus lunas sebelum pesanan diproses."
      });
    }

    const nextStatuses = {
      PAID: "PROCESSING",
      WAITING_PAYMENT: "PROCESSING",
      PROCESSING: "SHIPPED",
      SHIPPED: "DELIVERED"
    };

    if (status !== "CANCELLED") {
      const expected = nextStatuses[order.status];

      if (status !== expected) {
        return res.status(400).json({
          message: expected
            ? `Status berikutnya harus ${expected}.`
            : "Pesanan tidak dapat dilanjutkan."
        });
      }
    }

    const defaultLocations = {
      PROCESSING: "Gudang KosMedan Kampus",
      SHIPPED: "Dalam perjalanan",
      DELIVERED: "Alamat penerima",
      CANCELLED: "Toko KosMedan Kampus"
    };

    const defaultNotes = {
      PROCESSING: "Pesanan sedang disiapkan dan dikemas.",
      SHIPPED: "Pesanan sudah dikirim dan sedang dalam perjalanan.",
      DELIVERED: "Paket telah sampai. Silakan konfirmasi penerimaan.",
      CANCELLED: "Pesanan dibatalkan oleh admin."
    };

    const trackingLocation =
      typeof location === "string" && location.trim()
        ? location.trim()
        : defaultLocations[status];

    const trackingNote =
      typeof note === "string" && note.trim()
        ? note.trim()
        : defaultNotes[status];

    const updated = await prisma.$transaction(async tx => {
      await tx.order.update({
        where: { id: order.id },
        data: { status }
      });

      await tx.trackingUpdate.create({
        data: {
          orderId: order.id,
          status,
          location: trackingLocation,
          note: trackingNote
        }
      });

      return tx.order.findUnique({
        where: { id: order.id },
        include: {
          user: {
            select: { name: true, email: true }
          },
          items: true,
          address: true,
          trackingUpdates: {
            orderBy: { createdAt: "asc" }
          }
        }
      });
    });

    res.json({
      message: "Status dan pelacakan pesanan berhasil diperbarui.",
      order: updated
    });
  } catch (error) {
    next(error);
  }
});

// =====================================
// TAMBAH PRODUK
// =====================================

router.post("/products", async (req, res, next) => {
  try {
    const {
      name,
      description,
      price,
      stock,
      imageUrl,
      categoryId,
      condition
    } = req.body;

    if (
      !name ||
      !description ||
      !Number.isFinite(Number(price)) ||
      Number(price) <= 0 ||
      !categoryId
    ) {
      return res.status(400).json({
        message: "Data produk belum lengkap atau harga tidak valid."
      });
    }

    const slug =
      name.toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") +
      "-" +
      Date.now().toString().slice(-5);

    const product = await prisma.product.create({
      data: {
        name,
        slug,
        description,
        price: Number(price),
        stock: Number(stock || 0),
        imageUrl,
        categoryId,
        condition
      }
    });

    res.status(201).json(product);
  } catch (error) {
    next(error);
  }
});

// =====================================
// EDIT PRODUK
// =====================================

router.patch("/products/:id", async (req, res, next) => {
  try {
    const {
      name,
      description,
      price,
      stock,
      imageUrl,
      categoryId,
      condition,
      isActive
    } = req.body;

    const data = {};

    if (name !== undefined) data.name = name;
    if (description !== undefined) data.description = description;
    if (imageUrl !== undefined) data.imageUrl = imageUrl;
    if (categoryId !== undefined) data.categoryId = categoryId;
    if (condition !== undefined) data.condition = condition;
    if (isActive !== undefined) data.isActive = isActive;

    if (price !== undefined) {
      if (!Number.isFinite(Number(price)) || Number(price) <= 0) {
        return res.status(400).json({
          message: "Harga produk tidak valid."
        });
      }

      data.price = Number(price);
    }

    if (stock !== undefined) {
      if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
        return res.status(400).json({
          message: "Stok produk tidak valid."
        });
      }

      data.stock = Number(stock);
    }

    const product = await prisma.product.update({
      where: { id: req.params.id },
      data
    });

    res.json({
      message: "Produk berhasil diperbarui.",
      product
    });
  } catch (error) {
    next(error);
  }
});

export default router;
