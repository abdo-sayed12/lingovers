import { Router, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';

const router = Router();

const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 5, // 5 submissions per IP per hour
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'بعتّ رسائل كتير في وقت قصير. استنى ساعة وجرب تاني أو راسلنا مباشرة على support@lingoverse.app.',
  },
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

router.post('/', contactLimiter, async (req: Request, res: Response) => {
  const honeypot = typeof req.body?.website === 'string' ? req.body.website.trim() : '';
  if (honeypot.length > 0) {
    // Silent 200 without sending for bot/honeypot submissions
    res.status(200).json({ ok: true });
    return;
  }

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
  const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

  if (name.length < 2 || name.length > 120) {
    res.status(400).json({ error: 'من فضلك اكتب اسمك (حرفين على الأقل).' });
    return;
  }
  if (!EMAIL_REGEX.test(email) || email.length > 254) {
    res.status(400).json({ error: 'الإيميل اللي كتبته مش صحيح. راجع الحروف قبل @ وبعدها.' });
    return;
  }
  if (subject.length < 2 || subject.length > 160) {
    res.status(400).json({ error: 'من فضلك اكتب عنوان واضح للرسالة.' });
    return;
  }
  if (message.length < 10 || message.length > 5000) {
    res.status(400).json({ error: 'الرسالة لازم تكون بين 10 و 5000 حرف.' });
    return;
  }

  const toEmail = (process.env.CONTACT_TO_EMAIL || 'support@lingoverse.app').trim();
  const brevoKey = (process.env.BREVO_API_KEY || '').trim();
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  const senderEmail = (process.env.CONTACT_FROM_EMAIL || 'apdo.sayed48@gmail.com').trim();

  const textBody = `New Contact Message — LingoVerse\n\nName: ${name}\nEmail: ${email}\nSubject: ${subject}\n\nMessage:\n${message}`;
  const htmlBody = `
    <div style="font-family:sans-serif;line-height:1.6">
      <h2>New Contact Message — LingoVerse</h2>
      <p><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
      <hr />
      <p style="white-space:pre-wrap">${escapeHtml(message)}</p>
    </div>
  `;

  if (brevoKey) {
    try {
      const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': brevoKey,
        },
        body: JSON.stringify({
          sender: { name: 'LingoVerse Contact', email: senderEmail },
          to: [{ email: toEmail, name: 'LingoVerse Support' }],
          replyTo: { email, name },
          subject: `[LingoVerse Contact] ${subject}`,
          textContent: textBody,
          htmlContent: htmlBody,
        }),
      });
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        console.error('[Contact] Brevo API delivery failed:', resp.status, errText);
        res.status(502).json({
          error: 'تعذر إرسال رسالتك دلوقتي. جرب تاني أو راسلنا مباشرة على support@lingoverse.app.',
        });
        return;
      }
      res.status(200).json({ ok: true, provider: 'brevo' });
      return;
    } catch (err) {
      console.error('[Contact] Brevo API request error:', err);
      res.status(502).json({
        error: 'تعذر الاتصال بخدمة البريد دلوقتي. جرب تاني بعد لحظات.',
      });
      return;
    }
  }

  if (resendKey) {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resendKey}`,
        },
        body: JSON.stringify({
          from: `LingoVerse Contact <${senderEmail}>`,
          to: [toEmail],
          reply_to: email,
          subject: `[LingoVerse Contact] ${subject}`,
          text: textBody,
          html: htmlBody,
        }),
      });
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        console.error('[Contact] Resend API delivery failed:', resp.status, errText);
        res.status(502).json({
          error: 'تعذر إرسال رسالتك دلوقتي. جرب تاني أو راسلنا مباشرة على support@lingoverse.app.',
        });
        return;
      }
      res.status(200).json({ ok: true, provider: 'resend' });
      return;
    } catch (err) {
      console.error('[Contact] Resend API request error:', err);
      res.status(502).json({
        error: 'تعذر الاتصال بخدمة البريد دلوقتي. جرب تاني بعد لحظات.',
      });
      return;
    }
  }

  console.warn('[Contact] Neither BREVO_API_KEY nor RESEND_API_KEY is configured in environment.');
  res.status(503).json({
    error: 'خدمة إرسال الرسائل غير مفعلة حالياً على السيرفر. يمكنك مراسلتنا مباشرة على support@lingoverse.app.',
  });
});

export default router;
