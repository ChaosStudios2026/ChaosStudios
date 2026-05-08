import emailjs from '@emailjs/browser';

export type InquiryFormData = {
  name: string;
  email: string;
  project: string;
  budget: string;
};

const STORAGE_KEY = "chaosstudios_inquiries";

// EmailJS Configuration
// IMPORTANT: Replace these with your actual EmailJS credentials from https://dashboard.emailjs.com
const EMAILJS_SERVICE_ID = "service_2ytqe7j"; // e.g., "service_abc123"
const EMAILJS_TEMPLATE_ID = "template_aw9wjqf"; // e.g., "template_xyz789"
const EMAILJS_PUBLIC_KEY = "uKRRRfWwWPdSPqv56"; // e.g., "user_def456"

function sanitizeFilePart(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "inquiry";
}

export function saveInquiryLocally(data: InquiryFormData) {
  const timestamp = new Date();
  const iso = timestamp.toISOString();
  const payload = {
    submittedAt: iso,
    ...data,
  };

  try {
    const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]") as Array<typeof payload>;
    existing.push(payload);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // ignore storage errors in restricted environments
  }

  const fileBody = [
    "ChaosStudios® Inquiry",
    `Submitted: ${timestamp.toLocaleString("en-IN")}`,
    "",
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    `Budget: ${data.budget}`,
    "",
    "Project Details:",
    data.project || "(No project details provided)",
    "",
  ].join("\n");

  const blob = new Blob([fileBody], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `chaosstudios-inquiry-${sanitizeFilePart(data.name)}-${iso.slice(0, 10)}.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export async function sendInquiryEmail(data: InquiryFormData): Promise<boolean> {
  const timestamp = new Date().toLocaleString("en-IN");

  try {
    const templateParams = {
      from_name: data.name,
      from_email: data.email,
      budget: data.budget,
      project_details: data.project || "(No project details provided)",
      submitted_at: timestamp,
      to_email: "chaosstudios2026@gmail.com",
    };

    await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      templateParams,
      EMAILJS_PUBLIC_KEY
    );

    // Also save locally as backup
    saveInquiryLocally(data);

    return true;
  } catch (error) {
    console.error("Failed to send email:", error);
    // Fallback: save locally even if email fails
    saveInquiryLocally(data);
    return false;
  }
}
