
import { Router } from "express";
import { auth } from "../middleware/auth.js";
import { prisma } from "../lib/prisma.js";

const router = Router();

router.use(auth);

// =====================================
// TAMBAH / UPDATE RATING
// =====================================

router.post("/", async (req, res, next) => {
  try {
    const { productId, rating, comment } = req.body;

    const score = Number(rating);

    if (
      !productId ||
      !Number.isInteger(score) ||
      score < 1 ||
      score > 5
    ) {
      return res.status(400).json({
        message: "Pilih produk dan rating antara 1 sampai 5."
      });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId }
    });

    if (!product) {
      return res.status(404).json({
        message: "Produk tidak ditemukan."
      });
    }

    const completedOrder = await prisma.order.findFirst({
      where: {
        userId: req.user.id,
        status: "COMPLETED",
        items: {
          some: { productId }
        }
      }
    });

    if (!completedOrder) {
      return res.status(403).json({
        message: "Kamu hanya bisa memberi rating setelah pesanan selesai."
      });
    }

    const review = await prisma.review.upsert({
      where: {
        userId_productId: {
          userId: req.user.id,
          productId
        }
      },
      update: {
        rating: score,
        comment: comment?.trim() || null
      },
      create: {
        userId: req.user.id,
        productId,
        rating: score,
        comment: comment?.trim() || null
      },
      include: {
        user: {
          select: { name: true }
        },
        product: {
          select: { name: true }
        }
      }
    });

    res.status(200).json({
      message: "Terima kasih! Rating berhasil disimpan.",
      review
    });
  } catch (error) {
    next(error);
  }
});

// =====================================
// MELIHAT RATING PRODUK
// =====================================

router.get("/product/:productId", async (req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where: {
        productId: req.params.productId
      },
      include: {
        user: {
          select: { name: true }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    const total = reviews.length;
    const average = total
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / total
      : 0;

    res.json({
      total,
      average: Number(average.toFixed(1)),
      reviews
    });
  } catch (error) {
    next(error);
  }
});

export default router;
