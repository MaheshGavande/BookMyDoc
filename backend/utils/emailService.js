const sender = (name) => {
  const email = process.env.SENDER_EMAIL?.trim();
  if (!email) throw new Error("SENDER_EMAIL is not configured");
  return { name, email };
};

const sendOTP = async (email, name, otp, subject) => {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY?.trim(), "Content-Type": "application/json" },
    body: JSON.stringify({
      sender: sender("Clinic"),
      to: [{ email }],
      subject: `${subject} - Clinic`,
      textContent: `Hi ${name},\n\nYour code is ${otp}. It expires in 10 minutes.\n\nIf you did not request this, ignore this email.`,
    }),
  });
  if (!response.ok) throw new Error((await response.json()).message || "Email failed");
};
export const sendVerificationEmail = (email, name, otp) => sendOTP(email, name, otp, "Verify your email");
export const sendForgotPasswordEmail = (email, name, otp) => sendOTP(email, name, otp, "Reset your password");

export const sendContactMessage = async ({ name, email, message }) => {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY?.trim(), "Content-Type": "application/json" },
    body: JSON.stringify({
      sender: sender("Clinic website contact form"),
      to: [{ email: "gavandemontyyy@gmail.com" }],
      replyTo: { email, name },
      subject: "New message from the clinic website",
      textContent: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
    }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Contact message email failed");
  }
};

const sendCancellationEmail = async ({ email, patientName, subject, textContent }) => {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY?.trim(), "Content-Type": "application/json" },
    body: JSON.stringify({
      sender: sender("Clinic"),
      to: [{ email, name: patientName }],
      subject,
      textContent,
    }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Cancellation email failed");
  }
};

export const sendDoctorRemovedEmail = ({ email, patientName, doctorName, startsAt }) =>
  sendCancellationEmail({
    email,
    patientName,
    subject: `Appointment cancelled: ${doctorName} is unavailable`,
    textContent: `Hello ${patientName},\n\n${doctorName} is no longer available at our clinic. Your appointment scheduled for ${new Date(startsAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })} has been cancelled. Please log in to the clinic website to book an appointment with another doctor.\n\nWe apologize for the inconvenience.\nClinic`,
  });

export const sendUnavailableDayEmail = ({ email, patientName, doctorName, startsAt }) =>
  sendCancellationEmail({
    email,
    patientName,
    subject: `Appointment cancelled: ${doctorName} is unavailable`,
    textContent: `Hello ${patientName},\n\n${doctorName} is unavailable on the day of your appointment (${new Date(startsAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).split(",")[0]}). Your booking has been cancelled. Please log in to the clinic website to book another time or choose another doctor.\n\nWe apologize for the inconvenience.\nClinic`,
  });
