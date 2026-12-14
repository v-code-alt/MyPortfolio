/* Email settings for the "Forgot password" link (EmailJS: https://www.emailjs.com).
   Fill these three values in after following the setup steps in README.md.
   The public key is meant to be public, but in the EmailJS dashboard you should
   restrict it to your own site's domain. While these are empty, Forgot password
   falls back to the old direct-reset demo so the page keeps working. */
window.EMAIL_CONFIG = {
  serviceId: "service_pemzdjl",    // e.g. "service_abc123"
  templateId: "template_d8qnoer",   // e.g. "template_xyz789"
  publicKey: "RZzSxq-drXg1h1POq",    // e.g. "AbCdEf123456"
  linkMinutes: 15   // how long a reset link stays valid
};
