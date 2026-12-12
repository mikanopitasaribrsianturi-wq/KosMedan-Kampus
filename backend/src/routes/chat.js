
import { Router } from "express";
import { auth, adminOnly } from "../middleware/auth.js";
import { prisma } from "../lib/prisma.js";

const router = Router();

router.use(auth);

// DAFTAR PERCAKAPAN
router.get("/", async (req, res, next) => {
  try {
    const where =
      req.user.role === "ADMIN"
        ? {}
        : { userId: req.user.id };

    const conversations = await prisma.conversation.findMany({
      where,
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        },
        messages: {
          orderBy: {
            createdAt: "asc"
          }
        }
      },
      orderBy: {
        updatedAt: "desc"
      }
    });

    res.json(conversations);
  } catch (error) {
    next(error);
  }
});

// KIRIM PESAN
router.post("/", async (req, res, next) => {
  try {
    const { body, content, conversationId } = req.body;
    const messageContent = content ?? body;

    if (
      typeof messageContent !== "string" ||
      !messageContent.trim()
    ) {
      return res.status(400).json({
        message: "Pesan tidak boleh kosong."
      });
    }

    let conversation = null;

    if (conversationId) {
      conversation = await prisma.conversation.findUnique({
        where: { id: conversationId }
      });

      if (!conversation) {
        return res.status(404).json({
          message: "Percakapan tidak ditemukan."
        });
      }

      if (
        req.user.role !== "ADMIN" &&
        conversation.userId !== req.user.id
      ) {
        return res.status(403).json({
          message: "Tidak memiliki akses."
        });
      }
    } else {
      conversation = await prisma.conversation.create({
        data: {
          userId: req.user.id
        }
      });
    }

    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        sender: req.user.role === "ADMIN" ? "ADMIN" : "USER",
        content: messageContent.trim()
      }
    });

    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() }
    });

    res.status(201).json({
      message: "Pesan berhasil dikirim.",
      conversationId: conversation.id,
      data: message
    });
  } catch (error) {
    next(error);
  }
});

// BALAS PESAN ADMIN
router.post("/:id/reply", adminOnly, async (req, res, next) => {
  try {
    const messageContent = req.body.content ?? req.body.body;

    if (
      typeof messageContent !== "string" ||
      !messageContent.trim()
    ) {
      return res.status(400).json({
        message: "Balasan tidak boleh kosong."
      });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id: req.params.id }
    });

    if (!conversation) {
      return res.status(404).json({
        message: "Percakapan tidak ditemukan."
      });
    }

    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        sender: "ADMIN",
        content: messageContent.trim()
      }
    });

    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() }
    });

    res.status(201).json({
      message: "Balasan berhasil dikirim.",
      data: message
    });
  } catch (error) {
    next(error);
  }
});

export default router;
