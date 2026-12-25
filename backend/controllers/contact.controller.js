import { sendContactMessage } from "../utils/emailService.js";

export const submitContactMessage = async (req, res) => {
  const { name, email, message } = req.body;
  if (typeof name !== "string" || !name.trim() || name.trim().length > 120)
    return res.status(400).json({ message: "Enter your name (up to 120 characters)" });
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.length > 254)
    return res.status(400).json({ message: "Enter a valid email address" });
  if (typeof message !== "string" || !message.trim() || message.trim().length > 5000)
    return res.status(400).json({ message: "Enter a message (up to 5,000 characters)" });

  await sendContactMessage({
    name: name.trim(),
    email: email.trim(),
    message: message.trim(),
  });
  res.status(200).json({ message: "Your message has been sent." });
};
