const router = require("express").Router();
const mongoose = require("mongoose");
const sharp = require("sharp");
const { StaffApplication, User } = require("../models");
const { auth, id, z, fail } = require("../lib");
router.use(auth);
const admin = (req, res, next) => {
  if (req.user.role !== "admin") fail(403, "Administrator access required");
  next();
};
router.get("/", async (req, res) => {
  res.json(
    await StaffApplication.find(
      req.user.role === "admin" ? {} : { applicant: req.user._id },
    )
      .populate("applicant", "name email role")
      .sort({ createdAt: -1 }),
  );
});
router.post("/", async (req, res) => {
  if (req.user.role !== "client" || !req.user.verified)
    fail(403, "A verified client account is required");
  const data = z
    .object({
      phone: z
        .string()
        .trim()
        .regex(/^[+0-9 ()-]{7,30}$/),
      address: z.string().trim().min(10).max(500),
      experience: z.string().trim().min(20).max(3000),
      consent: z.literal(true),
      documents: z
        .array(
          z.object({
            name: z.string().trim().min(1).max(100),
            image: z.string().max(1500000),
          }),
        )
        .min(1)
        .max(2),
    })
    .parse(req.body);
  await StaffApplication.init();
  if (
    await StaffApplication.exists({
      applicant: req.user._id,
      status: "pending",
    })
  )
    fail(409, "You already have a pending application");
  const documents = [];
  for (const doc of data.documents) {
    const match =
      /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(
        doc.image,
      );
    if (!match) fail(400, "Use JPEG, PNG or WebP document scans");
    const input = Buffer.from(match[2], "base64");
    if (input.length > 1048576) fail(400, "Each document must be at most 1 MB");
    let output;
    try {
      const decoder = sharp(input, { limitInputPixels: 16000000 });
      if (!["jpeg", "png", "webp"].includes((await decoder.metadata()).format))
        throw new Error();
      output = await decoder
        .rotate()
        .resize({
          width: 2000,
          height: 2000,
          fit: "inside",
          withoutEnlargement: true,
        })
        .jpeg({ quality: 85 })
        .toBuffer();
    } catch {
      fail(400, "Invalid document image or too many pixels");
    }
    documents.push({ name: doc.name, data: output });
  }
  const application = await StaffApplication.create({
    applicant: req.user._id,
    phone: data.phone,
    address: data.address,
    experience: data.experience,
    documents,
  });
  res.status(201).json({ _id: application._id, status: application.status });
});
router.get("/:id/documents", async (req, res) => {
  const application = await StaffApplication.findOne({
    _id: id.parse(req.params.id),
    ...(req.user.role === "admin" ? {} : { applicant: req.user._id }),
  }).select("+documents");
  if (!application) fail(404, "Application not found");
  res.json(
    application.documents.map((d, i) => ({
      name: d.name,
      url: "/api/staff-applications/" + application._id + "/documents/" + i,
    })),
  );
});
router.get("/:id/documents/:index", async (req, res) => {
  const index = z.coerce.number().int().min(0).max(1).parse(req.params.index);
  const application = await StaffApplication.findOne({
    _id: id.parse(req.params.id),
    ...(req.user.role === "admin" ? {} : { applicant: req.user._id }),
  }).select("+documents");
  const document = application?.documents[index];
  if (!document) fail(404, "Document not found");
  res
    .set("Cache-Control", "private, no-store")
    .set("Content-Disposition", 'attachment; filename="staff-document.jpg"')
    .type("image/jpeg")
    .send(document.data);
});
router.post("/:id/review", admin, async (req, res) => {
  const data = z
    .object({
      decision: z.enum(["approved", "rejected"]),
      note: z.string().trim().min(10).max(1000),
      documentsReviewed: z.literal(true),
    })
    .parse(req.body);
  await mongoose.connection.transaction(async (session) => {
    const application = await StaffApplication.findOne({
      _id: id.parse(req.params.id),
      status: "pending",
    }).session(session);
    if (!application) fail(409, "Only pending applications can be reviewed");
    if (data.decision === "approved") {
      const user = await User.findOneAndUpdate(
        { _id: application.applicant, role: "client", verified: true },
        { $set: { role: "staff" } },
        { session },
      );
      if (!user) fail(409, "Applicant must still be a verified client");
    }
    application.status = data.decision;
    application.reviewNote = data.note;
    application.reviewedBy = req.user._id;
    application.reviewedAt = new Date();
    await application.save({ session });
  });
  res.json({ message: "Staff application " + data.decision });
});
module.exports = router;
