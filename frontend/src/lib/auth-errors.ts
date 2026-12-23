export interface ArabicAuthError {
  message: string;
  action?: 'resend' | 'wait' | 'support';
  retryAfterSeconds?: number;
}

function extractRetrySeconds(rawMessage: string): number {
  const secMatch = rawMessage.match(/(\d+)\s*(?:second|sec|s\b)/i);
  if (secMatch) return Math.max(15, Number(secMatch[1]) || 60);
  const minMatch = rawMessage.match(/(\d+)\s*(?:minute|min|m\b)/i);
  if (minMatch) return Math.max(60, (Number(minMatch[1]) || 1) * 60);
  return 60;
}

/**
 * Maps any Supabase Auth error into a safe, human-friendly Arabic message.
 * Never exposes raw English Supabase strings and never echoes the user's email.
 */
export function toArabicAuthError(error: unknown): ArabicAuthError {
  const errObj = (error && typeof error === 'object' ? error : {}) as {
    code?: string;
    status?: number;
    message?: string;
    error_code?: string;
  };

  const code = String(errObj.code || errObj.error_code || '').toLowerCase().trim();
  const status = Number(errObj.status || 0);
  const raw = typeof error === 'string' ? error : String(errObj.message || '');
  const lower = raw.toLowerCase();

  // 1. Invalid credentials
  if (
    code === 'invalid_credentials' ||
    lower.includes('invalid login credentials') ||
    lower.includes('invalid_credentials')
  ) {
    return {
      message: 'الإيميل أو كلمة المرور غلط. جرب تاني أو استخدم نسيت كلمة المرور.',
    };
  }

  // 2. Email not confirmed
  if (code === 'email_not_confirmed' || lower.includes('email not confirmed')) {
    return {
      message: 'لسه محتاج تأكد إيميلك. اضغط الزرار تحت وهنبعتلك رابط جديد.',
      action: 'resend',
    };
  }

  // 3. Email send rate limit
  if (
    code === 'over_email_send_rate_limit' ||
    lower.includes('email rate limit exceeded') ||
    lower.includes('over_email_send_rate_limit') ||
    lower.includes('for security purposes, you can only request this after')
  ) {
    const retryAfterSeconds = extractRetrySeconds(raw);
    const mins = Math.max(1, Math.ceil(retryAfterSeconds / 60));
    return {
      message: `بعتنالك إيميلات كتير في وقت قصير. جرب تاني بعد ${mins} دقيقة.`,
      action: 'wait',
      retryAfterSeconds,
    };
  }

  // 4. Generic request rate limit / HTTP 429
  if (
    code === 'over_request_rate_limit' ||
    status === 429 ||
    lower.includes('rate limit') ||
    lower.includes('too many requests')
  ) {
    const retryAfterSeconds = extractRetrySeconds(raw);
    return {
      message: 'محاولات كتير في وقت قصير. استنى شوية وجرب تاني.',
      action: 'wait',
      retryAfterSeconds,
    };
  }

  // 5. Weak password
  if (
    code === 'weak_password' ||
    lower.includes('weak_password') ||
    lower.includes('password should be at least') ||
    lower.includes('password is too weak')
  ) {
    return {
      message: 'كلمة المرور لازم 8 حروف على الأقل وفيها حرف كبير ورقم.',
    };
  }

  // 6. User already exists
  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    lower.includes('user already registered') ||
    lower.includes('already been registered') ||
    lower.includes('user_already_exists')
  ) {
    return {
      message: 'الإيميل ده متسجل قبل كده. جرب تسجل الدخول أو استرجع كلمة المرور.',
    };
  }

  // 7. Signup disabled
  if (code === 'signup_disabled' || lower.includes('signups not allowed') || lower.includes('signup_disabled')) {
    return {
      message: 'التسجيل متوقف مؤقتاً. جرب تاني بعدين.',
    };
  }

  // 8. Invalid email / validation failed (never echo email)
  if (
    code === 'validation_failed' ||
    (lower.includes('email address') && lower.includes('invalid')) ||
    lower.includes('unable to validate email') ||
    lower.includes('invalid email')
  ) {
    return {
      message: 'الإيميل اللي كتبته مش صحيح. راجع الحروف قبل @ وبعدها.',
    };
  }

  // 9. Unmapped fallback — log original, never show raw English
  console.error('[Auth Error - Unmapped]', error);
  return {
    message: 'حصلت مشكلة مش متوقعة. جرب تاني، ولو استمرت كلمنا على support@lingoverse.app.',
    action: 'support',
  };
}
